(() => {
  'use strict';
  const game = globalThis.PotionPals;
  const { levels, woods, trails, guide, capacity, fits, same, cast, remix, stars, key } = game;
  const stickers = Object.keys(game.animals).flatMap(a => Object.keys(game.colours).map(c => c + a));
  const homeLevel = code => levels.find(level => level.goal.includes(code)).index + 1;

  // A successful recipe works on every row of the same length. Retain
  // the player's actual word, including steps that may do nothing on a
  // different input. Changing the cast never changes the recorded win.
  class Recipe {
    constructor(level, history) {
      this.initial = level.start;
      this.slots = capacity(level);
      this.word = history.map(move => move.id);
      this.step = this.word.length;
      this.rebuild(this.initial);
    }

    rebuild(row) {
      this.rows = [row];
      for (const id of this.word) {
        row = cast(row, id, this.slots);
        this.rows.push(row);
      }
      this.playing = false;
    }

    get start() { return this.rows[0]; }
    get output() { return this.rows[this.step]; }
    get end() { return this.step === this.word.length; }
    get changed() { return !same(this.start, this.initial); }

    select(id) {
      const watching = this.playing;
      this.playing = false;
      if (id === 'watch') {
        this.playing = !watching;
        if (this.end) this.step = 0;
      } else if (id === 'original') {
        this.rebuild(this.initial);
      } else if (id.startsWith('swap-')) {
        const slot = Number(id.slice(5));
        // A stride of four visits all nine pals and changes the animal
        // as well as the colour, so early paint recipes have visible effects.
        const row = this.start.map((p, i) => i === slot ?
          stickers[(stickers.indexOf(p) + 4) % stickers.length] : p);
        this.rebuild(row);
      } else if (id === 'earlier' && this.step > 0) this.step--;
      else if (id === 'later' && !this.end) this.step++;
      else if (id.startsWith('step-')) {
        const step = Number(id.slice(5));
        if (this.rows[step]) this.step = step;
      }
    }

    advance() {
      if (!this.playing) return;
      this.step++;
      if (this.end) this.playing = false;
    }
  }

  const saveKey = 'potion-pals-v1';
  function readProgress(storage) {
    let data;
    try { data = JSON.parse(storage.getItem(saveKey)); } catch { /* Local storage can be disabled. */ }
    const best = levels.map((_, i) => [1, 2, 3].includes(data?.best?.[i]) ? data.best[i] : 0);
    const found = new Set(Array.isArray(data?.found) ? data.found : []);
    levels.forEach((l,i) => { if (best[i]) l.goal.forEach(code => found.add(code)); });
    return {
      best, found: stickers.filter(code => found.has(code)),
      trails: woods.map((_,i)=>[1,2,3].includes(data?.trails?.[i]) ? data.trails[i] : 0),
      bonus: woods.map((_, i) => Number.isSafeInteger(data?.bonus?.[i]) && data.bonus[i] > 0 ? data.bonus[i] : 0),
      last: Number.isInteger(data?.last) && levels[data.last] ? data.last : 0,
      sound: data?.sound !== false,
    };
  }

  class Session {
    constructor(storage) {
      this.storage = storage;
      this.progress = readProgress(storage);
      this.load(levels[this.progress.last]);
    }

    save() {
      try { this.storage.setItem(saveKey, JSON.stringify(this.progress)); } catch { /* Play in memory. */ }
    }

    load(level) {
      // Only the local copy's displayed wish changes during a trail.
      this.level = level.trail ? {...level} : level;
      this.mask = 0;
      this.row = level.start;
      this.history = [];
      this.route = guide(level);
      if (level.trail) this.level.goal = level.trail[this.route.next(this.row)];
      this.won = 0;
      this.newPals = [];
      this.milestone = '';
      this.panel = null;
      this.parentPanel = null;
      this.recipe = null;
      this.page = level.wood;
      if (level.index >= 0) {
        this.progress.last = level.index;
        this.save();
      }
    }

    next() {
      const { index, wood, goal } = this.level;
      if (this.level.trail) {
        if (wood===woods.length-1) this.navigate('map');
        else {
          this.load(trails[wood+1]);
          this.panel='wishes';
        }
      } else if (index < 0) this.load(remix(wood, Math.random, key(goal)));
      else if (index === levels.length - 1) this.navigate('map');
      else this.load(levels[index + 1]);
    }

    move(id) {
      if (this.won || this.panel) return null;
      if (id === 'undo') {
        const last = this.history.pop();
        if (!last) return null;
        this.row = last.row;
        if (this.level.trail) {
          this.mask = last.mask;
          this.level.goal = last.goal;
        }
        return { type: 'undo', spell: last.id };
      }
      if (!this.level.shelf.includes(id)) return null;
      const slots = capacity(this.level);
      if (!fits(id, this.row.length, slots)) return { type: 'blocked', spell: id };
      const after = cast(this.row, id, slots);
      if (same(after, this.row)) return { type: 'same', spell: id };

      const { trail } = this.level;
      const prior = { row:this.row,id };
      if (trail) Object.assign(prior,{mask:this.mask,goal:this.level.goal});
      this.history.push(prior);
      this.row = after;
      if (trail) {
        this.mask=this.route.collect(after,this.mask);
        if (this.mask!==this.route.full && this.mask!==prior.mask) {
          if (same(after,this.level.goal)) {
            const next = this.route.next(after,this.mask);
            this.level.goal = trail[next] || trail.find((_,i)=>!(this.mask & (1<<i)));
          }
          return {type:'light',spell:id,lit:trail.findIndex(row=>same(row,after))};
        }
      }
      if (trail ? this.mask===this.route.full : same(this.row, this.level.goal)) {
        this.won = stars(this.history.length, this.route.par);
        const { index, wood } = this.level;
        const p = this.progress;
        this.newPals = [...new Set(trail ? trail.flat() : after)].filter(code => !p.found.includes(code));
        p.found.push(...this.newPals);
        if (this.newPals.length && p.found.length === stickers.length) this.milestone = 'All 9 pals!';
        if (index >= 0) {
          const best = p.best[index];
          p.best[index] = Math.max(p.best[index], this.won);
          if (!best && p.best.slice(wood*8, wood*8+8).every(Boolean)) this.milestone = 'Forest clear!';
          if (!best && p.best.every(Boolean)) this.milestone = 'All 40 wishes!';
          if (best < 3 && p.best.every(stars => stars===3)) this.milestone = '120 stars!';
          if (index < levels.length - 1) p.last = index + 1;
        } else if (trail) {
          p.trails[wood]=Math.max(this.won,p.trails[wood]);
          this.milestone = p.trails.every(Boolean) ? 'All 5 trails!' : 'Trail complete!';
        } else p.bonus[wood]++;
        this.save();
      }
      return { type: this.won ? 'win' : 'cast', spell: id };
    }

    suggest() {
      return this.route.suggest(this.row, this.history,this.mask);
    }

    get stuck() {
      return !Number.isFinite(this.route.left(this.row,this.mask));
    }

    // Overlays preserve the exact play state. The book may open from the map.
    navigate(id) {
      switch (id) {
        case 'sound':
          this.progress.sound = !this.progress.sound;
          this.save();
          break;
        case 'map':
          this.page = this.level.wood;
          this.panel = 'map';
          break;
        case 'help': this.panel = 'help'; break;
        case 'recipe':
          if (this.won) {
            this.recipe = new Recipe(this.level, this.history);
            this.panel = 'recipe';
          }
          break;
        case 'album':
          this.parentPanel = this.panel;
          this.panel = 'album';
          this.newPals = [];
          break;
        case 'close':
          this.panel = this.panel === 'album' ? this.parentPanel : null;
          this.parentPanel = null;
          break;
        case 'back': this.page = (this.page + woods.length - 1) % woods.length; break;
        case 'forward': this.page = (this.page + 1) % woods.length; break;
        case 'replay': this.load(this.level); break;
        case 'next': if (this.won) this.next(); break;
        case 'bonus': this.load(remix(this.page)); break;
        case 'trail':
          this.load(trails[this.panel==='map' ? this.page : this.level.wood]);
          this.panel = 'wishes';
          break;
        case 'wishes':
          if (this.level.trail && !this.won) this.panel='wishes';
          break;
        default:
          if (id.startsWith('level-')) {
            const level = levels[Number(id.slice(6)) - 1];
            if (level) this.load(level);
          } else if (id.startsWith('wish-')) {
            const i=Number(id.slice(5));
            if (this.level.trail?.[i] && !(this.mask & (1<<i))) {
              this.level.goal=this.level.trail[i];
              this.panel=null;
            }
          }
      }
    }
  }

  Object.assign(game, { Session, Recipe, stickers, homeLevel });
})();
