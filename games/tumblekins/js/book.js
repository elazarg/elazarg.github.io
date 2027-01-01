// The notebook for grown-ups. The diagram, the table and the counts are worked out from the puzzle on the board.
(function (root) {
  'use strict';
  const $ = id => document.getElementById(id), W = Shelf.WORLDS, INK = '#1f2b5e';
  const ANIMAL = { p: 'pink bunny', y: 'yellow chick', b: 'blue koala', g: 'green frog' }, HAT = { c: 'crown', t: 'party hat' };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const word = l => Toy.isBubble(l) ? 'bubble with ' + (Toy.inside(l).map(word).join(' and ') || 'nobody') : ANIMAL[l[0]] + (l[1] ? ' in a ' + HAT[l[1]] : '');

  /* ---------- the machine as a string diagram ---------- */
  function diagram(L, placed) {
    Toy.prepare(L); const U = 62, P = 34, w = L.w * U, h = L.h * U, x = c => P + (c + 0.5) * U, y = r => P + r * U, out = [], top = [];
    const at = new Map(), all = []; for (const p of L.nails.concat(placed)) for (const z of Toy.copies(L, p)) { all.push(z); for (const q of Toy.cellsOf(z)) at.set(q.join(), z); }
    const line = (d, o) => out.push(`<path d="${d}" fill="none" stroke="${(o && o.c) || INK}" stroke-width="${(o && o.w) || 2.4}" stroke-linecap="round"${o && o.dash ? ' stroke-dasharray="5 6"' : ''}/>`);
    const bend = (x0, y0, x1, y1) => `M${x0} ${y0}C${x0} ${(y0 + y1) / 2} ${x1} ${(y0 + y1) / 2} ${x1} ${y1}`;
    const dot = (a, b, full) => top.push(`<circle cx="${a}" cy="${b}" r="5" fill="${full ? INK : '#eef2ff'}" stroke="${INK}" stroke-width="2.2"/>`);
    const box = (a, b, t, col) => { const ww = Math.max(28, t.length * 8.2 + 14); top.push(`<rect x="${a - ww / 2}" y="${b - 13}" width="${ww}" height="26" rx="6" fill="${col || '#fff'}" stroke="${INK}" stroke-width="2"/><text x="${a}" y="${b + 5}" text-anchor="middle" font-size="14" fill="${INK}">${esc(t)}</text>`); };
    const pale = { p: '#ffd3e2', y: '#fff0b0', b: '#d3e4ff', g: '#d2f3c6' };
    for (let r = 0; r < L.h; r++) for (let c = 0; c < L.w; c++) if (!at.has(c + ',' + r) && !L.cols.every(() => false) && !wallCol(L, c)) line(`M${x(c)} ${y(r)}V${y(r + 1)}`);
    for (const p of all) {
      const a = x(p.c), b = x(p.c + 1), t = y(p.r), m = t + U / 2, e = t + U, s = p.d ? b : a, o = p.d ? a : b;
      if (L.hide && Toy.within(p.c, p.r, L.hide, 1) && !root.Book.peek) continue;
      switch (p.type) {
        case 'ramp': line(`M${s} ${t}V${e}`); line(bend(o, t, s, m + 8)); dot(s, m + 8, true); line(`M${o} ${m + 12}V${e}`); dot(o, m + 12, false); break;
        case 'cross': line(bend(a, t, b, e)); line(bend(b, t, a, e)); break;
        case 'twin': { const k = (a + b) / 2; line(bend(a, t, k, m - 7)); line(bend(b, t, k, m - 7)); line(`M${k} ${m - 7}V${m + 7}`); line(bend(k, m + 7, a, e)); line(bend(k, m + 7, b, e)); dot(k, m - 7, true); dot(k, m + 7, true); break; }
        case 'door': case 'flip': { const k = (a + b) / 2; line(bend(a, t, k, m)); line(bend(b, t, k, m)); line(bend(k, m, a, e)); line(bend(k, m, b, e)); if (p.type === 'flip') { line(`M${k + 15} ${m + 6}c26 12 26 -24 0 -12`); box(k, m, 'flip'); } else { const q = p.a[0] === '^' ? HAT[p.a[1]] : ANIMAL[p.a].split(' ')[0]; box(k, m, q + '?', p.a[0] === '^' ? '#eadcff' : pale[p.a]); top.push(`<text x="${s + (p.d ? 9 : -9)}" y="${e - 7}" font-size="12" text-anchor="${p.d ? 'start' : 'end'}" fill="${INK}">yes</text>`); } break; }
        case 'hoop': line(`M${a} ${t}V${m - 14}`); dot(a, m - 14, true); line(`M${a} ${m + 10}V${e}`); box(a, m + 8, ANIMAL[p.a].split(' ')[1], pale[p.a]); break;
        case 'hole': line(`M${a} ${t}V${m}`); dot(a, m + 15, false); line(`M${a} ${m + 20}V${e}`); break;
        case 'exit': line(`M${a} ${t}V${e}`); dot(a, m, true); break;
        default: line(`M${a} ${t}V${e}`); box(a, m, { hat: HAT[p.a] || 'hat off', wheel: 'turn', wand: 'η wrap', cactus: 'pop', bell: 'note ' + p.a }[p.type]);
      }
    }
    for (const p of all.filter(q => q.type === 'hole')) { const q = all.find(z => z.type === 'exit' && z.a === p.a); if (q) { const a = x(p.c), b = y(p.r) + U / 2, c = x(q.c), d = y(q.r) + U / 2, far = (p.c <= q.c ? Math.min(a, c) : Math.max(a, c)) + (p.c <= q.c ? -1 : 1) * U * 0.44; line(`M${a} ${b}C${far} ${b + 26} ${far} ${d - 26} ${c} ${d}`, { dash: true, c: '#7a4fe0' }); } }
    for (const t of L.tie || []) for (const [c, r] of [[t.a[0], t.a[1]], t.to]) top.push(`<rect x="${x(c) - U / 2 + 3}" y="${y(r) + 2}" width="${t.a[2] * U - 6}" height="${t.a[3] * U - 4}" rx="10" fill="none" stroke="#d6249f" stroke-width="2" stroke-dasharray="7 5"/>`);
    if (L.hide && !root.Book.peek) { const [c, r, ww, hh] = L.hide; top.push(`<rect x="${x(c) - U / 2 + 4}" y="${y(r) + 4}" width="${ww * U - 8}" height="${hh * U - 8}" rx="10" fill="#dfe5fb" stroke="${INK}" stroke-width="2"/><text x="${x(c) + (ww - 1) * U / 2}" y="${y(r) + hh * U / 2 + 10}" font-size="30" text-anchor="middle" fill="${INK}">?</text>`); }
    const mark = (ls, a, b) => ls.forEach((l, i) => top.push(face(l, a + (i - (ls.length - 1) / 2) * 15, b)));
    const face = (l, a, b) => Toy.isBubble(l) ? `<circle cx="${a}" cy="${b}" r="9" fill="#fff" stroke="#6fb7e8" stroke-width="2"/><text x="${a}" y="${b + 4}" text-anchor="middle" font-size="11" fill="${INK}">${Toy.inside(l).length}</text>` : `<circle cx="${a}" cy="${b}" r="7.5" fill="${Look.KIND[l[0]]}" stroke="#fff" stroke-width="1.5"/>${l[1] ? `<path d="M${a - 5} ${b - 6}l2 -7 3 4 3 -4 2 7Z" fill="${l[1] === 'c' ? '#f0a800' : '#8b5cf6'}"/>` : ''}`;
    const res = Toy.run(L, placed);
    L.cols.forEach((q, c) => { mark(q.in.slice(0, 4), x(c), P - 14); mark(q.upIn.slice(0, 4), x(c), P + h + 14); mark(res.landings.filter(z => z.c === c && !z.up).map(z => z.look).slice(0, 5), x(c), P + h + 14); mark(res.landings.filter(z => z.c === c && z.up).map(z => z.look).slice(0, 5), x(c), P - 14); });
    const WW = w + P * 2, HH = h + P * 2;
    return `<svg viewBox="0 0 ${WW} ${HH}" width="${Math.min(WW, 520)}" role="img" aria-label="String diagram of the machine" font-family="Literata, Georgia, serif">${out.join('')}${top.join('')}</svg>`;
  }
  const wallCol = (L, c) => Toy.range(L.h).every(r => L.shut.has(c + ',' + r));
  function table(L, placed) {
    const res = Toy.run(L, placed), from = new Map(); res.balls.filter(b => b.mum < 0).forEach(b => from.set(b.id, []));
    const mum = b => { while (b.mum >= 0) b = res.balls[b.mum]; return b.id; };
    for (const b of res.balls) from.get(mum(b)).push(b.end && b.end.dizzy ? 'goes round for ever' : b.end && !b.end.gone ? `${word(b.end.look)}, column ${b.end.c + 1}` : '');
    return `<div class="wide"><table><tr><th>goes in</th><th>comes out</th></tr>${[...from].map(([i, o]) => { const b = res.balls[i], n = {}; o.filter(Boolean).forEach(q => { n[q] = (n[q] || 0) + 1; }); return `<tr><td>${esc(word(b.look0))}, column ${b.from + 1}${b.up ? ' (rising)' : ''}</td><td>${Object.entries(n).map(([q, k]) => (k > 1 ? k + ' × ' : '') + esc(q)).join('<br>') || 'nobody'}</td></tr>`; }).join('')}</table></div>`;
  }

  // What a machine does to these critters, written down so that two machines can be compared.
  function effect(L, placed) {
    const res = Toy.run(L, placed), out = {}; const mum = b => { while (b.mum >= 0) b = res.balls[b.mum]; return b.id; };
    for (const b of res.balls) (out[mum(b)] = out[mum(b)] || []).push(b.end && !b.end.gone ? b.end.dizzy ? 'round' : b.end.c + b.end.look : '');
    return JSON.stringify([Object.values(out).map(l => l.filter(Boolean).sort()), res.bells.map(b => b.note).join('')]);
  }

  /* ---------- pages ---------- */
  const ways = new Map();
  function puzzle(c) {
    const L = c.L, lev = c.mode === 'play', w = lev ? W[c.w] : null, done = lev && Toy.judge(L, c.placed).win;
    let count = ''; if (lev) {
      if (!ways.has(L.key)) { const s = Toy.solve(L, { max: 400, budget: 60000 }), list = s.all.filter(a => a.length === s.min); ways.set(L.key, { min: s.min, n: list.length, part: s.all.length >= 400 || s.over, arrows: new Set(list.map(a => effect(L, a))).size }); }
      const { min, n, part, arrows } = ways.get(L.key), toys = min === 1 ? 'one toy' : min + ' toys';
      if (min > 0) count = `<p>The solver finds ${part ? 'at least ' : ''}${n === 1 ? 'one machine that does' : n + ' machines that do'} the job with ${toys}.${n > 1 ? arrows === 1 ? ' As far as these critters can tell, they are all the same arrow.' : ` Going by where each critter lands, they make ${arrows} different arrows${L.pals ? ', and these differ only in which baskets are used' : ''}.` : ''}</p>`;
    }
    root.Book.peek = done;
    return `<h3>${lev ? esc(L.title) : c.mode === 'rush' ? 'One long fall' : 'The machine on the board'}</h3><p class="where">${c.mode === 'rush' ? 'Starfall. A chain of arrows, built while it runs' : lev ? `${esc(w.name)}, puzzle ${c.n + 1}. ${esc(w.math)}` : c.mode === 'dice' ? 'A random word in the toys was drawn, and its effect became the wish. Any machine with the same effect is an answer.' : 'With no wish to fulfil, the Toy Box holds all the arrows you can build from the toys.'}</p>`
      + (lev ? `<p>${esc(L.text)}</p>${count}` : c.mode === 'rush' ? FALL : '')
      + `<div class="pair"><div class="fig">${diagram(L, c.placed)}<p>Your machine as it stands, as a string diagram. Time runs down the page. A filled dot joins, copies or forgets, and an open dot is an empty column beginning.${/stroke-dasharray="5 6"/.test(diagram(L, c.placed)) ? ' A dashed line is a jump through the swirls.' : ''}</p></div><div><h4>What it does</h4>${table(L, c.placed)}${lev ? `<h4>${esc(w.math)}</h4><p>${esc(w.about)}</p>` : ''}</div></div>`;
  }
  const FALL = `<p>The tower is one long composite. Write P for the set of places, a column together with a look. A crew is a bag of places, and a section of the tower is an arrow m : P → Bag(P) that says what becomes of whoever starts in each place. The pictures at the gate name the next crew y, and you are asked for an m with <b>m ∘ x = y</b>, where x : 1 → Bag(P) is the crew that came in. (This is composition in the Kleisli category of the bag monad.) An endless fall x₀ → x₁ → x₂ → … is a <b>functor from the ordinal ω</b> to the category whose objects are crews and whose arrows x → y are the m with m ∘ x = y. Since ω is free on the graph • → • → • → …, such a functor is just a chain of arrows whose ends match, and each section can be chosen without looking at the others.</p>
    <p>Some critters go home in a pot, and others arrive on a cloud. Going home is easy to write down: that place goes to the empty bag. A newcomer adds a constant to the crew, which no arrow P → Bag(P) can do, since it sends the empty crew to the empty crew. So give P one extra place ★, and let every crew have exactly one token there. A newcomer j is then the arrow with ★ ↦ ★ + j that leaves everything else alone, and the fall is still a chain of arrows.</p>
    <p>The tray is a list of <b>generators</b>. A machine is a word in them, and reading off what the word does is a functor from the free category. Solving a section means finding a word with the effect you want. With slides alone critters can meet but never pass, so every machine is an order-preserving map of the five columns. A slide is an idempotent that moves one column onto its neighbour. There are eight of these, and 126 order-preserving maps. The eight generate all the others except the identity, which is the empty board. The 126 are the endomorphisms of a five-element object in the <b>simplex category</b>. Add the bridge, and you get all 3125 functions. That is why the second zone can ask for things the first cannot.</p>
    <p>Critters never get in each other's way. What a section does to a crew is the sum of what it does to each member, because a map P → Bag(P) extends in exactly one way to a homomorphism Bag(P) → Bag(P). Rocks make arrows partial: the composite is defined only where nobody is hit. Two critters of the same look that have met can never be told apart again.</p>
    <p>You build while they fall, so part of each section is already in the past. If f is that part, you are looking for a g with g ∘ f = m, an <b>extension of m along f</b>. A toy can be changed until somebody enters its cells, because nothing that has happened depended on it. The boards as fixed up to each moment, with the maps that forget the latest moments, form a <b>presheaf on time</b>. Natural maps between such presheaves depend only on the past, and they are the arrows of the topos of trees.</p>
    <p>When somebody misses, a bubble carries them to the place that is still empty. The next section therefore always begins with the crew in the picture. Only the ends have to match, which is all that composition asks for, and so the tower can be built far ahead of you. The speed is a machine with memory, S × X → S: it keeps a guess at your pace and corrects it after every section.</p>`;
  const DICT = [
    ['A row of the board', 'An object: a finite set of places, each a column together with a look'],
    ['The board between two rows', 'An arrow: it says what becomes of whoever starts in each place'],
    ['An empty cell', 'The identity arrow'],
    ['One toy above another', 'Composition'],
    ['Two toys side by side', 'The tensor product ⊕, which is disjoint union'],
    ['Slide', 'The fold X + X → X beside an empty column 0 → X'],
    ['Bridge', 'The symmetry A ⊕ B → B ⊕ A'],
    ['Mushroom', 'Fold, then copy. The two white figures are the same because copying is the diagonal'],
    ['Pond', 'The terminal object: one way in, whoever you are'],
    ['Hoop', 'A constant arrow X → 1 → X, through an element'],
    ['Wheel', 'An isomorphism of order three'],
    ['Gate', 'A characteristic map X → 1 + 1, used to split X into a sum'],
    ['Hat stand', 'id × h on the product Animal × Hat'],
    ['Bubble, wand, cactus', 'The bag functor, its unit, and the counit of the Kleisli adjunction'],
    ['Bell', 'An arrow of the writer monad for the free monoid on six notes'],
    ['Seesaw', 'An arrow with a state, S × X → S × Y'],
    ['Swirls', 'A trace, when the exit is above the entrance. Otherwise just a long wire'],
    ['Ribbons and baskets', 'A pair of parallel arrows and their coequaliser'],
    ['Turning the toy over', 'Reversal, a contravariant functor on machines'],
    ['Balloon riders', 'The same machine read in the opposite category'],
    ['Glowing boxes', 'Functors out of the free category on the plan you draw'],
    ['Curtain', 'An arrow known only through composition with others'],
    ['The dotted trails', 'The string diagram itself'],
    ['Starfall', 'A functor from the ordinal ω: a chain of arrows whose ends match at the gates'],
    ['Dots ahead of a critter', 'The composite of the machine as it stands, worked out before it happens'],
    ['Rock', 'A place where the arrow is not defined'],
    ['Surprise!', 'A random word in a free category. The wish is its image, and the puzzle is to find a word with the same image'],
  ];
  function toyPage() {
    return `<h3>Reading the toy</h3><p class="where">What everything stands for</p><div class="wide"><table class="dict">${DICT.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</table></div>
      <h4>One board, five categories</h4>
      <p>Which category you are in depends on which toys are in play. Each of these contains the first.</p>
      <p><b>Finite sets and functions.</b> Slides, bridges, hoops, wheels, hats, gates and wands send one critter to one place.</p>
      <p><b>Bags.</b> Mushrooms and the cactus send one critter to several, so arrows are X → Bag(Y). This is the Kleisli category of the bag monad. On finite sets it is the category of matrices over ℕ, or of spans up to isomorphism.</p>
      <p><b>Partial functions.</b> With swirls a critter may never arrive. Disjoint union still gives a traced monoidal category.</p>
      <p><b>Machines with memory.</b> With seesaws an arrow is a state set S, a starting state and a map S × X → S × Y, and two arrows count as equal when they behave alike on every queue of critters.</p>
      <p><b>Machines that sing.</b> With bells an arrow is X → Song × Y, an arrow of the Kleisli category of the writer monad.</p>
      <h4>What the pictures leave out</h4>
      <p>Critters take time to fall, and where two arrive together one waits. Without seesaws and bells this never affects where anyone lands, so the categories above ignore it. With them the order matters, and the game resolves ties by who set out first.</p>
      <h4>Credits</h4>
      <p>Music by <a class="link" href="https://incompetech.com" target="_blank" rel="noopener">Kevin MacLeod (incompetech.com)</a>, licensed under <a class="link" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">Creative Commons: By Attribution 4.0</a>: Rainbows, Daily Beetle, Life of Riley, Teddy Bear Waltz, Whimsy Groove, Glitter Blast and Cherry Blossom. Each piece is shortened and fades out.</p>
      <p>Instruments and sound effects are recordings from VSCO 2 Community Edition by Versilian Studios (CC0). The 3D drawing uses three.js (MIT licence).</p>`;
  }
  function ideasPage() {
    const all = []; W.forEach((w, i) => w.levels.forEach((l, j) => (l.ideas || []).forEach(t => all.push([t, i, j])))); all.sort((a, b) => a[0].replace(/^\W+/, '').localeCompare(b[0].replace(/^\W+/, '')));
    return `<h3>Ideas and where to find them</h3><p class="where">${all.length} ideas. Choose one to open its puzzle, then hold the book button there to read about it.</p><ul class="ideas">${all.map(([t, i, j]) => `<li><button data-go="${i},${j}">${esc(t)}<small>${esc(W[i].name)}, ${j + 1}</small></button></li>`).join('')}</ul>`;
  }
  let ctx = null, tab = 0;
  function show() {
    const tabs = [[ctx.mode === 'play' ? 'This puzzle' : 'This machine', () => puzzle(ctx)], ['Reading the toy', toyPage], ['Ideas', ideasPage]].slice(ctx.L ? 0 : 1);
    tab = Math.min(tab, tabs.length - 1);
    $('nb-tabs').innerHTML = tabs.map(([t], i) => `<button aria-selected="${i === tab}" data-t="${i}">${t}</button>`).join('');
    $('nb-page').innerHTML = tabs[tab][1](); $('nb-page').scrollTop = 0;
  }
  $('nb-tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { tab = +b.dataset.t; show(); } });
  $('nb-page').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) { const [i, j] = b.dataset.go.split(',').map(Number); $('notebook').close(); ctx.visit(i, j); } });
  $('nb-close').onclick = () => $('notebook').close();
  root.Book = { peek: false, open(c) { ctx = c; tab = 0; show(); $('notebook').showModal(); $('nb-page').focus(); } };
})(window);
