(() => {
  'use strict';
  const game = globalThis.PotionPals;
  const { woods, spells, describe, word, cast, capacity, fits } = game;
  const byId = id => document.getElementById(id);

  class Play {
    constructor() {
      this.root = byId('game');
      this.stage = byId('stage');
      this.controls = byId('controls');
      this.live = byId('updates');
      this.sounds = new game.Sounds();
      this.effects = new game.Effects(byId('effects'));
      this.motion = new game.Motion(this.effects.reduced);
      this.nextAllowed = 0;
      this.lastInput = 'pointer';
      let storage;
      try { storage = window.localStorage; } catch { /* Private window. */ }
      this.session = new game.Session(storage);
      this.title();
      this.bind();
      this.render();
      this.preload();
    }

    preload() {
      const names = new Set(['jade','gold','oak','level','stump',game.lang==='he'?'logo-he':'logo','album','mushroom','motion-cat','motion-bear','motion-bunny']);
      for (const p of Object.keys(game.colours)) {
        for (const a of Object.keys(game.animals)) names.add(game.animals[a]+'-'+game.colours[p]);
      }
      for (const s of Object.values(spells)) names.add(s.asset);
      // Hold a small image cache for the duration of the game so the first
      // colour change doesn't have to wait on a network or a new decode.
      this.cache = Array.from(names, name => {
        const img = new Image();
        img.src = game.artUrl(name);
        return img;
      });
    }

    announce() {
      const s = this.session;
      const level = s.level.trail ? word('Firefly Trail in {wood}', { wood: word(woods[s.level.wood].name) }) :
        s.level.index<0 ? word('Bonus') : word('Level {n}', { n: s.level.index+1 });
      const say = (...parts) => { this.live.textContent = parts.filter(Boolean).join(' '); };
      if (s.panel === 'map') say(word('{wood}. Choose a level.', { wood: word(woods[s.page].name) }));
      else if (s.panel === 'wishes') say(word('{level}. Light all three in any order. Choose a wish.', { level }));
      else if (s.panel === 'album') say(word('Sticker book. {n} of 9 pals. Pick a missing pal to play for its sticker.', { n: s.progress.found.length }));
      else if (s.panel === 'help') say(word('Match the wish. Choose a tool to find it on the counter.'));
      else if (s.panel === 'recipe') {
        const r = s.recipe;
        say(word('Recipe with {start}. Step {n} of {all}. {name}. Now {output}. Tap a starting pal to change it.', {
          start: describe(r.start), n: r.step, all: r.word.length, name: word(r.step ? spells[r.word[r.step-1]].name : 'Start'), output: describe(r.output) }));
      }
      else if (s.won) {
        say(word(s.won === 1 ? '{level} complete! You earned {s} star.' : '{level} complete! You earned {s} stars.', { level, s: s.won }),
          s.newPals.length && word('New stickers include {pals}.', { pals: describe(s.newPals) }), word(s.milestone));
      } else {
        const lit=s.level.trail?.filter((_,i)=>s.mask & (1<<i)).length, n=s.history.length;
        say(level + '.', s.level.trail && word('{n} of 3 lit. Tap the cloud to choose a wish.', { n: lit }),
          word('Your pals are {row}. Wish for {goal}.', { row: describe(s.row), goal: describe(s.level.goal) }),
          word(n===1 ? '{n} move' : '{n} moves', { n }) + '.',
          word(s.stuck ? 'Aim for {par}. Use Undo to get a pal back.' : 'Aim for {par}.', { par: s.route.par }));
      }
    }

    // The words that are not drawn: the page's title, and what it tells a screen reader.
    title() {
      document.documentElement.lang = game.lang;
      document.title = byId('title').textContent = word('Potion Pals');
      this.root.setAttribute('aria-label', word('Potion Pals'));
      byId('instructions').textContent = word(this.instructions ??= byId('instructions').textContent.replace(/\s+/g,' ').trim());
    }

    render(focusId = null) {
      this.hideGuide();
      this.stopGesture();
      const w = this.root.clientWidth, h = this.root.clientHeight;
      if (!w || !h) return;
      if (this.effects.w !== w || this.effects.h !== h) this.effects.resize(w,h);
      const s = this.session;
      this.frame = game.scene(s, w, h);
      this.stage.innerHTML = this.frame.svg;
      this.motion.mount(this.frame.layout,s);
      this.controls.setAttribute('aria-label', word({
        map:'Levels',help:'Picture guide',album:'Sticker book',recipe:'Your recipe',wishes:'Firefly wishes',
      }[s.panel] || 'Play'));
      // Retain a control while its artwork changes. Replacing the node
      // between pointerdown and pointerup would eat a quick second tap.
      if (!this.buttons) this.buttons = new Map();
      for (const [id, button] of this.buttons) {
        if (!this.frame.buttons.some(b => b.id === id)) {
          button.remove();
          this.buttons.delete(id);
        }
      }
      let index = 0;
      for (const {id,label,x,y,width,height,disabled} of this.frame.buttons) {
        const element = this.buttons.get(id) || document.createElement('button');
        element.type = 'button';
        element.dataset.action = id;
        element.dataset.shape = Math.abs(width-height)<.13*width && !spells[id] ? 'round' : 'wide';
        element.setAttribute('aria-label',label);
        element.disabled = disabled;
        const bw = Math.max(42,width), bh = Math.max(42,height);
        Object.assign(element.style,{
          width:bw+'px',height:bh+'px',left:(x-bw/2)+'px',top:(y-bh/2)+'px',
        });
        this.buttons.set(id, element);
        const current = this.controls.children[index++];
        if (element !== current) this.controls.insertBefore(element, current || null);
      }
      if (this.lastInput === 'keyboard' && focusId) {
        let target = this.buttons.get(focusId);
        if (!target || target.disabled) {
          target = this.buttons.get('watch') ||
            s.level.shelf.map(id => this.buttons.get(id)).find(b => b && !b.disabled) || this.buttons.get('undo');
        }
        target?.focus({preventScroll:true});
      }
      this.announce();
      this.armHint();
      clearTimeout(this.watchTimer);
      if (s.panel === 'recipe' && s.recipe.playing) {
        this.watchTimer = setTimeout(() => this.recipeAction(), 880);
      }
    }

    recipeAction(id = null) {
      const s = this.session;
      if (s.panel !== 'recipe') return;
      const r = s.recipe;
      if (id) r.select(id);
      else {
        if (!r.playing) return;
        if (this.press) {
          this.watchTimer = setTimeout(() => this.recipeAction(), 100);
          return;
        }
        r.advance();
      }
      this.render(id || document.activeElement?.dataset.action);
      if (!id) this.sounds.trick(r.word[r.step-1]);
      else this.sounds.play(id.startsWith('swap-') ? 'pet' : 'tap');
      if (id === 'watch' && !r.playing) return;
      this.effects.animate(byId('result'),[
        { transform:'translateY(0)' }, { transform:'translateY(-9px)' }, { transform:'translateY(0)' },
      ],328);
      const { x,y } = this.frame.layout.output;
      this.effects.sprinkle(x,y,8,'#ffbe51');
    }

    armHint() {
      clearTimeout(this.timer);
      const s = this.session;
      if (!s.panel && !s.won) {
        if (s.stuck) this.timer = setTimeout(() => this.hint(), 730);
        else if (s.level.index === 0 && !s.progress.best[0]) {
          this.timer = setTimeout(() => {
            this.hint();
            if (this.pointing) this.timer=setTimeout(()=>this.hideGuide(),3320);
          }, s.history.length ? 2150 : 4700);
        }
      }
    }

    hideGuide() {
      clearTimeout(this.timer);
      clearTimeout(this.hoverTimer);
      this.motion.preview(null);
      const guide = byId('guide');
      if (guide) guide.replaceChildren();
      this.pointing = false;
    }

    hint(requested = null) {
      const id = requested || this.session.suggest();
      const target = this.frame.buttons.find(b => b.id === id && !b.disabled);
      if (!target || this.pending || this.session.won || this.session.panel || this.press) return;
      this.hideGuide();
      const s=this.session;
      const g=this.frame.layout;
      const result=id==='undo' ? s.history.at(-1)?.row : cast(s.row,id,capacity(s.level));
      if (spells[id]) this.motion.preview(id);
      this.pointing = true;
      this.live.textContent = word('Try {tool}.', { tool: target.label }) + (result ? ' '+word('Makes {row}.', { row: describe(result) }) : '');
      byId('guide').innerHTML = (result ? game.peek(g,id,result) : '')+game.pointer(g,target);
    }

    preview(id) {
      if (!spells[id] || this.pending || this.pointing || this.session.won || this.session.panel) return;
      const target = this.frame.buttons.find(b => b.id===id && !b.disabled);
      if (!target || this.motion.peek?.id===id) return;
      clearTimeout(this.timer);
      const row = cast(this.session.row,id,capacity(this.session.level));
      this.motion.preview(id);
      byId('guide').innerHTML = game.peek(this.frame.layout,id,row);
      if (this.lastInput==='keyboard') this.live.textContent = word(spells[id].name) + '. ' + word('Makes {row}.', { row: describe(row) });
    }

    // Apply input immediately. A second input finishes the previous
    // animation first, so rapid taps keep their order.
    finish() {
      if (!this.pending) return;
      clearTimeout(this.moveTimer);
      const { result, before, id } = this.pending;
      this.pending = null;
      const win = this.session.won;
      this.render(win ? 'next' : id);
      this.motion.start({type:'land',id:result.spell,undo:result.type==='undo',before,win:!!win,lit:result.lit});
      this.effects.land(result,before,this.frame.layout);
      if (result.type==='light') this.sounds.play('light');
      if (win) {
        this.nextAllowed = performance.now() + (this.effects.reduced.matches ? 310 : 159);
        this.sounds.play('win');
      }
    }

    move(id, release) {
      const s = this.session;
      const result = s.move(id);
      if (!result || result.type === 'blocked') return;
      const before = this.frame.layout;
      if (result.type === 'same') {
        this.motion.pet(0);
        this.effects.animate(document.querySelector('#art-'+id+' .control'),[
          {transform:'rotate(0)'},{transform:'rotate(5deg)'},{transform:'rotate(-4deg)'},{transform:'rotate(0)'},
        ],245);
        this.sounds.play('same');
        this.live.textContent = word('Already like that. Try another tool.');
        if (s.stuck || s.level.index===0) this.timer = setTimeout(() => this.hint(), 1500);
        return;
      }
      this.pending = { result,before,id };
      if (id === 'undo') {
        this.sounds.play('undo');
        this.finish();
      } else {
        this.sounds.trick(id);
        const from = before.shelf[s.level.shelf.indexOf(id)];
        this.motion.start({type:'anticipate',id});
        this.effects.launch(id, before, release || { x:from.x,y:from.y-from.size*.431 });
        if (this.effects.reduced.matches) this.finish();
        else this.moveTimer = setTimeout(() => this.finish(), game.duration(id));
      }
    }

    run(id, release) {
      this.finish();
      const s = this.session;
      if (!id || (s.won && performance.now()<this.nextAllowed && ['next','replay','album','recipe','trail'].includes(id))) return;
      if (id === 'levels') id = 'map';
      if (id === 'play') id = 'close';
      if (id === 'wish' && s.level.trail) id='wishes';
      this.sounds.enable(s.progress.sound);
      this.hideGuide();
      if (id === 'language') {
        game.switchLanguage();
        this.title();
        this.sounds.play('tap');
        this.render(id);
        return;
      }
      if (s.panel === 'recipe' && (['earlier','later','watch','original'].includes(id) ||
          id.startsWith('swap-') || id.startsWith('step-'))) {
        this.recipeAction(id);
        return;
      }
      if (id.startsWith('sticker-')) {
        const code = id.slice(8);
        if (s.progress.found.includes(code)) {
          const target = this.frame.buttons.find(b => b.id===id);
          this.effects.hopSticker(id,target);
          this.sounds.play('pet');
          return;
        }
        id = 'level-' + game.homeLevel(code);
      }
      if (id === 'hint' || id === 'wish') {
        this.sounds.play('hint');
        this.hint();
      } else if (id.startsWith('pal-')) {
        const i = Number(id.slice(4));
        const p = this.frame.layout.pals[i];
        if (!p) return;
        this.motion.pet(i);
        this.effects.sprinkle(p.x,p.y-.51*p.size,7,'#ff8aa4',true);
        this.sounds.play('pet');
        this.armHint();
      } else if (spells[id] || id === 'undo') {
        this.move(id,release);
      } else {
        let show = null;
        if (id.startsWith('show-')) {
          show = id.slice(5);
          id = 'close';
        }
        const prevPanel = s.panel;
        s.navigate(id);
        if (id === 'recipe' && s.panel === 'recipe' && !this.effects.reduced.matches) s.recipe.select('watch');
        if (id==='sound') this.sounds.enable(s.progress.sound);
        this.sounds.play('tap');
        const focus = s.panel==='map' ? (['back','forward'].includes(id) ? id : 'level-'+(s.page*8+1)) :
          s.panel==='album' ? 'close' : s.panel==='help' ? 'play' :
          s.panel==='wishes' ? 'wish-'+s.level.trail.indexOf(s.level.goal) :
          s.panel==='recipe' ? 'watch' :
          id==='close' ? ({help:'help',album:'album',recipe:'recipe',wishes:'wish'}[prevPanel] || 'levels') :
          id==='sound' ? 'sound' : s.level.shelf.find(k => fits(k,s.row.length,capacity(s.level)));
        this.render(focus);
        if (show && !s.won) this.hint(show);
        if (id !== 'sound') this.effects.clear();
      }
    }

    stopGesture() {
      const p = this.press;
      this.press = null;
      clearTimeout(this.holdTimer);
      if (!p) return;
      this.skipClick = p.button;
      if (p.pal!=null && p.drag) this.motion.release(p.pal);
      if (p.drop) byId('art-'+p.drop)?.classList.remove('over');
      p.button.classList.remove('dragging');
      p.art?.classList.remove('down');
      p.art?.classList.remove('dragging');
      p.art?.querySelector('.control')?.style.removeProperty('transform');
    }

    // A gesture can only invoke a trick already offered on the counter.
    // Touching a second pal never changes which one receives the paint.
    dropTarget(p,x,y) {
      const { pals,h } = this.frame.layout;
      if (spells[p.id]) {
        const overPal = pals.some(a => Math.abs(x-a.x)<a.size*.68 && y>a.y-a.size*1.29 && y<a.y+h*.103);
        const back = Math.hypot(x-p.startX,y-p.startY)<p.button.offsetWidth*.47;
        return overPal || back ? p.id : null;
      }
      if (p.pal!==0 || this.session.won) return null;
      const tool = this.frame.buttons.find(b => spells[b.id] && !b.disabled &&
        Math.abs(x-b.x)<Math.max(23,b.width*.54) && Math.abs(y-b.y)<Math.max(23,b.height*.54));
      if (tool) return tool.id;
      const [a]=pals;
      const enabled = id => this.buttons.has(id) && !this.buttons.get(id).disabled;
      if (enabled('bye') && y<a.y-a.size*1.05 && y<p.startY-a.size*.49) return 'bye';
      if (enabled('turn') && x>a.x+a.size*.65 && Math.abs(y-a.y+a.size*.35)<a.size*.78) return 'turn';
      return null;
    }

    pointerDown(e) {
      const button = e.target.closest('button');
      if (!button || button.disabled || !e.isPrimary || e.button!==0 || this.press) return;
      this.lastInput = 'pointer';
      this.finish();
      const id = button.dataset.action;
      if (this.buttons.get(id) !== button || button.disabled) return;
      this.sounds.enable(this.session.progress.sound);
      this.hideGuide();
      const art = byId('art-'+id);
      art?.classList.add('down');
      const {left,top}=this.root.getBoundingClientRect();
      const press = this.press = { id, button, art, x:e.clientX, y:e.clientY, pointer:e.pointerId,
        startX:e.clientX-left,startY:e.clientY-top };
      if (id.startsWith('pal-')) {
        press.pal = Number(id.slice(4));
        button.setPointerCapture?.(e.pointerId);
        const a=this.frame.layout.pals[0];
        press.spring = press.pal===0 && this.frame.layout.leading && press.startY>=a.y-a.size*.029 &&
          this.buttons.has('turn') && !this.buttons.get('turn').disabled;
        if (press.spring) this.preview('turn');
      }
      if (spells[id]) {
        button.setPointerCapture?.(e.pointerId);
        this.holdTimer = setTimeout(() => {
          if (this.press !== press || press.drag) return;
          press.peek = true;
          this.preview(id);
        },405);
      }
    }

    pointerMove(e) {
      const p = this.press;
      if (!p || e.pointerId!==p.pointer || (!spells[p.id] && p.pal==null)) return;
      const x = e.clientX - p.x;
      const y = e.clientY - p.y;
      if (!p.drag && Math.hypot(x,y)<12) return;
      if (!p.drag) {
        p.drag = true;
        this.hideGuide();
        p.button.classList.add('dragging');
        p.art?.classList.add('dragging');
        clearTimeout(this.holdTimer);
      }
      if (p.pal!=null) {
        this.motion.drag(p.pal,x,y);
        const drop=this.dropTarget(p,p.startX+x,p.startY+y);
        if (p.drop!==drop) {
          if (p.drop) byId('art-'+p.drop)?.classList.remove('over');
          p.drop=drop;
          if (drop) {
            byId('art-'+drop)?.classList.add('over');
            this.preview(drop);
          } else this.hideGuide();
        }
        return;
      }
      this.preview(p.id);
      const style = p.art.querySelector('.control').style;
      style.transform = 'translate('+x+'px,'+y+'px) rotate(-9deg)';
    }

    pointerUp(e) {
      const p = this.press;
      if (!p || e.pointerId!==p.pointer) return;
      this.stopGesture();
      this.skipClick=null;
      if (e.type==='pointercancel' || p.peek || p.drag || p.spring) {
        this.hideGuide();
        this.armHint();
        this.skipClick = p.button;
        if (e.type==='pointerup' && p.drag) {
          const rect = this.root.getBoundingClientRect();
          const x = e.clientX-rect.left, y = e.clientY-rect.top;
          const id=this.dropTarget(p,x,y);
          if (id) this.run(id,p.pal!=null ? undefined : {x,y});
        } else if (e.type==='pointerup' && p.spring) this.run('turn');
      }
    }

    keydown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      this.lastInput = 'keyboard';
      const s = this.session;
      const key = e.key.toLowerCase();
      let id;
      if (key === 'escape') {
        if (s.panel) id='close';
        else { this.hideGuide(); this.stopGesture(); }
      } else if (s.panel === 'map' && ['arrowright','arrowleft'].includes(key)) {
        id = key==='arrowright'?'forward':'back';
      } else if (s.panel === 'recipe' && ['arrowright','arrowleft'].includes(key)) {
        id = key==='arrowright'?'later':'earlier';
      } else if (key === 'p' && s.won && (!s.panel || s.panel === 'recipe')) {
        id = s.panel === 'recipe' ? 'watch' : 'recipe';
      } else if (key === '?' || key === 'f1') id = s.panel==='help'?'close':'help';
      else if (key === 'w' && s.level.trail && !s.won) id=s.panel==='wishes'?'close':'wishes';
      else if (key === 'l') id = s.panel==='map'?'close':'map';
      else if (key === 'b') id = s.panel==='album'?'close':'album';
      else if (!s.panel) {
        if (key==='m') id='sound';
        else if (key==='r') id='replay';
        else if (s.won && (key===' ' || key==='enter') && document.activeElement?.tagName!=='BUTTON') id='next';
        else if (!s.won) {
          if (key==='h') id='hint';
          if (['backspace','u','z'].includes(key)) id='undo';
          if (/^[1-5]$/.test(key)) id = s.level.shelf[Number(key)-1];
          if (['arrowright','arrowleft'].includes(key)) {
            const choices = s.level.shelf.filter(k => !this.buttons.get(k)?.disabled);
            const i = choices.indexOf(document.activeElement?.dataset.action);
            const delta = key==='arrowright' ? 1 : -1;
            const next = i<0 ? (delta===1?0:choices.length-1) : (i+delta+choices.length)%choices.length;
            this.buttons.get(choices[next])?.focus();
            this.preview(choices[next]);
            e.preventDefault();
          }
        }
      }
      if (!id) return;
      e.preventDefault();
      if (!e.repeat) this.run(id);
    }

    bind() {
      const c = this.controls;
      c.addEventListener('pointerdown', e => { this.skipClick = null; this.pointerDown(e); });
      c.addEventListener('pointermove', e => {
        const rect=this.root.getBoundingClientRect();
        this.motion.follow(e.clientX-rect.left,e.clientY-rect.top);
        this.pointerMove(e);
      });
      window.addEventListener('pointerup', e => this.pointerUp(e));
      window.addEventListener('pointercancel', e => this.pointerUp(e));
      c.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b || b.disabled || (e.detail && this.skipClick===b)) return;
        this.run(b.dataset.action);
      });
      c.addEventListener('pointerover', e => {
        const b = e.target.closest('button');
        if (e.pointerType!=='mouse' || !b || b.disabled || this.press) return;
        const id = b.dataset.action;
        byId('art-'+id)?.classList.add('over');
        if (spells[id]) this.hoverTimer = setTimeout(() => this.preview(id),235);
      });
      c.addEventListener('pointerout', e => {
        const id = e.target.closest('button')?.dataset.action;
        if (!id) return;
        byId('art-'+id)?.classList.remove('over');
        clearTimeout(this.hoverTimer);
        if (!this.pointing && !this.press && spells[id] && this.motion.peek?.id===id) {
          this.motion.preview(null);
          byId('guide')?.replaceChildren();
          this.armHint();
        }
      });
      c.addEventListener('focusin', e => {
        const id=e.target.dataset?.action;
        if (this.lastInput==='keyboard' && spells[id]) this.hoverTimer=setTimeout(()=>this.preview(id),235);
      });
      c.addEventListener('focusout', () => {
        clearTimeout(this.hoverTimer);
        if (!this.press && this.motion.peek) {this.hideGuide(); this.armHint();}
      });
      c.addEventListener('contextmenu', e => e.preventDefault());
      window.addEventListener('keydown', e => this.keydown(e));
      window.addEventListener('blur', () => {
        this.stopGesture();
        this.hideGuide();
        if (this.session.panel === 'recipe' && this.session.recipe.playing) {
          this.session.recipe.select('watch');
          this.render();
        }
      });
      window.addEventListener('focus', () => this.armHint());
      const relayout = () => {
        if (this.root.clientWidth === this.effects.w && this.root.clientHeight === this.effects.h) return;
        this.finish();
        this.render(document.activeElement?.dataset.action);
      };
      if (window.ResizeObserver) new ResizeObserver(relayout).observe(this.root);
      else window.addEventListener('resize', relayout);
    }
  }
  game.Play = Play;
  new Play();
})();
