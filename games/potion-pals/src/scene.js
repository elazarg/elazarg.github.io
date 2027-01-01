(() => {
  'use strict';
  const game = globalThis.PotionPals;
  const { layout, levels, woods, spells, capacity, fits, describe, letters, word } = game;
  const { at, image, circle, ellipse, path, line, panel, shadow, icon, defs, glint, button,
    medal, cloud, bubbleDot, heartCharm, item, pal, hand } = game.draw;

  function background(g, wood) {
    const { w, h, u, forest } = g;
    const art = woods[wood].art;
    let out = image(art,forest.x,forest.y,forest.w,forest.h);
    // Sunlit motes, deterministic so they do not jump as the board changes.
    for (let i = 0; i < 23; i++) {
      const x = ((i * .619 + .052) % .97)*w;
      const y = ((i * .169 + .04) % .525 + .12)*h;
      out += at(x, y, `<g class="mote" style="animation-delay:-${i*.51}s">` +
        circle(0, 0, u*.016, 'url(#aura)', .8) + circle(0, 0, u*(.002 + (i%3)*.00064), '#ffffdb', .91) +
        '</g>');
    }
    return out;
  }

  // The painted logo is in English. The Hebrew one is lettered in its colours, with the same heart flask.
  function name(x, y, size) {
    if (game.lang !== 'he') return image('logo', x, y, size, size*.607);
    const style = { edge: '#4b1d0d', weight: 21, border: 9, depth: 9 };
    return at(x, y, '<g transform="rotate(-4)">' +
      letters('חברי', size*.13, -size*.135, size*.215, { ...style, fill: '#ffeccd', maxWidth: size*.6 }) +
      letters('השיקויים', 0, size*.115, size*.215, { ...style, fill: '#ffc928', maxWidth: size*.97 }) +
      '</g>' + image('flask-pink', -size*.335, -size*.13, size*.25));
  }

  function header(g, s, action) {
    const { w, h, header: { y, d, sign, logo, right }, tall } = g;
    const { index } = s.level;
    const title = s.level.trail ? 'Trail' : index === -1 ? 'Bonus' : word('Level {n}', { n: index+1 });
    const compact = tall || w < 478;
    const items = compact ? ['sound', 'help'] : ['map', 'sound', 'help'];
    const left = (tall ? .018 : .024) * w;
    let out = name(left + logo/2, (tall ? .014 : .019)*h + logo*.303, logo);
    let plaque = image('level', w/2, y - sign*.101, sign, sign*.5);
    if (compact) {
      const mx = w/2 - sign*.296;
      plaque += icon('map', mx, y + sign*.009, sign*.127, '#68260e') +
        icon('map', mx, y, sign*.127);
    }
    plaque += letters(title, w/2 + (compact ? sign*.057 : 0), y - sign*.005, sign*.126,
      { weight: 17.3, maxWidth: sign*(compact ? .527 : .626) });
    const best = s.level.trail ? s.progress.trails[s.level.wood] : index === -1 ? s.won : s.progress.best[index];
    if (index !== -1 || s.won) {
      for (let i = -1; i <= 1; i++) {
        plaque += medal(w/2 + i*sign*.166, y + sign*(i===0 ? .17 : .152),
          sign*(i===0 ? .16 : .136), best > i+1, i*11);
      }
    }
    out += action('levels', word('{title}. Choose a level', { title: word(title) }), w/2, y + .025*sign, sign, Math.max(.351*sign,42), plaque);
    items.forEach((id, i) => {
      const x = right - (items.length - 1 - i) * d * (tall ? 1.13 : 1.197);
      const label = { map: 'Choose a level', sound: s.progress.sound ? 'Mute sounds' : 'Turn sounds on', help: 'How to play' }[id];
      out += action(id, label, x, y, d, d, button('oak', id === 'sound' && !s.progress.sound ? 'mute' : id, x, y, d));
    });
    return out;
  }

  // Keep the roots, leaves and mushrooms at their native aspect ratio.
  // Only the straight stretch of bark in the centre grows with the party.
  function platform({x,y,w,h}) {
    const side = h*.9;
    const slice = (left,width,offset,span) =>
      `<svg x="${left}" y="${y-h/2}" width="${width}" height="${h}" overflow="hidden" viewBox="${offset} 0 ${span} 432" preserveAspectRatio="none">` +
        '<use xlink:href="#bark"/></svg>';
    return '<defs><image id="bark" xlink:href="'+game.artUrl('stump')+'" width="1296" height="432"/></defs>' +
      slice(x-w/2,side,0,388.8) +
      slice(x-w/2+side-.45,w-2*side+.9,388.8,518.4) +
      slice(x+w/2-side,side,907.2,388.8);
  }

  function stage(g, s, action) {
    const { h, u, actor, stump, pals, tall } = g;
    let out = '<g clip-path="url(#meadow)">' +
      shadow(stump.x, stump.y + stump.h*.39, stump.w*.49, stump.h*.18, .53) +
      platform(stump) + '</g>';
    if (g.leading) {
      const {x, y, size} = pals[0];
      out += ellipse(x, y-size*.45, size*.682, size*.82, 'url(#aura)',.65);
      out += shadow(x,actor.y,size*.56,size*.12) +
        at(x,actor.y,'<g id="spring-board">'+image('mushroom',0,-size*.111,size*.956,size*.956/3)+'</g>');
      for (const sign of [-1,1]) out += glint(x+sign*size*.442,y-size*.038,size*.119,'#ffed61',sign);
    }
    pals.forEach(({x,y,size},i) => {
      out += at(x,y,'<g id="shadow-'+i+'">'+shadow(0,0,size*.477,size*.09)+'</g>');
    });
    pals.forEach(({x,y,size,code}, i) => {
      const h = size*game.draw.palHeight(code);
      const role = g.leading && i===0;
      // The mushroom belongs to the same hit target as its rider. Its lip
      // can be pressed directly to spring to the back of the line.
      const pad = role ? size*.204 : 0;
      out += action('pal-' + i, word(role ? 'Pet the {pal} on the mushroom' : 'Pet the {pal}', { pal: describe([code]) }), x, y+(pad-h)/2, size*.92, h+pad,
        pal(code, x, y, size, { live: true, index: i }));
    });

    let tip = '';
    if (!s.won && s.level.trail && !s.history.length) tip = 'Light all three!';
    else if (!s.won && !s.history.length && s.level.index === 0) tip = 'Tap a potion!';
    else if (!s.won && !s.history.length && s.level.index === 6) tip = 'Paint the rider!';
    else if (!s.won && !s.history.length && s.level.index === 8) tip = 'Tap the mushroom!';
    else if (!s.won && !s.history.length && s.level.index === 10) tip = 'Swap coats!';
    else if (!s.won && !s.history.length && s.level.index === 13) tip = 'Paint and fly!';
    else if (s.stuck) tip = 'Try undo';
    if (tip) {
      out += letters(tip, actor.x, h*.68, u*(tall ? .035 : .036),
        { weight: 19, border: 9, depth: 5, maxWidth: stump.w*.59 });
    } else if (!s.won && (!tall || g.utility.split)) {
      out += meter(s, actor.x, h*.68, u*.034, stump.w*.65);
    }
    return out;
  }

  function meter(s, x, y, size, width) {
    const moves = s.history.length, par = s.route.par;
    return letters(word('Moves {n} / {par}', { n: moves, par }), x, y, size*.85, { maxWidth: width, weight: 17, border: 8 });
  }

  function lantern(g,i) {
    const {x,y,w,h}=g.wish;
    const size = Math.min(w*.184,h*.246);
    return {x:x+(i-1)*size*1.125,y:y+h*.455,size};
  }

  function wish(g, s, action) {
    const { x, y, w, h, size } = g.wish;
    const { tall } = g;
    const count = s.level.goal.length;
    let out = '';
    if (!s.won) {
      // Three descending bubbles link the wish to the pal.
      const small = Math.min(h*.057, w*.045);
      for (let i = 0; i < 3; i++) {
        const dx = tall ? w*(.376 - .024*i) : -w*.445 - small*(1.45 + 1.81*i);
        const dy = tall ? h*.372 + small*(.8 + i*1.64) : h*.273 + small*(.52 + i*1.16);
        out += bubbleDot(x + dx, y + dy, small*(1 - .267*i));
      }
    }
    let inside = cloud(x, y, w, h);
    inside += glint(x-w*.425, y-h*.294, h*.146, '#fffbba', 1.5) +
      glint(x+w*.393, y+h*.313, h*.153, '#fff7ad', 2) +
      glint(x+w*.443, y+h*.209, h*.079, '#fff', .4);
    if (s.won) {
      const hebrew = game.lang === 'he';    // it starts on the right, where the button is
      inside += letters(s.won === 3 ? 'Perfect!' : 'Hooray!', x - (hebrew ? w*.045 : 0), y - h*.206, h*.163,
        { fill: '#ffce24', edge: '#863417', weight: 20, maxWidth: w*(hebrew ? .54 : .687) });
      for (let i=-1; i<=1; i++) {
        const unit = Math.min(w*.231, h*.262);
        inside += at(x + i*unit*1.08, y + h*(i===0 ? .043 : .098),
          `<g class="award" style="animation-delay:${.14*(i+1)}s">` +
          medal(0, 0, unit * (i===0?1.13:.93), s.won > i+1, i*12) + '</g>');
      }
      const count = s.history.length;
      inside += letters(s.milestone || word(count === 1 ? '{n} move' : '{n} moves', { n: count }), x, y+h*.285, h*.082,
        { fill: '#874123', edge: null, weight: 14, maxWidth: w*.62 });
      const d = Math.min(w*.217,h*.292);
      inside += button('jade','play',x+w*.353,y-h*.325,d);
      return action('recipe','Watch your recipe and try it on other pals',x,y,w*.931,h*.95,
        '<g class="victory">' + inside + '</g>');
    }
    const feet = g.wish.feet;
    s.level.goal.forEach((code, i) => {
      const px = x + (i - (count-1)/2)*size*.986;
      inside += shadow(px, feet, size*.425, size*.076, .34);
      inside += pal(code, px, feet, size);
    });
    if (s.level.trail) {
      const point=lantern(g,1);
      const d=point.size;
      inside += panel(x,point.y,d*3.72,d*1.058,d*.529,'url(#cocoa)','#fff8a5',d*.064);
      s.level.trail.forEach((goal,i) => {
        const pos=lantern(g,i);
        const lit=!!(s.mask & (1<<i));
        if (lit) inside+=circle(pos.x,point.y,d*.49,'url(#lamp)')+
          glint(pos.x+d*.328,point.y-d*.292,d*.553,'#fff',i*.73);
        else if (s.level.goal===goal) inside+=circle(pos.x,point.y,d*.473,'#fff6c6');
        inside+=game.draw.firefly(pos.x,point.y,d*(lit?1.064:.917),lit,i*.21);
        if (lit) inside+=icon('check',pos.x,point.y+d*.216,d*.342,'#158a35');
      });
    } else inside += heartCharm(x + w*.33, y - h*(count > 1 ? .393 : .35), Math.min(w*.199, h*.245));
    if (count === 1) {
      inside += glint(x-w*.333, y-h*.12, h*.106, '#ffcb3a', 1.08) +
        glint(x+w*.342, y+h*.085, h*.106, '#ffc83f', 2.82);
    }
    inside = at(x,y,'<g class="float">' + at(-x,-y,inside) + '</g>');
    const label=s.level.trail ? 'Wish for {pals}. See all three wishes' : 'Wish for {pals}. Show a hint';
    const extra=s.level.trail ? .093*h : 0;
    return out + action('wish', word(label, { pals: describe(s.level.goal) }), x, y+extra/2, w*.92, h*.93+extra, inside);
  }

  function coaster(x, y, size) {
    return at(x, y, shadow(0, 4, 64, 12, .9) +
      ellipse(0, 1, 49, 9.2, '#7f3510') + ellipse(0, 0, 48.6, 8.6, 'url(#coaster)') +
      ellipse(0,-1.45,48.4,7.9,'#ffcd68') + ellipse(0,-1.8,46.4,6.8,'#b25d27') +
      ellipse(0,-1.7,43.3,5.8,'#7e3d1c') + shadow(0,-2,45,7), size/100);
  }

  function shelf(g, s, action) {
    const { w, h, u, utility, tall } = g;
    let out = '';
    if (s.won) {
      const invite = !s.level.trail;
      const y = h*(tall ? .814 : .828);
      const size = Math.min(h*.117, w*(invite ? .145 : .185));
      const wide = Math.min(w*.466, size*(invite ? 2.78 : 2.9));
      const offset = wide/2 + Math.max(size*.79,24);
      const extra = invite ? Math.max(size*1.346,45) : 0;
      const middle = w/2-extra/2;
      const final = s.level.index === levels.length - 1 || (s.level.trail && s.level.wood===woods.length-1);
      out += action('replay', 'Play again', middle-offset, y, size, size,
        button('oak', 'replay',middle-offset,y,size));
      out += game.draw.bookButton(action,s,middle+offset,y,size*1.07);
      if (invite) {
        const cx=middle+offset+extra;
        const bug=at(cx,y,'<g class="float">'+game.draw.firefly(0,0,size*.956,true)+'</g>');
        const art=shadow(cx,y+size*.39,size*.645,size*.213)+image('oak',cx,y,size)+bug+
          letters('Trail',cx,y+size*.688,size*.269,{weight:18,border:8,maxWidth:size*1.13});
        out+=action('trail',word('Play the Firefly Trail in {wood}', { wood: word(woods[s.level.wood].name) }),cx,y,size,size,art);
      }
      out += action('next', final ? 'Level map' : 'Next wish', middle, y, wide, size,
        game.draw.pill(middle, y, wide, size, final ? 'Map' : 'Next', final ? 'map' : 'next'));
    } else {
      g.shelf.forEach(({x,y,size}, i) => {
        const id = s.level.shelf[i];
        const enabled = fits(id, s.row.length, capacity(s.level));
        const spell = spells[id];
        out += coaster(x, y+size*.481, size);
        const art = item(id,x,y,size,s.row) +
          (enabled ? glint(x+size*.306, y-size*.113, size*.178, '#fffef2', i*1.1) : '');
        out += action(id, word(spell.name) + '. ' + word(spell.tip), x, y, size*1.025, size*1.077,
          enabled ? art : `<g opacity=".45">${art}</g>`, !enabled);
      });
      const {x, y, size, split} = utility;
      for (const [id,cx,label] of [['undo',x,'Undo'],['hint',w-x,'Hint']]) {
        const dim = id === 'undo' && !s.history.length;
        let art = button('oak', id, cx, y, size);
        if (!split && (!tall || h > 525)) {
          art += letters(label,cx,y+size*.727,Math.min(size*.281,tall?h*.026:u*.03),{ weight:19,border:8 });
        }
        out += action(id, label, cx, y, size*1.09, size*1.1, dim ? '<g opacity=".69">' + art + '</g>' : art, dim);
      }
      if (tall && !split) out += meter(s,w/2,y,Math.min(u*.04,w*.071),w*.5);
    }
    return out;
  }

  // Return both artwork and real button bounds. This is also the only list
  // used for hit testing, keyboard shortcuts and assistive technology.
  function scene(session, width, height) {
    const g = layout(session, width, height);
    const { w, h } = g;
    const buttons = [];
    function action(id, label, x, y, width, height, art, disabled = false) {
      buttons.push({ id, label: word(label), x, y, width, height, disabled });
      return `<g id="art-${id}" transform="translate(${x} ${y})"><g class="control">${at(-x,-y,art)}</g></g>`;
    }
    let out = background(g, session.panel === 'map' ? session.page : session.level.wood);
    if (session.panel) {
      out += game.overlay(g, session, action);
    } else {
      out += wish(g, session, action);
      out += stage(g, session, action);
      out += shelf(g, session, action);
      out += header(g, session, action);
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" aria-hidden="true" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
      `<defs>${defs}${game.draw.toolDefs}<clipPath id="meadow"><rect width="${w}" height="${h*.7155}"/></clipPath></defs>` +
      out + '<g id="trick"></g><g id="guide"></g></svg>';
    return { svg, buttons, layout: g };
  }

  function pointer(g, target) {
    const { x, y, width, height } = target;
    const r = Math.min(width,height)*.62;
    const size = Math.min(g.u*.115, r*1.05);
    return at(x, y, '<g class="beacon">' +
      `<ellipse fill="none" rx="${r*.89}" ry="${r*.89}" stroke="#fff894" stroke-width="${size*.072}"/></g>`) +
      at(Math.min(x + size*.39, g.w - size*.61), Math.min(y + r*.48, g.h - size*.58),
        '<g class="tap">' + hand(0,0,size) + '</g>');
  }

  // Keep the goal and the full-sized animals visible. The strip sits under
  // the cloud in landscape, and replaces the writing on the stump in portrait.
  function peek(g, id, after) {
    const before = g.pals.map(p => p.code);
    const height = g.h*(g.tall ? .102 : g.trail ? .12 : .139);
    const count = before.length+after.length;
    const width = Math.min(g.w*(g.tall ? .91 : .46),height*(1.92+count*.675));
    const x = g.tall ? g.w/2 : Math.min(g.w-width*.535,Math.max(g.wish.x,width*.535));
    const y = g.h*(g.tall ? .657 : g.trail ? .644 : .629);
    const gap = Math.min(height*1.27,width*.273);
    const step = Math.min((width-gap-height*.27)/count,height*.802/game.draw.rowHeight([...before,...after]));
    const center = x + (before.length-after.length)*step/2;
    const same = game.same(before,after);
    const data = 'data-preview="'+id+'"';
    let out = shadow(x,y+height*.47,width*.585,height*.206) +
      panel(x,y,width,height,height*.279,'url(#frame)','#722e18',height*.054) +
      panel(x,y,width-height*.085,height*.914,height*.248,'url(#parchment)','#ffec95',height*.02);
    const miniature = (row,mid) => {
      const baseline = y + game.draw.rowHeight(row)*step*.47;
      return row.map((code,i) => {
        const px = mid+(i-(row.length-1)*.5)*step;
        return shadow(px,baseline,step*.49,step*.093,.57) + pal(code,px,baseline,step);
      }).join('');
    };
    out += miniature(before,center-gap/2-before.length*step/2);
    out += miniature(after,center+gap/2+after.length*step/2);
    const arrow = Math.min(gap*.562,height*.386);
    out += icon(same?'replay':'next',center,y+height*.127,arrow,'#964117') +
      icon(same?'replay':'next',center,y+height*.097,arrow,same?'#bc7343':'#e59117');
    out += letters(same?'Same':id==='undo'?'Undo':spells[id].name,center,y-height*.213,height*.185,
      {edge:null,fill:'#783318',maxWidth:gap*.99,weight:17});
    return '<g '+data+'>'+out+'</g>';
  }

  Object.assign(game, { scene, pointer, peek, lantern });
})();
