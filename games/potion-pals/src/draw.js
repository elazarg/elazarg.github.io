// The game and the print/snapshot tests share these SVG drawing primitives.
// Positions are centres, apart from pal sprites which stand on a baseline.
(() => {
  'use strict';
  const game = globalThis.PotionPals;
  const { colours, animals, spells, letters } = game;
  const at = (x, y, content, scale = 1, angle = 0, attrs = '') =>
    `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})" ${attrs}>${content}</g>`;
  const artUrl = name => globalThis.potionArt?.[name] || 'art/' + name + '.webp';
  game.artUrl = artUrl;
  const image = (name, x, y, width, height = width) =>
    `<image xlink:href="${artUrl(name)}" x="${x - width/2}" y="${y - height/2}" width="${width}" height="${height}" preserveAspectRatio="none"/>`;
  const ellipse = (x, y, rx, ry, fill, opacity = 1) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" opacity="${opacity}"/>`;
  const circle = (x, y, radius, fill, opacity) => ellipse(x, y, radius, radius, fill, opacity);
  const shadow = (x, y, rx, ry, opacity = .8) => ellipse(x, y, rx, ry, 'url(#shadow)', opacity);
  const path = (d, fill, stroke = 'none', width = 0) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const line = (d, stroke, width) => path(d, 'none', stroke, width);
  const panel = (x, y, w, h, r, fill, edge = 'none', width = 0) =>
    `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${edge}" stroke-width="${width}"/>`;

  function gradient(id, stops, radial = false, attrs = '') {
    const tag = radial ? 'radialGradient' : 'linearGradient';
    return '<' + tag + ' id="' + id + '" ' + (radial ? '' : 'x1="0" x2="0" y1="0" y2="1" ') + attrs + '>' +
      stops.map(([offset, color, alpha = 1]) =>
        `<stop offset="${offset}" stop-color="${color}" stop-opacity="${alpha}"/>`).join('') + '</' + tag + '>';
  }

  const defs = [
    gradient('shadow', [[0, '#391808', .84], [.54, '#451702', .53], [1, '#432107', 0]], true),
    gradient('aura', [[0, '#fffbc3'], [.4, '#fff599', .63], [1, '#ffeb7a', 0]], true),
    gradient('light', [[0, '#fff'], [.62, '#fffef2', .59], [1, '#fff', 0]], true),
    gradient('cloud', [[0, '#fffef7'], [.48, '#fffdf3'], [.82, '#fff8e9'], [1, '#f4e8f3']]),
    gradient('rim', [[0, '#fff'], [.62, '#fff'], [.88, '#dbf2ff'], [1, '#bbd1f3']]),
    gradient('star', [[0, '#fffdb0'], [.23, '#ffed51'], [.64, '#ffbf14'], [1, '#ff8c08']]),
    gradient('heart', [[0, '#ffb3bd'], [.3, '#ff627c'], [.8, '#f72d5f'], [1, '#c41e4b']]),
    gradient('dew', [[0, '#8debff'], [.42, '#2499f4'], [1, '#036cda']]),
    gradient('parchment', [[0, '#fffbce'], [.16, '#fff2bc'], [.8, '#ffedb5'], [1, '#ffd386']]),
    gradient('frame', [[0, '#d78739'], [.45, '#b35a24'], [1, '#7a3119']]),
    gradient('mint', [[0, '#aff440'], [.2, '#8add24'], [.74, '#42b11e'], [1, '#219327']]),
    gradient('honey', [[0, '#fff884'], [.36, '#ffcf27'], [1, '#ff9413']]),
    gradient('cocoa', [[0, '#9c4c24'], [1, '#632416']]),
    gradient('coaster', [[0, '#8f481d'], [.53, '#64321c'], [.7, '#cb6828'], [.94, '#f0a649'], [1, '#7b3414']]),
    gradient('wing', [[0,'#fffffc'],[.53,'#bcf4ff'],[1,'#78aee7']]),
    gradient('bug', [[0,'#58619a'],[.38,'#3b3367'],[1,'#281c49']]),
    gradient('lamp', [[0,'#fff'],[.49,'#ffff9c'],[.81,'#ffe629'],[1,'#ffac1c']],true),
    gradient('iris', [[0,'#230f29'],[.43,'#391730'],[1,'#963b50']]),
    gradient('fur-b', [[0, '#91d4ff'], [.75, '#91d4ff'], [1, '#b2dffe', 0]], true),
    gradient('fur-p', [[0, '#ff94b6'], [.75, '#ff9bb6'], [1, '#ffb2cd', 0]], true),
    gradient('fur-g', [[0, '#ffce66'], [.75, '#ffce66'], [1, '#ffdf90', 0]], true),
  ].join('');

  const drop = 'M0 -42C-11 -23 -31 0 -31 15A31 30 0 0 0 31 15C31 0 11 -23 0 -42Z';
  const heart = 'M0 -23C-25 -62 -72 -22 -34 11L-5 39Q0 43 5 39L34 11C72 -22 25 -62 0 -23Z';
  const star = 'M-7 -39Q0 -54 7 -39L17 -19L40 -16Q56 -14 44 -2L27 14L31 37Q34 52 20 45L0 34L-20 45Q-34 52 -31 37L-27 14L-44 -2Q-56 -14 -40 -16L-17 -19Z';
  const marks = { b: drop, p: heart, g: star };
  const tone = { b: '#138ae2', p: '#f5387a', g: '#ffb000' };
  const shine = 'M0 -50Q5 -7 38 0Q5 5 0 50Q-5 5 -38 0Q-5 -7 0 -50Z';
  function glint(x, y, size, fill = '#fffbd0', phase = 0) {
    return at(x, y, `<g class="glint" style="animation-delay:-${phase}s">` +
      circle(0, 0, 75, 'url(#aura)', .75) + path(shine, fill) + '</g>', size / 100);
  }

  function medal(x, y, size, lit, angle = 0) {
    const art = lit ?
      path(star, 'url(#star)', '#b7550a', 10) + line(star, '#fff698', 4) +
      line('M-28 -8L-13 -9L-3 -29', '#fffcd9', 6) :
      path(star, '#914321', '#672814', 10) + line(star, '#e7a259', 4);
    return at(x, y, art, size / 100, angle);
  }

  function firefly(x,y,size,lit,phase=0) {
    const wing=path('M0 1C-6 -38 -39 -46 -36 -19C-34 -2 -19 5 0 1Z','url(#wing)','#464274',3.8) +
      line('M-30 -23Q-29 -34 -18 -23','#fff',4);
    const feelers=line('M-5 -23Q-6 -38 -17 -39M5 -23Q6 -38 17 -39','#372453',4.2)+
      circle(-18,-39,5,'#4f3768')+circle(18,-39,5,'#4f3768');
    const face=circle(0,-10,25,'#281843')+circle(0,-11,22,'url(#bug)')+
      circle(-9,-11,4.1,'#ffffef')+circle(9,-11,4.1,'#ffffef')+
      ellipse(-16,-5,3.8,2.9,'#ff8aa3')+ellipse(16,-5,3.8,2.9,'#ff8aa3')+
      line('M-4 -3Q0 2 4 -3','#fef2ef',2.4);
    const belly=ellipse(0,16,22,29,'#352553')+ellipse(0,20,19,22,lit?'url(#lamp)':'#837caa')+
      (lit ? glint(5,21,26,'#fff',phase) : line('M-10 20Q-9 15 -5 14','#b9b6dc',3.4));
    const wings=at(-11,10,wing)+'<g transform="translate(11 10) scale(-1 1)">'+wing+'</g>';
    return at(x,y,(lit ? circle(0,17,88,'url(#aura)') : '')+feelers+
      '<g class="wings" style="animation-delay:-'+phase+'s">'+wings+'</g>'+belly+face,size/100);
  }

  // Keep the same identifying features on the bottle and the pal. The
  // miniature faces inside Twins and Forest need a simpler silhouette.
  function animalIcon(kind, fill, small = false) {
    const ink = '#10522d';
    const eyes = (x,y) => circle(-x,y,5.5,ink) + circle(x,y,5.5,ink);
    if (kind === 'bunny') {
      const ear = ellipse(0,0,13,31,fill) + ellipse(0,-4,5,20,'#ff8397');
      return at(-17,-25,ear,1,-12) + at(17,-25,ear,1,12) +
        ellipse(0,18,35,29,fill) + eyes(15,15) +
        path('M-5 22H5L0 28Z',ink,ink,2);
    }
    if (kind === 'bear') {
      return circle(-29,-21,18,fill) + circle(29,-21,18,fill) +
        ellipse(0,7,41,32,fill) + eyes(16,4) + ellipse(0,14,7,5,ink);
    }
    const head = path('M-37 8L-40 -42L-11 -21H11L40 -42L37 8Z',fill,fill,4) +
      ellipse(0,8,39,30,fill);
    if (small) return head + eyes(15,6);
    const whiskers = line('M-32 7L-56 1M-32 16L-56 22M32 7L56 1M32 16L56 22',fill,6.5);
    const stripes = path('M-13 -22L-6 -22L-9 -11ZM-4 -22H4L0 -6ZM6 -22H13L9 -11Z',ink);
    return head + whiskers + stripes + eyes(15,5) +
      line('M-8 16Q-5 22 0 16Q5 22 8 16',ink,3.5);
  }

  function icon(kind, x, y, size, colour = '#fff8d9') {
    const f = colour;
    let art;
    switch (kind) {
      case 'sound': case 'mute':
        art = path('M-39 -14H-25L-4 -32V32L-25 14H-39Z', f, f, 9);
        art += kind === 'mute' ? line('M15 -13L39 13M39 -13L15 13', f, 10) :
          line('M13 -16Q29 0 13 16M28 -30Q57 0 28 30', f, 10);
        break;
      case 'map':
        art = [-1, 1].flatMap(dx => [-1, 1].map(dy => panel(21*dx, 21*dy, 33, 33, 8, f))).join('');
        break;
      case 'help': art = letters('?', 0, 0, 90, { fill: f, edge: null, weight: 19 }); break;
      case 'close': art = line('M-28 -28L28 28M28 -28L-28 28', f, 19); break;
      case 'back': art = line('M11 -33L-21 0L11 33', f, 19); break;
      case 'forward': art = line('M-11 -33L21 0L-11 33', f, 19); break;
      case 'next':
        art = line('M-37 0H32M5 -32L37 0L5 32', f, 17); break;
      case 'play': art = path('M-24 -36L34 0L-24 36Z', f, f, 9); break;
      case 'pause': art = panel(-18,0,19,73,6,f) + panel(18,0,19,73,6,f); break;
      case 'undo':
        art = path('M-7 -39L-45 -11L-7 17V0C19 -3 34 9 35 34C56 4 40 -24 -7 -23Z', f, f, 5);
        break;
      case 'replay':
        art = line('M-27 -18A34 34 0 1 1 -30 14', f, 15) +
          path('M-43 -42L-42 -8L-10 -14Z', f, f, 6);
        break;
      case 'bonus':
        art = line('M0 0C-18 -29 -43 -31 -43 0S-18 29 0 0C18 -29 43 -31 43 0S18 29 0 0Z', f, 14);
        break;
      case 'check': art = line('M-35 0L-9 25L35 -26', f, 17); break;
      case 'hint':
        art = line('M0 -44V-52M-28 -32L-35 -40M28 -32L35 -40M-39 -7H-47M39 -7H47M-32 15L-40 21M32 15L40 21', '#fff3a2', 6) +
          path('M-12 22C-12 11 -27 7 -27 -9A27 27 0 0 1 27 -9C27 7 12 11 12 22Z', 'url(#star)', '#fff7bd', 4) +
          line('M-14 -11Q-13 -22 -2 -23', '#fff', 6) +
          line('M-11 30H11M-7 40H7', '#fff4cd', 7);
        break;
      case 'turn': case 'wheel': case 'morph':
        art = line('M-32 -12A33 33 0 0 1 32 -12M32 12A33 33 0 0 1 -32 12', f, 11) +
          path('M14 -13L35 -5L44 -27ZM-14 13L-35 5L-44 27Z', f, f, 5);
        if (kind === 'wheel') art += at(0, 0, path(star, f), .34);
        if (kind === 'morph') art += at(0, 0, animalIcon('cat', f, true), .4);
        break;
      case 'twin':
        art = at(-24, 6, animalIcon('cat', f, true), .52) + at(24, 6, animalIcon('cat', f, true), .52) +
          at(0, -29, path(shine, f), .25); break;
      case 'bye':
        art = path('M-4 5C-12 -32 -19 -29 -44 -39Q-46 -4 -22 -4Q-42 0 -30 10Q-24 15 -15 12Q-22 26 -7 26ZM4 5C12 -32 19 -29 44 -39Q46 -4 22 -4Q42 0 30 10Q24 15 15 12Q22 26 7 26Z', f); break;
      case 'fuse':
        art = at(-30,-23,path(drop,f),.38) + at(30,-23,path(heart,f),.38) +
          line('M-33 6Q-25 24 0 24Q25 24 33 6', f, 9) + circle(0,24,16,f); break;
      case 'trade': case 'flip':
        art = line('M-38 -17H37L19 -34M38 17H-37L-19 34', f, 11); break;
      case 'sun':
        art = at(0,0,path(star,f),.75) + at(-36,-30,path(shine,f),.29) + at(39,24,path(shine,f),.25); break;
      case 'cat': case 'bunny': case 'bear': art = animalIcon(kind, f); break;
      default: art = '';
    }
    return at(x, y, art, size / 100);
  }

  function button(base, symbol, x, y, size) {
    const well = base === 'jade' ? '#226820' : base === 'gold' ? '#b5540d' : '#57200f';
    const s = (symbol === 'hint' ? .68 : .63) * size;
    return shadow(x, y + size*.4, size*.58, size*.19, .62) +
      image(base, x, y, size) + icon(symbol, x, y + size*.025, s, well) + icon(symbol, x, y, s);
  }

  // The mirror, exchanged coats and paint on the brush are read from
  // the current row. Preserve the highlights and the gold rims on the art.
  const toolDefs =
    '<clipPath id="paint-tip"><path d="M215 56 Q244 29 294 34 T354 14 L380 8 V174 L327 174 L334 119 L302 157 L311 113 Q292 118 288 96 Q285 78 260 86 Q236 88 255 59Z"/></clipPath>' +
    '<clipPath id="top-arrow"><path d="M25 173 Q40 39 268 74 L274 43 Q323 82 344 126 Q284 155 245 166 L257 129 Q121 70 25 173Z"/></clipPath>' +
    '<clipPath id="bottom-arrow"><path d="M24 229 Q64 204 119 190 L110 229 Q268 287 345 181 Q354 347 106 295 L91 316 Q43 276 24 229Z"/></clipPath>' +
    Object.entries({
      bp:'0 0 1 0 0  1 0 0 0 0  0 1 0 0 0',
      bg:'0 0 1 0 0  0 .65 .35 0 0  1 0 0 0 0',
      pb:'0 1 0 0 0  0 0 1 0 0  1 0 0 0 0',
      pg:'1 0 0 0 0  .33 0 .67 0 0  0 1 0 0 0',
    }).map(([id,matrix]) =>
      '<filter id="tint-'+id+'" color-interpolation-filters="sRGB"><feColorMatrix values="'+matrix+' 0 0 0 1 0"/></filter>'
    ).join('');

  function token(c,x,y,scale) {
    return at(x,y,path(marks[c],'url(#'+({b:'dew',p:'heart',g:'star'})[c]+')','#fff8e1',9)+
      line(marks[c],({b:'#0575bf',p:'#d82858',g:'#ee8b00'})[c],3)+
      line(({b:'M-9 -9L-16 6',p:'M-34 -14Q-31 -24 -19 -26',g:'M-26 -8L-10 -10L-3 -26'})[c],'#fff',6),scale);
  }

  function ride(code,x,y,size) {
    return image('tool-balloon',x,y,size) +
      (code ? pal(code,x,y+size*.417,size*.422,{tag:false}) : '');
  }

  function item(id, x, y, size, row = [], extras=true) {
    const spell = spells[id];
    const img = image(spell.asset,192,192,384);
    function tint(part, base, pal) {
      if (!pal || base === pal[0]) return '';
      return '<g clip-path="url(#'+part+')"><g filter="url(#tint-'+base+pal[0]+')">'+img+'</g></g>';
    }
    let art = img;
    if (spell.asset === 'flask-green') {
      const s = id === 'bear' ? 180 : 204;
      art += icon(id,192,247,s,'#70314c') + icon(id,192,240,s,'#fffdfa');
    } else if (id === 'twin') {
      const code = row[0] || 'pc';
      const width = 169 / Math.max(palHeight(code), 1);
      art += pal(code,192,184 + width*palHeight(code)*.49,width);
      art += glint(263,127,55);
    } else if (id === 'trade') {
      art += tint('top-arrow','b',row[0]) + tint('bottom-arrow','p',row[1]);
      if (row[0]) art+=token(row[0][0],125,96,.761);
      if (row[1]) art+=token(row[1][0],249,274,.712);
    } else if (id === 'bye') {
      art=ride(row[0],192,192,384);
    } else if (id === 'fuse') {
      art += tint('paint-tip','p',row[0]);
      if (extras) {
        const cord='M97 161Q99 212 151 202';
        art=line(cord,'#783619',12)+line(cord,'#ffe17c',6)+ride(row[0],87,93,167)+art;
      }
    } else if (id === 'turn') {
      const arc = 'M102 200Q139 84 274 168L260 125M274 168L224 178';
      art += line(arc,'#92310c',36) + line(arc,'#fffbd8',22);
    } else if (id === 'morph') {
      art += at(248,129,animalIcon('cat','#fff8d9',true),1.34);
    } else if (id === 'flip') {
      art += icon('flip',250,126,141,'#763273') + icon('flip',250,120,141,'#fffdf4');
    }
    return at(x,y,at(-192,-192,art),size/384,0,'class="item" data-tool="'+id+'"');
  }

  // Sprite measurements use a common 384-unit width, with y=0 at the feet.
  // The kitten's curled tail puts its face and chest just left of centre.
  const sprites = {
    c: { h:384, pad:11, height:.95,  mid:-14, eyesY:-225, spacing:51.5, lid:33, badgeY:-116 },
    r: { h:464, pad:14, height:1.15, mid:0,   eyesY:-180, spacing:61,   lid:42, badgeY:-63 },
    b: { h:384, pad:5,  height:.975, mid:7,   eyesY:-256, spacing:50,   lid:30, badgeY:-100 },
  };
  const palHeight = code => sprites[code[1]].height;
  const rowHeight = row => Math.max(...row.map(palHeight));

  function pal(code, x, feet, size, { live = false, index = 0, tag = true } = {}) {
    const [c, a] = code;
    const { h, pad, mid, badgeY } = sprites[a];
    const badge = token(c,mid,badgeY,a==='c' ? .515 : .445);
    const img = image(animals[a] + '-' + colours[c],0,-h/2+pad,384,h);
    const mark = tag ? badge : '';
    const actor = live ? game.livePal(code,index,sprites[a],img,mark) : img + mark;
    return at(x,feet,actor,size/384);
  }

  function cloud(x, y, w, h) {
    const shape = 'M-142 -87C-129 -132 -77 -140 -49 -123C-22 -155 33 -159 64 -128C104 -145 153 -117 154 -81C202 -67 211 -19 190 7C212 48 184 86 148 88C137 127 99 143 64 128C36 154 -16 156 -44 133C-83 154 -129 139 -141 104C-185 107 -216 66 -193 26C-220 -21 -192 -72 -142 -87Z';
    return `<g transform="translate(${x} ${y}) scale(${w / 420} ${h / 310})">` +
      `<g opacity=".25" transform="translate(0 10)">${path(shape, '#417e8c', '#417e8c', 10)}</g>` +
      path(shape, 'url(#rim)', '#61afc5', 10) + line(shape, '#fff', 5) +
      `<g transform="translate(0 -5) scale(.96 .935)">${path(shape, 'url(#cloud)', '#c5eaf4', 4)}</g>` +
      line('M-176 -35Q-170 -53 -150 -58M-124 -87Q-118 -99 -101 -105', '#fff', 10) +
      '</g>';
  }

  function bubbleDot(x, y, r) {
    return circle(x, y + r * .21, r * 1.09, '#36757b', .25) +
      circle(x, y, r * 1.1, '#68afbf') + circle(x, y, r, 'url(#rim)') +
      circle(x, y - r * .12, r * .83, '#fffef5');
  }

  function heartCharm(x, y, size) {
    return at(x, y, path(heart, 'url(#heart)', '#fffef9', 11) + line(heart, '#bf2756', 3) +
      line('M-35 -16Q-33 -26 -24 -26', '#fff1f4', 7), size / 100, 13);
  }

  function hand(x, y, size) {
    const d = 'M-7 42C-15 30 -36 14 -38 4Q-39 -6 -29 -5L-16 2V-38Q-16 -52 -5 -52Q5 -52 5 -40V-13Q15 -22 23 -12Q35 -16 40 -6Q53 -6 53 9L48 34L42 46Z';
    return at(x, y, path(d, '#fff5d9', '#61331d', 7) +
      path('M-6 40L42 43L45 33Q16 37 -15 22Z', '#ffd3a2') +
      line('M4 -11V0M22 -9V-1M39 -4V3', '#ac6a36', 4) +
      panel(18, 49, 54, 18, 8, '#68cb9b', '#553416', 6), size / 113, -18);
  }

  Object.assign(game, { draw: { at, image, circle, ellipse, shadow, path, line, panel, defs,
    marks, tone, sprites, glint, medal, firefly, icon, button, item, ride, toolDefs, pal, palHeight, rowHeight, cloud, bubbleDot, heartCharm, hand } });
})();
