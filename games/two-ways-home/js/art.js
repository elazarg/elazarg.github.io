// All pictures, as SVG strings. Light comes from the upper left everywhere.
(function (root) {
  const C = {
    r: ['#ef5b4c', '#c33a3c', '#ff9a86'], y: ['#f9bf26', '#d98f12', '#ffe487'], b: ['#3f8fe6', '#2563b8', '#8fc6ff'],
    g: ['#56b862', '#328a48', '#a2e39a'], w: ['#b3adc4', '#8a839f', '#dcd8e6'], n: ['#f3dfc0', '#d2b48a', '#fff5e2'],
  };
  const MARK = { // each colour has its own tummy sign, so colour is never the only clue
    r: 'M0,6 C-9,-1 -6,-8 0,-3.5 C6,-8 9,-1 0,6Z',
    y: 'M0,-7.5 L2.2,-2.6 7.4,-2.2 3.4,1.3 4.7,6.4 0,3.6 -4.7,6.4 -3.4,1.3 -7.4,-2.2 -2.2,-2.6Z',
    b: 'M0,-7.5 C3,-3 5.5,-.5 5.5,2 A5.5,5.5 0 0 1 -5.5,2 C-5.5,-.5 -3,-3 0,-7.5Z',
    g: 'M-6,5 C-8,-4 0,-8 7,-6 C8,2 2,8 -6,5Z',
  };
  const mark = (c, s = 1, fill = '#fff') => MARK[c] ? `<path d="${MARK[c]}" transform="scale(${s})" fill="${fill}" fill-opacity=".92"/>` : '';
  const g = (x, y, s, inner, extra = '') => `<g transform="translate(${x} ${y}) scale(${s})" ${extra}>${inner}</g>`;

  function hatArt(h) { // origin: where the hat touches the head
    if (h === 'k') return `<path d="M-15,3 L-18,-17 -8,-8 0,-22 8,-8 18,-17 15,3 Q0,8 -15,3Z" fill="#ffd23f" stroke="#c98a10" stroke-width="2" stroke-linejoin="round"/><path d="M-15,-1 Q0,5 15,-1" fill="none" stroke="#c98a10" stroke-width="1.6"/><circle cy="-4.500" r="3" fill="#e8445a"/><circle cx="-9" cy="-3" r="2" fill="#39a7e0"/><circle cx="9" cy="-3" r="2" fill="#39a7e0"/>`;
    if (h === 'f') return `<path d="M0,4 Q-2,-2 0,-8" stroke="#3a8d4c" stroke-width="3" fill="none"/>${[0, 72, 144, 216, 288].map(a => `<ellipse cy="-8.500" rx="5.600" ry="7.500" fill="#ff8fc4" stroke="#d9559b" stroke-width="1.200" transform="translate(0 -11) rotate(${a})"/>`).join('')}<circle cy="-11" r="5" fill="#ffe066" stroke="#d9a21b" stroke-width="1"/>`;
    if (h === 'p') return `<path d="M-13,3 L0,-30 13,3 Q0,8 -13,3Z" fill="#8c62e0"/><path d="M-9.500,-6 L6,-14 8.500,-8 -11.500,1Z M-4,-20 L1,-27.500 3.500,-22 -6,-15Z" fill="#c9b2ff"/><circle cy="-31" r="5" fill="#ff7a59"/>`;
    return '';
  }
  function ears(k, c) {
    const [m, d, l] = c;
    if (k === 'c') return [-1, 1].map(s => `<g transform="scale(${s} 1)"><path d="M3,-62 L20,-88 Q23,-91 25,-87 L29,-48Z" fill="${m}"/><path d="M12,-64 L20,-79 24,-57Z" fill="#ffb8b0"/></g>`).join('');
    if (k === 'b') return [-1, 1].map(s => `<g transform="translate(${s * 11} -84) rotate(${s * 10})"><ellipse rx="8.500" ry="27" fill="${s < 0 ? m : d}"/><ellipse rx="4" ry="19" fill="#ffc4c4"/></g>`).join('');
    if (k === 'o') return [-1, 1].map(s => `<circle cx="${s * 25}" cy="-62" r="13" fill="${s < 0 ? m : d}"/><circle cx="${s * 25}" cy="-62" r="7" fill="${l}"/>`).join('');
    return '';
  }
  const GIRTH = { c: 1, b: 0.88, o: 1.18, e: 1 };
  const tails = (k, [m, d, l]) => (k === 'c' ? `<path d="M22,-10 q22,0 17,-24 q-2,-8 -8,-3" fill="none" stroke="${d}" stroke-width="8" stroke-linecap="round"/>` : k === 'b' ? `<circle cx="25" cy="-10" r="9" fill="${l}"/>` : '');
  // Feet stand at (0, 0). mood: '', 'happy', 'puzzled'. The big sign on the tummy says the colour once more.
  function critter(x, mood = '') {
    const k = x[0], c = C[x[1]], [m, d, l] = c, egg = k === 'e', shadow = x[1] === 'w';
    const body = egg ? 'M-27,-24 C-27,-50 -12,-68 0,-68 C12,-68 27,-50 27,-24 C27,-6 15,0 0,0 C-15,0 -27,-6 -27,-24Z' : 'M-29,-26 C-29,-57 -17,-70 0,-70 C17,-70 29,-57 29,-26 C29,-5 17,0 0,0 C-17,0 -29,-5 -29,-26Z';
    let s = tails(k, c) + ears(k, c), b = '';
    if (!egg) b += `<ellipse cx="-12" cy="-1" rx="10" ry="5" fill="${d}"/><ellipse cx="12" cy="-1" rx="10" ry="5" fill="${d}"/>`;
    b += `<path d="${body}" fill="${m}"/><path d="${egg ? 'M-26,-26 C-27,-6 -15,0 0,0 C15,0 27,-6 27,-24 C27,-34 24,-44 20,-51 C24,-26 12,-7 -4,-7 C-15,-7 -23,-14 -26,-26Z' : 'M-28,-28 C-29,-5 -17,0 0,0 C17,0 29,-5 29,-26 C29,-40 27,-50 22,-58 C27,-26 12,-7 -4,-7 C-16,-7 -25,-14 -28,-28Z'}" fill="${d}" fill-opacity=".45"/>`;
    b += `<ellipse cx="-12" cy="-59" rx="8" ry="4.500" fill="${l}" fill-opacity=".85" transform="rotate(-28 -12 -59)"/>`;
    s += `<g transform="scale(${GIRTH[k]} 1)">${b}</g>`;
    if (MARK[x[1]]) s += `<ellipse cy="-15.500" rx="18" ry="14.500" fill="#fffdf6"/><g transform="translate(0 -15)">${mark(x[1], 1.7, d)}</g>`;
    const ink = shadow ? '#5b5470' : '#33253f';
    let f = '';
    if (egg || mood === 'happy') {
      const up = egg ? 1 : -1;
      f += [-1, 1].map(q => `<path d="M${q * 11 - 5},-32 q5,${up * 7} 10,0" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`).join('');
    } else {
      f += [-1, 1].map(q => `<ellipse class="eye" cx="${q * 11}" cy="-33" rx="4.600" ry="5.600" fill="${ink}"/><circle cx="${q * 11 - 1.5}" cy="-35.200" r="1.700" fill="#fff"/>`).join('');
      if (mood === 'puzzled') f += `<path d="M-17,-43 l10,2 M7,-44 l10,-4" stroke="${ink}" stroke-width="2.600" stroke-linecap="round"/>`;
    }
    if (!egg) {
      if (k === 'o') f += `<ellipse cy="-23" rx="12.500" ry="8.500" fill="${l}"/>`;
      f += `<path d="M${k === 'o' ? -5 : -3.2},-27.500 h${k === 'o' ? 10 : 6.4} l${k === 'o' ? -5 : -3.2},${k === 'o' ? 5 : 3.6}Z" fill="${ink}" stroke="${ink}" stroke-width="1.500" stroke-linejoin="round"/>`;
      f += mood === 'happy' ? `<path d="M-5.500,-22 q5.500,8 11,0Z" fill="#8c2438"/>` : mood === 'puzzled' ? `<ellipse cy="-19" rx="2.800" ry="3" fill="${ink}"/>` : `<path d="M-5,-22 q2.500,3.500 5,0 q2.500,3.500 5,0" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>`;
      if (k === 'b' && mood !== 'puzzled') f += `<path d="M-3,-20.500 h6 v5.500 h-6Z M0,-20.500 v5" fill="#fff" stroke="${d}" stroke-width=".8"/>`;
      if (k === 'c') f += `<path d="M-20,-25 l-14,-4 M-20,-20 l-14,1 M20,-25 l14,-4 M20,-20 l14,1" stroke="#fff" stroke-opacity=".9" stroke-width="2" stroke-linecap="round"/>`;
      if (!shadow) f += `<ellipse cx="-20" cy="-25" rx="4.500" ry="3" fill="#ff7f8f" fill-opacity=".55"/><ellipse cx="20" cy="-25" rx="4.500" ry="3" fill="#ff7f8f" fill-opacity=".55"/>`;
    }
    s += `<g transform="translate(0 ${egg ? -7 : -14})">${f}</g>`;
    if (x[2] !== '-') s += g(0, egg ? -63 : -66, 1.25, hatArt(x[2]));
    return s;
  }
  const head = (k, c = 'n') => g(0, 23, 0.5, critter(k + c + '-'));

  // ---- Emblems: what a gate does, drawn in a box of about 52 by 52 around (0, 0).
  const dot = (c, r = 11, x = 0, y = 0) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="${C[c][0]}"/><path d="M${-r * 0.65},${-r * 0.25} A${r * 0.7},${r * 0.7} 0 0 1 ${-r * 0.1},${-r * 0.7}" stroke="${C[c][2]}" stroke-width="${r * 0.2}" stroke-linecap="round" fill="none"/>${mark(c, r / 9.5)}</g>`;
  const INK = '#5a4636';
  const arrow = (x1, y1, x2, y2, bend = 0) => {
    const mx = (x1 + x2) / 2 + (y2 - y1) * bend, my = (y1 + y2) / 2 - (x2 - x1) * bend, a = Math.atan2(y2 - my, x2 - mx), p = t => `${(x2 - 6 * Math.cos(a + t)).toFixed(1)},${(y2 - 6 * Math.sin(a + t)).toFixed(1)}`;
    return `<path d="M${x1},${y1} Q${mx},${my} ${x2},${y2} M${p(0.6)} L${x2},${y2} L${p(-0.6)}" fill="none" stroke="${INK}" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/>`;
  };
  const engine = `<path d="M-8,6 V-9 H0 V-3 H6 V-9 H9 V-3 Q13,-2 13,6Z" fill="#d6483f"/><path d="M-6,-7 h4 v4 h-4Z" fill="#cfeaff"/><circle cx="-4" cy="7" r="3.500" fill="#4a3a4a"/><circle cx="7" cy="7" r="3.500" fill="#4a3a4a"/>`;
  const wagon = (c, x, o = 1) => `<g transform="translate(${x} 0)" opacity="${o}"><rect x="-6" y="-4" width="12" height="9" rx="2" fill="${c}"/><circle cx="-3" cy="7" r="2.500" fill="#4a3a4a"/><circle cx="3" cy="7" r="2.500" fill="#4a3a4a"/></g>`;
  const WAG = ['#f0a63c', '#5fb58c', '#6f8fd8'];
  const TRAIN = ['turn', 'dropLast', 'dropFirst', 'first', 'last'];
  function emblem(q) {
    switch (q.t) {
      case 'id': return `<g fill="#8fae6a">${[[-10, 9, -14], [8, -7, 14]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><ellipse cy="3" rx="6" ry="7"/><circle cx="-6" cy="-7" r="2.600"/><circle cy="-9" r="2.800"/><circle cx="6" cy="-7" r="2.600"/></g>`).join('')}</g>`;
      case 'paint': return `<path d="M-20,-4 C-24,-20 -8,-25 0,-20 C10,-27 24,-16 20,-3 C27,8 14,17 9,14 C8,20 9,25 4,25 C-1,25 1,18 -3,16 C-14,22 -27,10 -20,-4Z" fill="${C[q.c][0]}"/><path d="M-13,-9 Q-10,-16 -2,-15" stroke="${C[q.c][2]}" stroke-width="4" stroke-linecap="round" fill="none"/>${g(1, 0, 1.9, mark(q.c))}`;
      case 'swap': return dot(q.a, 11, -13) + dot(q.b, 11, 13) + arrow(-12, -14, 12, -14, 0.42) + arrow(12, 14, -12, 14, 0.42);
      case 'cyc': {
        const at = i => { const a = -Math.PI / 2 + i * 2 * Math.PI / 3; return [17 * Math.cos(a), 17 * Math.sin(a) + 3]; };
        const on = (i, o) => { const a = -Math.PI / 2 + (i + o) * 2 * Math.PI / 3; return [23 * Math.cos(a), 23 * Math.sin(a) + 3].map(v => +v.toFixed(1)); };
        return [0, 1, 2].map(i => arrow(...on(i, 0.3), ...on(i, 0.72), 0.2)).join('') + [0, 1, 2].map(i => dot(q.ring[i], 9.5, ...at(i).map(v => +v.toFixed(1)))).join('');
      }
      case 'hat': return g(0, 11, 1.25, hatArt(q.h));
      case 'be': return head(q.k);
      case 'to': return g(0, 27, 0.56, critter(q.x));
      case 'sleep': return `<path d="M8,-20 A20,20 0 1 0 20,10 A17,17 0 0 1 8,-20Z" fill="#7a78c9"/><path d="M8,-14 h9 l-9,9 h9 M19,-25 h6 l-6,6 h6" stroke="#7a78c9" stroke-width="2.600" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
      case 'turn': return g(30, 6, 0.9, engine) + WAG.map((c, i) => wagon(c, 11 - i * 15)).join('') + arrow(14, -8, -22, -8, -0.4) + arrow(-19, 18, 12, 18, -0.35);
      case 'dropLast': return g(30, 2, 0.9, engine) + wagon(WAG[0], 11) + wagon(WAG[1], -4) + `<g transform="translate(-27 12) rotate(-18)">${wagon(WAG[2], 0, 0.45)}</g><path d="M-16,-12 l0,20" stroke="#d6483f" stroke-width="3" stroke-dasharray="4 4" stroke-linecap="round"/>`;
      case 'dropFirst': return g(30, 2, 0.9, engine) + `<g transform="translate(12 17)">${wagon(WAG[0], 0, 0.45)}</g>` + wagon(WAG[1], -6) + wagon(WAG[2], -21) + `<path d="M12,-13 l0,17" stroke="#d6483f" stroke-width="3" stroke-dasharray="4 4" stroke-linecap="round"/>`;
      case 'first': case 'last': { const at = q.t === 'first' ? 0 : 2; return g(31, 12, 0.9, engine) + `<g transform="translate(0 10)">${WAG.map((c, i) => wagon(i === at ? c : '#cdbfa8', 12 - i * 16)).join('')}</g>` + g(12 - at * 16, -9, 0.55, emblem(q.g)); }
    }
    return '';
  }

  // ---- Signs. A gate with several rules is several independent boards: an arrow out of A + B is a pair of arrows.
  // sign(gate, 'row' or 'stack') gives { w, h, svg } with the middle at (0, 0).
  const plank = (w, h, inner, fill = '#fff8e6') => ({ w, h, svg: `<rect x="${-w / 2}" y="${-h / 2 + 3}" width="${w}" height="${h}" rx="14" fill="#8a5a2f"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="14" fill="#c98d4e"/><rect x="${-w / 2 + 4}" y="${-h / 2 + 4}" width="${w - 8}" height="${h - 8}" rx="10" fill="${fill}"/>${inner}` });
  function join(boxes, dir, gap, arrows) {
    const row = dir === 'row', sum = boxes.reduce((a, b) => a + (row ? b.w : b.h) + gap, -gap), w = row ? sum : Math.max(...boxes.map(b => b.w)), h = row ? Math.max(...boxes.map(b => b.h)) : sum;
    let at = -sum / 2, svg = arrows ? '' : row ? `<rect x="${-w / 2 + 12}" y="-7" width="${w - 24}" height="14" fill="#8a5a2f"/>` : `<rect x="-7" y="${-h / 2 + 12}" width="14" height="${h - 24}" fill="#8a5a2f"/>`;
    boxes.forEach((b, i) => {
      const size = row ? b.w : b.h, p = at + size / 2; svg += g(row ? p : 0, row ? 0 : p, 1, b.svg); at += size + gap;
      if (arrows && i < boxes.length - 1) svg += `<g transform="translate(${row ? `${at - gap / 2} 0` : `0 ${at - gap / 2}`}) rotate(${row ? 0 : 90})"><circle r="12" fill="#ef5b4c"/><path d="M-3.500,-6 L3.500,0 -3.500,6" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    });
    return { w, h, svg };
  }
  const mini = x => g(0, 27, 0.54, critter(x));
  const rule = (left, right, big) => (big ? plank(112, 68, g(-29, 1, 1, left) + arrow(-7, 0, 8, 0) + g(31, 1, 1, right)) : plank(96, 52, g(-25, 0, 1, left) + arrow(-6, 0, 7, 0) + g(26, 0, 1, right)));
  const SHOW = { seeColour: [['cr-', 'er-'], ['bb-', 'eb-']], seeKind: [['cr-', 'cw-'], ['bb-', 'bw-']], seeHat: [['cyk', 'ewk'], ['bbf', 'ewf']] };
  function sign(q, dir = 'row') {
    if (q.hidden) return { w: 78, h: 72, svg: curtain(78, 72) };
    if (SHOW[q.t]) return join(SHOW[q.t].map(([a, b]) => rule(mini(a), mini(b), true)), dir, 5);
    if (q.t === 'by') return join(Object.entries(q.map).map(([k, r]) => {
      const big = r.t === 'to', s = big ? 1.1 : 0.85;
      return rule(g(0, 0, s, q.attr === 0 ? head(k) : q.attr === 1 ? dot(k, 20) : g(big ? 2 : 0, 9, big ? 1 : 1.05, hatArt(k))), g(big ? 0 : 1, 0, big ? 0.97 : 0.68, emblem(r)), big);
    }), dir, 5);
    if (q.t === 'then') return join(q.gs.map(x => sign(x, 'stack')), dir, 14, true);
    if (TRAIN.includes(q.t)) return plank(110, 70, g(0, 0, 1.1, emblem(q)));
    return plank(70, 70, g(0, 0, 1.12, emblem(q)));
  }
  const curtain = (w, h) => `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="14" fill="#6a3fb0"/>${[-0.36, -0.12, 0.12, 0.36].map(x => `<path d="M${x * w},${-h / 2 + 3} q5,${h / 2} 0,${h - 6}" stroke="#4c2a88" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>`).join('')}<path d="${MARK.y}" transform="scale(2.400)" fill="#ffdf6b"/>`;
  // A gate: two posts standing on the bridge and its sign. at = { dx, lift, k, dir }
  // A gate is a magic pad lying on the bridge, and a sign standing in the water next to it. (0, 0) is where the sign's legs stand.
  const FOOT = 14;
  const ripple = w => `<ellipse cy="1" rx="${w}" ry="6" fill="#fff" opacity=".28"/><ellipse cy="2" rx="${w * 0.8}" ry="3.500" fill="#1d3a4a" opacity=".2"/>`;
  function gateArt(q, at) {
    const b = sign(q, at.dir), half = b.w * at.k / 2 - 13;
    return ripple(half + 14) + [-1, 1].map(s => `<rect x="${s * half - 5}" y="${-FOOT - 12}" width="10" height="${FOOT + 14}" rx="4" fill="#a56c37"/><rect x="${s * half - 5}" y="${-FOOT - 12}" width="4" height="${FOOT + 14}" rx="2" fill="#d39a5b"/>`).join('') + g(0, -FOOT - b.h * at.k / 2, at.k, b.svg, 'class="sign"');
  }
  const pad = open => (open ? `<ellipse rx="25" ry="10" fill="#fff" fill-opacity=".35" stroke="#fff" stroke-width="4" stroke-dasharray="9 7" stroke-linecap="round"/>`
    : `<ellipse cy="2.500" rx="26" ry="11" fill="#5b2f9c"/><ellipse rx="26" ry="11" fill="#9a62ea"/><ellipse rx="19" ry="7.500" fill="none" stroke="#ffdf6b" stroke-width="2.500"/><ellipse rx="10" ry="4" fill="#d9bcff"/>`);
  const slotArt = `<g class="gap"><rect x="-44" y="-84" width="88" height="86" rx="22" fill="#fff" fill-opacity=".3" stroke="#fff" stroke-width="5" stroke-dasharray="13 10" stroke-linecap="round"/><path d="M0,-58 v34 M-17,-41 h34" stroke="#fff" stroke-width="7" stroke-linecap="round"/></g>`;
  const seatArt = `<g class="gap" transform-origin="0 0"><path d="M-31,-23 C-31,-49 -17,-62 0,-62 C17,-62 31,-49 31,-23 C31,-5 18,2 0,2 C-18,2 -31,-5 -31,-23Z" fill="#fff" fill-opacity=".4" stroke="#fff" stroke-width="5" stroke-dasharray="11 9" stroke-linecap="round"/><path d="M0,-43 v26 M-13,-30 h26" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>`;
  const cart = c => `<ellipse cy="15" rx="22" ry="4" fill="#173247" opacity=".2"/><path d="M-20,-8 H20 L17,9 H-17Z" fill="${c}"/><path d="M-20,-8 H20 L19.200,-3 H-19.200Z" fill="#fff" opacity=".4"/><circle cx="-10" cy="11" r="5.500" fill="#40364f"/><circle cx="10" cy="11" r="5.500" fill="#40364f"/><circle cx="-10" cy="11" r="2" fill="#d9d2e5"/><circle cx="10" cy="11" r="2" fill="#d9d2e5"/>`;
  const loco = g(0, 0, 1.7, engine);

  // ---- Places
  const THEMES = [
    { sky: ['#74c8ef', '#e9f8dc'], far: '#a9d99a', near: '#74bd6a', sea: ['#6fd0cc', '#2b93b0'], grass: ['#8ed15c', '#5ba83f'], soil: '#b27a45', sun: '#fff3b0' },
    { sky: ['#48b7ec', '#ffefc0'], far: '#f7d79a', near: '#eeb96b', sea: ['#58d3cf', '#1787ab'], grass: ['#f6d98d', '#dfae55'], soil: '#c08648', sun: '#fff6c9' },
    { sky: ['#a9bdea', '#fae6ef'], far: '#a8b5dd', near: '#7d8cc4', sea: ['#93bddf', '#456ca9'], grass: ['#a5cfae', '#6ca287'], soil: '#7f7391', sun: '#ffffff' },
    { sky: ['#63c4e4', '#ffe3c0'], far: '#8fc6bd', near: '#5aa49c', sea: ['#4fb6cd', '#1a6590'], grass: ['#9bd06f', '#64a64a'], soil: '#a36b4a', sun: '#fff0b8' },
    { sky: ['#ffbf6b', '#fff0c4'], far: '#f3b577', near: '#d98a55', sea: ['#6cc6b2', '#1c7a82'], grass: ['#b9cf5b', '#82a13c'], soil: '#9c5f3b', sun: '#fff8d8' },
    { sky: ['#f56f6c', '#ffd993'], far: '#cf6f86', near: '#93456f', sea: ['#e88a8c', '#66397d'], grass: ['#e79ab0', '#b3638c'], soil: '#6d3a63', sun: '#ffe9a8' },
    { sky: ['#4a55a8', '#f7ac9b'], far: '#7467a8', near: '#454786', sea: ['#8d86c0', '#2b3a7c'], grass: ['#7fae8e', '#4c7f72'], soil: '#57466f', sun: '#ffdcb0' },
    { sky: ['#131a4d', '#5b4b9c'], far: '#3c3d86', near: '#262a66', sea: ['#4c55a8', '#131a4d'], grass: ['#5f8fa8', '#3c6385'], soil: '#3d3568', sun: '#fdf3cf', night: true },
  ];
  // A small landmark for each world, standing at (0, 0), about 100 high.
  const LANDMARK = [
    `<path d="M-6,0 Q-3,-30 -8,-50 H8 Q4,-30 8,0Z" fill="#8d5a34"/><circle cx="-20" cy="-58" r="24" fill="#4e9e45"/><circle cx="20" cy="-60" r="25" fill="#4e9e45"/><circle cx="0" cy="-78" r="29" fill="#62b655"/><circle cx="-12" cy="-86" r="13" fill="#8ad272"/>${[[-26, -50], [18, -52], [2, -72], [28, -70], [-10, -94]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.500" fill="#ef5b4c"/>`).join('')}`,
    `<path d="M-42,-4 H42 V4 H-42Z" fill="#b5475e"/><rect x="-3" y="-62" width="6" height="60" fill="#f3e3c0"/>${[-30, -11, 11, 30].map((x, i) => `<rect x="${x - 1.500}" y="-56" width="3" height="52" fill="#f7cf62"/><ellipse cx="${x}" cy="${-24 - (i % 2) * 9}" rx="9" ry="6" fill="${['#ef5b4c', '#f9bf26', '#3f8fe6', '#56b862'][i]}"/>`).join('')}<path d="M-50,-52 Q0,-70 50,-52 L0,-98Z" fill="#fff1d6"/><path d="M-50,-52 L0,-98 -28,-57Z M0,-98 L-8,-61 14,-60Z M0,-98 L50,-52 34,-56Z" fill="#ef6a5b"/><circle cy="-101" r="6" fill="#ffd23f"/>`,
    `<path d="M-40,0 V-54 Q-40,-92 0,-92 Q40,-92 40,-54 V0Z" fill="#7a6aa8"/><path d="M-32,0 V-54 Q-32,-84 0,-84 Q32,-84 32,-54 V0Z" fill="#fff2c9"/>${g(0, -3, 0.64, `<g fill="#6b5d8f">${critter('bw-').replace(/fill="#[0-9a-f]+"/g, 'fill="#6b5d8f"').replace(/stroke="#[0-9a-f]+"/g, 'stroke="#6b5d8f"')}</g>`)}<path d="M-40,2 V-54 Q-40,-92 -8,-92 Q-24,-66 -31,2Z M40,2 V-54 Q40,-92 8,-92 Q24,-66 31,2Z" fill="#c25b86"/>`,
    `<path d="M-14,0 L-9,-74 H9 L14,0Z" fill="#fff6ea"/><path d="M-12.800,-18 H12.800 L11.600,-36 H-11.600Z M-10.500,-54 H10.500 L9,-74 H-9Z" fill="#ef5b4c"/><rect x="-13" y="-80" width="26" height="6" rx="2" fill="#40506b"/><rect x="-8" y="-95" width="16" height="15" fill="#ffe27a"/><path d="M-12,-95 L0,-108 12,-95Z" fill="#40506b"/><path d="M8,-92 L60,-104 V-76 L8,-84Z" fill="#fff3b0" opacity=".45"/><path d="M-52,-2 h32 v5 h-32Z M20,-2 h32 v5 h-32Z" fill="#a56c37"/>`,
    `<path d="M-46,-16 H46 Q38,8 22,8 H-24 Q-40,6 -46,-16Z" fill="#b8493f"/><path d="M-46,-16 H46 L44,-9 H-44Z" fill="#fff" opacity=".45"/><rect x="-3" y="-92" width="5" height="78" fill="#8a5a2f"/><path d="M4,-90 Q44,-62 38,-24 H4Z" fill="#fff8e6"/><path d="M4,-58 Q30,-52 40,-44 Q40,-30 38,-24 H4Z" fill="#f9bf26"/><path d="M-6,-84 Q-34,-54 -34,-24 H-6Z" fill="#fde6c0"/>`,
    `<path d="M-50,0 Q0,-14 50,0 L42,6 H-42Z" fill="#7a3f6c"/><rect x="-42" y="-78" width="5" height="78" fill="#5b2f58"/><rect x="37" y="-78" width="5" height="78" fill="#5b2f58"/><path d="M-40,-76 Q0,-50 40,-76" fill="none" stroke="#5b2f58" stroke-width="2.500"/>${[[-24, -62, '#ffd23f'], [0, -57, '#ff8fc4'], [24, -62, '#7fd6ff']].map(([x, y, c]) => `<circle cx="${x}" cy="${y + 6}" r="15" fill="${c}" opacity=".25"/><rect x="${x - 7}" y="${y - 3}" width="14" height="18" rx="6" fill="${c}"/>`).join('')}${g(-13, -4, 0.45, critter('cr-', 'happy'))}${g(13, -4, 0.45, critter('br-', 'happy'))}`,
    `<path d="M-56,4 H56" stroke="#3d3568" stroke-width="5" stroke-dasharray="6 5"/>${g(34, -12, 1.900, engine)}${[0, 1].map(i => g(-4 - i * 36, -10, 0.85, cart(WAG[i]))).join('')}${g(-4, -17, 0.5, critter('cy-'))}${g(-40, -17, 0.5, critter('bb-'))}<circle cx="50" cy="-46" r="8" fill="#fff" opacity=".85"/><circle cx="40" cy="-60" r="11" fill="#fff" opacity=".6"/><circle cx="25" cy="-76" r="14" fill="#fff" opacity=".4"/>`,
    `<path d="M-34,0 V-60 Q-34,-94 0,-94 Q34,-94 34,-60 V0 H22 V-58 Q22,-80 0,-80 Q-22,-80 -22,-58 V0Z" fill="#8f83d6"/><path d="M-22,0 V-58 Q-22,-80 0,-80 Q22,-80 22,-58 V0Z" fill="#6a3fb0"/><path d="M-11,-72 q5,36 0,70 M11,-72 q-5,36 0,70" stroke="#4c2a88" stroke-width="5" fill="none"/><path d="${MARK.y}" transform="translate(0 -44) scale(2.200)" fill="#ffdf6b"/><circle cx="-44" cy="-76" r="3" fill="#ffdf6b"/><circle cx="46" cy="-60" r="4" fill="#ffdf6b"/>`,
  ];

  // An empty basket, for an island where nobody lives
  const basket = `<ellipse cy="2" rx="42" ry="8" fill="#173247" opacity=".2"/><ellipse cy="-20" rx="38" ry="14" fill="#8a5a2f"/><ellipse cy="-17" rx="31" ry="10" fill="#ffc4d6"/><ellipse cy="-15" rx="20" ry="5.500" fill="#f39fba"/><path d="M-38,-20 C-37,-2 -28,2 0,2 C28,2 37,-2 38,-20 C30,-8 -30,-8 -38,-20Z" fill="#c98d4e"/><path d="M-32,-9 Q0,3 32,-9 M-22,-9 l4,9 M-8,-7 l2,9 M8,-7 l-2,9 M22,-9 l-4,9" stroke="#8a5a2f" stroke-width="2.500" fill="none" stroke-linecap="round"/>`;
  // An island in two parts, so that a bridge can start at the edge of the grass and pass in front of the cliff
  const shore = (T, rx, ry) => `<ellipse cy="${ry * 0.95 + 12}" rx="${rx * 1.16}" ry="${ry * 1.05}" fill="#fff" opacity=".3"/><path d="M${-rx},0 Q${-rx * 0.92},${ry + 20} ${-rx * 0.4},${ry + 22} Q0,${ry + 30} ${rx * 0.45},${ry + 21} Q${rx * 0.95},${ry + 16} ${rx},0Z" fill="${T.soil}"/><path d="M${rx * 0.1},${ry + 26} Q${rx * 0.95},${ry + 20} ${rx},0 L${rx * 0.6},${ry * 0.6}Z" fill="#000" opacity=".12"/>`;
  const grass = (T, rx, ry, big) => `<ellipse rx="${rx}" ry="${ry}" fill="${T.grass[1]}"/><ellipse cy="-3" rx="${rx * 0.97}" ry="${ry * 0.9}" fill="${T.grass[0]}"/>${big ? `<g fill="${T.grass[1]}"><path d="M${-rx * 0.7},2 q-3,-10 -6,-11 q6,1 8,8 q1,-9 5,-11 q-1,8 -2,14Z M${rx * 0.62},7 q-3,-10 -6,-11 q6,1 8,8 q1,-9 5,-11 q-1,8 -2,14Z"/></g>` : ''}`;
  const island = (T, rx, ry, big) => shore(T, rx, ry) + grass(T, rx, ry, big);

  const cloud = (x, y, s, o) => g(x, y, s, `<path d="M-60,12 Q-66,-8 -44,-10 Q-38,-34 -12,-28 Q6,-46 28,-26 Q50,-28 50,-8 Q70,-4 60,12Z" fill="#fff"/>`, `opacity="${o}"`);
  function backdrop(w, W, H, hz, bare) {
    const T = THEMES[w], id = 'bg' + w;
    const hill = (y, a, n, ph, c) => { let d = `M0,${hz}`; const st = W / 24; for (let i = 0; i <= 24; i++) d += ` L${(i * st).toFixed(0)},${(hz - y - a * Math.sin(i / 24 * n * 6.283 + ph) - a * 0.45 * Math.sin(i / 24 * n * 14 + ph * 2)).toFixed(1)}`; return `<path d="${d} L${W},${hz} Z" fill="${c}" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>`; };
    let s = `<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${T.sky[0]}"/><stop offset="1" stop-color="${T.sky[1]}"/></linearGradient><linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${T.sea[0]}"/><stop offset="1" stop-color="${T.sea[1]}"/></linearGradient></defs>`;
    s += `<rect width="${W}" height="${hz + 2}" fill="url(#${id}s)"/>`;
    const sx = W * (0.14 + w * 0.1), sy = hz * (0.3 + Math.abs(w - 2) * 0.05);
    if (T.night) { for (let i = 0; i < 46; i++) s += `<circle cx="${(i * i * 71.3 + i * 37) % W}" cy="${(i * i * 23.9 + i * 11) % (hz * 0.8)}" r="${1 + (i % 3) * 0.7}" fill="#fff" opacity="${0.4 + (i % 4) * 0.15}"/>`; }
    s += `<circle cx="${sx}" cy="${sy}" r="58" fill="${T.sun}" opacity=".22"/><circle cx="${sx}" cy="${sy}" r="34" fill="${T.sun}"/>`;
    if (T.night) s += `<circle cx="${sx - 13}" cy="${sy - 8}" r="29" fill="${T.sky[0]}" opacity=".85"/>`;
    const co = T.night ? 0.12 : 0.75;
    s += `<g class="drift">${cloud(W * 0.3, hz * 0.32, 0.9, co)}${cloud(W * 0.66, hz * 0.22, 0.62, co * 0.8)}${cloud(W * 0.9, hz * 0.55, 1, co)}</g>`;
    s += hill(26, 20, 1.6, w, T.far) + hill(8, 13, 2.3, w * 1.7 + 1, T.near);
    if (!bare) s += g(W * 0.84, hz + 4, 0.72, LANDMARK[w], 'opacity=".96"');
    s += `<rect y="${hz}" width="${W}" height="${H - hz}" fill="url(#${id}w)"/>`;
    for (let i = 0; i < 26; i++) { const y = hz + 8 + (i / 26) ** 1.5 * (H - hz), x = (i * 233.7) % W, l = 18 + i * 2.6; s += `<path d="M${x.toFixed(0)},${y.toFixed(0)} q${l / 4},-4 ${l / 2},0 t${l / 2},0" stroke="#fff" stroke-width="${(1.4 + i * 0.07).toFixed(1)}" stroke-linecap="round" fill="none" opacity=".3"/>`; }
    return s;
  }

  const house = `<ellipse cy="1" rx="34" ry="7" fill="#173247" opacity=".18"/><path d="M-25,0 V-36 H25 V0Z" fill="#fff3d9"/><path d="M8,0 V-36 H25 V0Z" fill="#e8cfa0"/><path d="M-34,-32 L0,-64 34,-32Z" fill="#ef5b4c"/><path d="M0,-64 L34,-32 H12Z" fill="#c33a3c"/><rect x="13" y="-62" width="8" height="18" fill="#b98a55"/><path d="M-10,0 V-17 a10,10 0 0 1 20,0 V0Z" fill="#a56c37"/><path d="M0,9 C-14,-2 -9,-13 0,-6 C9,-13 14,-2 0,9Z" transform="translate(0 -43) scale(.75)" fill="#fff"/>`;
  const owl = `<path d="M-24,-20 L-20,-44 -8,-36 H8 L20,-44 24,-20 Q28,14 0,18 Q-28,14 -24,-20Z" fill="#8a6245"/><path d="M-14,-6 Q0,-14 14,-6 Q16,14 0,16 Q-16,14 -14,-6Z" fill="#ecd3a8"/><path d="M-24,-18 Q-34,2 -18,13 Q-14,-4 -24,-18Z M24,-18 Q34,2 18,13 Q14,-4 24,-18Z" fill="#6d4a33"/><g class="blink"><circle cx="-10" cy="-20" r="10.500" fill="#fff"/><circle cx="10" cy="-20" r="10.500" fill="#fff"/><circle cx="-8.500" cy="-19" r="5" fill="#33253f"/><circle cx="8.500" cy="-19" r="5" fill="#33253f"/></g><path d="M-4,-13 H4 L0,-5Z" fill="#f5a623"/><path d="M-9,17 v4 M-4,18 v4 M4,18 v4 M9,17 v4" stroke="#f5a623" stroke-width="3" stroke-linecap="round"/>`;
  const hand = `<path d="M-6,0 Q-8,-5 -3,-7 Q1,-8 3,-3 L10,16 Q24,14 34,24 Q42,34 38,50 L18,58 Q4,52 -8,34 Q-10,28 -4,27 L2,30Z" fill="#fff8ee" stroke="#5a4636" stroke-width="3" stroke-linejoin="round"/>`;
  const heart = 'M0,9 C-14,-2 -9,-13 0,-6 C9,-13 14,-2 0,9Z';

  const api = { C, MARK, g, critter, emblem, sign, FOOT, gateArt, slotArt, seatArt, cart, loco, WAG, THEMES, LANDMARK, island, shore, grass, pad, backdrop, cloud, owl, hand, heart, house, basket, hatArt };
  if (typeof module !== 'undefined') module.exports = api; else root.ART = api;
})(this);
