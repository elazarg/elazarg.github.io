(() => {
  'use strict';
  const game = globalThis.PotionPals;
  const { letters, word, cast, spells, woods, same, fits, capacity } = game;
  const { at, icon, medal, glint, image, item, pal, circle, button, panel, shadow, firefly } = game.draw;

  // Thick, candy-coloured wooden buttons. Keep the hit area rectangular
  // even where the illustrated corners are round.
  function pill(x, y, w, h, label, symbol, green = true) {
    const rim = green ? '#347926' : '#ad4a16';
    const fill = green ? 'url(#mint)' : 'url(#honey)';
    const edge = green ? '#255725' : '#843617';
    const hi = green ? '#cdfc65' : '#fff3a0';
    return shadow(x, y+h*.42, w*.59, h*.268, .62) +
      panel(x,y+.044*h,w,h,h*.5,'#f8ad3b','#6d2e14',h*.056) +
      panel(x,y,w-h*.104,h*.897,h*.45,rim,'#fff39b',h*.045) +
      panel(x,y-.056*h,w-h*.148,h*.75,h*.382,fill,hi,h*.026) +
      letters(label,x-(symbol?h*.24:0),y-h*.037,h*.427,
        { weight:18, border:5, maxWidth:w-h*(!symbol ? .55 : game.lang==='he' ? 1.37 : symbol==='bonus'||symbol==='bug' ? 1.199 : .96), edge }) +
      (symbol==='bug' ? firefly(x+w/2-h*.612,y-.041*h,h*.777,true) : symbol ? icon(symbol,x+w/2-h*.555,y-.016*h,h*.471,edge) +
                icon(symbol,x+w/2-h*.555,y-.047*h,h*.471) : '');
  }

  function bookButton(action, session, x, y, size) {
    const fresh = session.newPals.length;
    const found = session.progress.found.length;
    let art = shadow(x,y+size*.435,size*.61,size*.157) + image('album',x,y,size);
    if (fresh) {
      art += glint(x-size*.331,y-size*.343,size*.346,'#fff9b1',.45);
      art += circle(x+size*.32,y-size*.278,size*.185,'#fff5b2') +
        circle(x+size*.32,y-size*.278,size*.153,'url(#heart)') +
        letters('!',x+size*.32,y-size*.278,size*.207,{edge:null, weight:21});
    }
    return action('album',(fresh?word('New stickers!')+' ':'')+word('Sticker book, {n} of 9 pals',{n:found}),x,y,size,size,art);
  }

  function album(g, session, action) {
    const { w, h } = g;
    const size = Math.min(w*.251,h*.203);
    const bw = size*3.56, bh = size*4.33;
    const x = w/2, y = h/2;
    const top = y-bh/2;
    const found = session.progress.found;
    let out = `<g opacity=".53">${panel(x,y,w,h,0,'#0b2534')}</g>`;
    out += shadow(x,y+bh*.49,bw*.56,bh*.068) +
      panel(x,y,bw,bh,size*.258,'#078e85','#572d17',size*.067) +
      panel(x,y,bw-size*.181,bh-size*.217,size*.17,'#cf9854','#005c55',size*.04) +
      panel(x,y-size*.051,bw-size*.214,bh-size*.277,size*.18,'url(#parchment)','#fff4c7',size*.029);
    out += letters('Sticker book',x,top+size*.466,size*.277,{fill:'#ffd745',weight:17}) +
      letters(found.length===9 ? 'All 9 pals!' : word('{n} / 9 pals',{n:found.length}),x,y+size*1.737,size*.193,
        {edge:null,fill:'#7c3d1c',weight:15});
    game.stickers.forEach((code,i) => {
      const has = found.includes(code);
      const cx = x+(i%3-1)*size*1.037, cy=y+(Math.floor(i/3)-1)*size*1.038+size*.025;
      const bunny = code[1]==='r';
      const shade = {b:'#dbf6fc',p:'#ffdee3',g:'#ffe695'}[code[0]];
      let art = panel(cx,cy,size*.965,size*.965,size*.185,has?shade:'#f9da98',
        has?'#fffef2':'#cb9056',size*.022);
      const pet = pal(code,cx,cy+size*(bunny ? .411 : .383),size*(bunny ? .707 : .852));
      const level = game.homeLevel(code);
      if (has) {
        art += shadow(cx,cy+size*.362,size*.446,size*.11,.426) + pet;
        art += glint(cx+size*.308,cy-size*.222,size*.183,'#fffcea',i*.44);
      } else {
        art += '<g opacity=".36">'+pet+'</g>' +
          panel(cx,cy+size*.303,size*.825,size*.261,size*.13,'url(#cocoa)') +
          letters(word('Level {n}',{n:level}),cx,cy+size*.302,size*.134,{edge:null,weight:15,maxWidth:size*.74});
      }
      const title = word(has?'Pet your {pal}':'Play level {n} to collect the {pal}',{n:level,pal:game.describe([code])});
      out += action('sticker-'+code,title,cx,cy,size*.967,size*.97,art);
    });
    const d = Math.max(42,size*.472);
    const cx = Math.min(w-.55*d,x+bw/2-size*.11), cy = Math.max(.55*d,top+size*.146);
    out += action('close','Close the sticker book',cx,cy,d,d,button('oak','close',cx,cy,d));
    return out;
  }

  function map(g, session, action) {
    const { w, h, tall, u } = g;
    const page = session.page;
    const first = page*8;
    const scores = session.progress.best.slice(first, first+8);
    const collected = scores.reduce((total, score) => total + score, 0);
    const wide = Math.min(tall ? w*.715 : w*.56,h*.689);
    const ty = tall ? h*.065 : h*.107;
    const cols = tall && w/h < .71 ? 2 : 4;
    const rows = 8/cols;
    const height = (tall ? .628 : .531)*h;
    const stepY = height / rows;
    const d = Math.min(stepY*.632, cols === 2 ? w*.216 : w*.135);
    const stepX = Math.min(d * (cols===2 ? 1.77 : 1.52), w*.751/cols);
    const locations = [];
    for (let i=0; i<8; i++) {
      const r = Math.floor(i/cols);
      const x = w/2 + (((r%2===0) ? i%cols : cols-1-i%cols) - (cols-1)/2)*stepX;
      const y = h*(tall ? .156 : .202) + stepY*(r+.441) + d*(i%2 ? .054 : -.044);
      locations.push({ x, y });
    }

    let out = panel(w/2,h/2,w,h,0,'#15112c');
    out = '<g opacity=".31">' + out + '</g>';
    out += image('level',w/2,ty-wide*.101,wide,wide*.5) +
      letters(woods[page].name,w/2,ty-wide*.003,wide*.092,{ maxWidth:wide*.724, weight:17 });
    for (let i=0; i<woods.length; i++) {
      const x = w/2 + (i-2)*wide*.055, y = ty + wide*.171;
      out += circle(x, y, wide*.019, '#713417') +
        circle(x,y,wide*.014,i===page?'#ffda33':'#fff5cf',i===page?1:.73);
    }

    const route = locations.map(({x,y},i) => (i===0?'M':'L')+x+' '+y).join(' ');
    out += `<path d="${route}" fill="none" stroke="#642f20" opacity=".67" stroke-width="${d*.131}" stroke-linejoin="round"/>` +
      `<path d="${route}" fill="none" stroke="#ffea9b" stroke-width="${d*.059}" stroke-linecap="round" stroke-dasharray="${d*.042} ${d*.115}"/>`;

    locations.forEach(({x,y},i) => {
      const index = first+i;
      const current = index === session.level.index;
      let art = shadow(x, y + d*.38, d*.62, d*.21) +
        (current ? circle(x,y,d*.92,'url(#aura)') : '') +
        image(current?'jade':scores[i]?'gold':'oak',x,y,d) +
        letters(index+1,x,y-.04*d,.373*d,{ maxWidth:d*.589, edge:current?'#275e0f':'#662b0e' });
      for (let j = -1; j <= 1; j++) {
        art += medal(x+d*j*.28, y+d*(j===0 ? .471 : .406), d*(j===0 ? .306 : .268), scores[i]>j+1, j*11);
      }
      if (current) art += glint(x-d*.33,y-d*.357,d*.279,'#fffbd8',1);
      out += action('level-'+(index+1), word('Level {n}, {s} stars',{n:index+1,s:scores[i]}), x,y,d,d*1.1,art);
    });

    const nav = Math.max(44, Math.min(.134*w,.103*h));
    const nx = Math.max(nav*.598, w/2 - stepX*(cols-1)/2 - d*.75 - nav*.69);
    const ny = h*(tall ? .46 : .48);
    out += action('back','Previous forest',nx,ny,nav,nav,button('oak','back',nx,ny,nav));
    out += action('forward','Next forest',w-nx,ny,nav,nav,button('oak','forward',w-nx,ny,nav));
    const xd = Math.min(nav,Math.max(43,u*.079)), xx=w-xd*.762, xy=xd*.803;
    out += action('close','Back to the game',xx,xy,xd,xd,button('oak','close',xx,xy,xd));
    const other = game.lang==='he' ? 'English' : 'עברית', lh=xd*.86, lw=lh*2.5, low=cols===2 && h>500, lx=low ? w/2 : xd*.262+lw/2, ly=low ? h*.955 : tall && cols===4 && h>500 ? h*.157 : Math.min(xy,h*.134);
    out += action('language',other,lx,ly,lw,lh,pill(lx,ly,lw,lh,other,null,false));

    const py = h*(tall ? .877 : .841);
    const ph = Math.min(u*.106, w*.125);
    const book = Math.max(42,ph*1.21), gap = ph*.313;
    const bonus = ph*2.75, trail = ph*2.936;
    const left = (w-book-2*gap-bonus-trail)/2;
    const bx = left+book/2, px = left+book+gap+bonus/2, tx=w-left-trail/2;
    out += bookButton(action, session, bx,py,ph*1.213);
    out += action('bonus','Play a new bonus wish',px,py,bonus,ph,pill(px,py,bonus,ph,'Bonus','bonus',false));
    const lit=session.progress.trails[page];
    let art=pill(tx,py,trail,ph,'Trail','bug');
    for (let i=-1; i<=1; i++) art+=medal(tx+i*ph*.419,py+ph*(i===0?.578:.544),ph*.395,lit>i+1,i*11);
    out += action('trail',word('Firefly Trail. Light three wishes in any order. {s} stars',{s:lit}),tx,py,trail,ph,art);
    out += medal(bx-ph*.487,py+ph*.819,ph*.384,true,-12) +
      letters(collected+' / 24',bx+ph*.198,py+ph*.816,ph*.226,{maxWidth:ph*.989,border:8});
    return out;
  }

  function wishes(g,s,action) {
    const {w,h}=g;
    const width=Math.min(w*.893,h*1.071);
    const height=Math.min(h*.884,width*1.47);
    const x=w/2, y=h/2, top=y-height/2;
    const rim=Math.min(width,height)*.021;
    const heading=Math.min(width*.123,height*.096);
    const step=height*.234;
    const r=rim*4.67;
    let out='<g opacity=".47">'+panel(x,y,w,h,0,'#15122d')+'</g>' +
      shadow(x,y+height*.476,width*.614,height*.095) +
      panel(x,y+rim*.53,width+rim,height+rim,r,'url(#frame)','#512a18',rim*.676) +
      panel(x,y,width-rim,height-rim,r*.84,'url(#parchment)','#793311',rim*.37) +
      panel(x,y,width-2*rim,height-2*rim,r*.777,'none','#fffbdf',rim*.379);
    out += letters('Firefly Trail',x,top+height*.109,heading,
      {maxWidth:width*.697,fill:'#ffd231',edge:'#833019',weight:19});
    out += letters('Light all three in any order',x,top+height*.201,heading*.425,
      {maxWidth:width*.85,edge:null,fill:'#6a321b',weight:15});
    s.level.trail.forEach((goal,i)=>{
      const cy=top+height*.374+step*i;
      const active=goal===s.level.goal;
      const lit=!!(s.mask & (1<<i));
      const sx=x-width*.332;
      const sz=Math.min(step*.609,width*.181);
      const bw=width*.862;
      let art=panel(x,cy+rim*.34,bw,step*.897,r*.644,lit?'#90834a':'#ce762c')+
        panel(x,cy,bw,step*.873,r*.644,lit?'#f8eb8b':active?'#fffdf0':'#fff5ce',
          lit?'#eba021':active?'#53a333':'#f1b451',rim*.36);
      art+=firefly(sx,cy,sz,lit,i*.137);
      if (lit) art+=glint(sx-sz*.396,cy+sz*.23,sz*.431,'#fff',i*.55);
      art+=guideRow(goal,x,cy,bw*.625,step*.922);
      art+=button(lit?'gold':'jade',lit?'check':'play',x+width*.332,cy,sz*.769);
      out+=action('wish-'+i,word(lit?'Already lit. {pals}':'Choose {pals}',{pals:game.describe(goal)}),x,cy,bw,step*.9,art,lit);
    });
    const size=Math.max(42,Math.min(height*.119,width*.141));
    const cx=Math.min(w-size*.561,x+width/2-rim),cy=Math.max(size*.539,top+rim*.688);
    return out+action('close','Back to the trail',cx,cy,size,size,button('oak','close',cx,cy,size));
  }

  // Pick a demonstration where the spell visibly changes something. Use
  // the actual row whenever possible, including the order of the animals.
  function example(session, id) {
    const { row, level } = session;
    const trio = ['bc','pr','gb'];
    const pair = ['bc','pr'];
    const alt = {
      twin: ['pc'], bye: pair, fuse: pair, turn: pair, trade: pair,
      wheel: trio, flip: trio, sun: trio, morph: trio,
    };
    if (fits(id, row.length, capacity(level)) && !same(cast(row, id), row)) return row;
    if (alt[id]) return alt[id];
    return [id === 'blue' || id === 'cat' ? 'pr' : 'bc'];
  }

  function guideRow(row, x, y, area, h) {
    const bunny = row.some(p => p[1]==='r');
    const size = Math.min(area/row.length,h*(bunny ? .742 : .87));
    return row.map((p,i) => pal(p,x + (i-(row.length-1)/2)*size,y+size*(bunny ? .54 : .417),size)).join('');
  }

  function help(g, session, action) {
    const { w, h } = g;
    const spellsHere = session.level.shelf;
    const n = spellsHere.length;
    // Phone browser bars can leave less than 300px in landscape. Split
    // the picture guide there so each example still has a full touch target.
    const short = h<320 || (h<350 && w>=450);
    const split = short && n>2;
    const rows = split ? Math.ceil(n/2) : n;
    const width = Math.min(w*.898, h*(split ? 1.88 : 1.045), 1040);
    const card = split ? width*.49 : width;
    const small = w/h < .74;
    const compact = !split && h < 400 && n === 5;
    const head = compact ? h*.145 : Math.min(small ? h*.151 : h*.183, width*.292);
    const foot = short ? h*.197 : compact ? h*.141 : Math.min(h*.139,width*.225);
    const rowH = Math.min((h*(compact || split ? .946 : .873)-head-foot)/rows,card*(split ? .31 : .181),134);
    const height = head + rows*rowH + foot;
    const x = w/2, y = h/2;
    const l = x-width/2, t = y-height/2;
    const rim = width*.011;
    const r = Math.min(width,height)*.067;
    let out = `<g opacity=".56">${panel(x,y,w,h,0,'#132135')}</g>` +
      shadow(x,y+height*.472,width*.559,height*.09) +
      panel(x,y+rim*.4,width+rim*2,height+rim*2,r+rim,'url(#frame)','#572511',rim*.77) +
      panel(x,y,width-rim,height-rim,r,'url(#parchment)','#773410',rim*.43) +
      panel(x,y,width-2*rim,height-2*rim,r*.86,'none','#ffe6a3',rim*.59);
    out += letters('Match the wish!',x,t+head*.376,head*.345,{ fill:'#ffcd38',weight:18,maxWidth:width*.747 }) +
      letters(session.level.trail?'Tap the cloud to pick a wish':g.leading?'Start on the mushroom':'Hold a tool to see what it does',x,t+head*.786,head*.159,
        { edge:null, fill:'#733718',weight:13,maxWidth:width*.845 });
    spellsHere.forEach((id,i) => {
      const right = i >= rows;
      const cx = x + (split ? (right ? .244 : -.244)*width : 0);
      const left = cx-card/2;
      const cy = t + head + rowH*(i%rows+.5+(right && n%2 ? .5 : 0));
      const before = example(session,id);
      const after = cast(before, id);
      const toolSize = Math.min(card*.116,rowH*.826);
      const cell = card*.252;
      const chartHeight = Math.min(rowH*.878,card*.154);
      const labels = card*.165;
      const art = panel(cx,cy,card*.916,rowH*.91,rowH*.33,i%2===0?'#fffbdf':'#ffe9ab') +
        item(id,left+card*.124,cy,toolSize,before) +
        letters(spells[id].name,left+card*.262,cy,rowH*.225,{edge:null,fill:'#6b3019',weight:16,maxWidth:labels*(game.lang==='he'?.86:1)}) +
        guideRow(before,left+card*.504,cy,cell,chartHeight) +
        icon('next',left+card*.665,cy,Math.min(rowH*.37,card*.052),'#ba743b') +
        guideRow(after,left+card*.825,cy,cell,chartHeight);
      const unavailable = !!session.won || !fits(id,session.row.length,capacity(session.level));
      const label = word(unavailable ? '{tip}. Unavailable now' : '{tip}. Find this tool',{tip:word(spells[id].tip)});
      out += action('show-'+id,label,cx,cy,card*.915,rowH*.923,
        unavailable ? '<g opacity=".68">'+art+'</g>' : art,unavailable);
    });

    const bottom = y + height/2 - foot*.526;
    const par = session.route.par;
    const ph = Math.min(foot*.60,width*.105), pw = ph*2.59;
    const px = l+width*.764;
    const score = l + width*.323;
    const sz = Math.min(foot*.224,width*.04);
    out += letters(word(par===1?'{n} move for':'{n} moves for',{n:par}),l+width*.228,bottom,sz,
      { fill:'#783b1d',edge:null,weight:15,maxWidth:width*.285 });
    for (let i=-1; i<=1; i++) out += medal(score+width*.132+sz*1.075*i,bottom,sz*1.051,true,i*11);
    out += action('play','Back to the game',px,bottom,pw,ph,pill(px,bottom,pw,ph,'Play','play'));
    const size = Math.max(43,Math.min(h*.078,width*.108));
    const cx = Math.min(w-size*.548,l+width-rim), cy = Math.max(size*.55,t+rim*1.33);
    out += action('close','Close the guide',cx,cy,size,size,button('oak','close',cx,cy,size));
    return out;
  }
  game.draw.pill = pill;
  game.draw.bookButton = bookButton;
  game.overlay = (g,s,action) => ({map,help,album,wishes,recipe:game.recipeView})[s.panel](g,s,action);
})();
