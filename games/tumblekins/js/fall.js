// Starfall: one long fall through an endless tower. No graphics here, so the tests can play it in Node.
//
// The tower is a chain of sections. A section is a board of h rows, then a gate: in some columns there is a ring with a
// picture, and whoever is in the picture must fall through that ring. Behind the gate the next board begins, so everything
// that leaves one section enters the next. Depth is measured in rows and time in beats, and the first critter is always at
// depth t. Only the speed, in rows per second, changes.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined', T = node ? require('./engine.js') : root.Toy, Maker = node ? require('./maker.js') : root.Maker;
  const W = 5, GATE = 1.5, GAP = 0.8, SKY = 4.2;   // columns; rows taken by a gate; beats between two in one place; rows of open sky before a zone
  const wide = t => T.TYPES[t].w, at = (c, r) => c + ',' + r, clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  /* ---------- what a board does, row by row ---------- */
  // A crowd is a list of {c, r, look}: who is about to enter row r of column c. Critters never affect one another here, so
  // the crowd can be taken one row at a time.
  const nameOf = crowd => crowd.map(b => b.c + ':' + b.r + b.look).sort().join(' ');
  function through(S, r, toys, crowd) {          // the crowd after row r, or null if somebody hits a rock
    const out = [];
    for (const b of crowd) {
      if (b.r !== r) { out.push(b); continue; }
      if (S.shut.has(at(b.c, r))) return null;
      const p = toys.get(b.c) || S.nail.get(at(b.c, r));
      if (!p) { out.push({ c: b.c, r: r + 1, look: b.look }); continue; }
      if (p.type === 'hole') { const x = S.exit; out.push({ c: x.c, r: x.r + 1, look: b.look }); continue; }
      for (const [s, look] of T.act(p, b.c - p.c, b.look, false, new Map())) out.push({ c: p.c + s, r: r + 1, look });
    }
    return out;
  }
  const free = (S, c, r) => c >= 0 && c < W && r >= 0 && r < S.h && !S.shut.has(at(c, r)) && !S.nail.has(at(c, r)) && !(S.seen && S.seen.has(at(c, r)));
  const fits = (S, p) => T.cellsOf(p).every(([c, r]) => free(S, c, r));

  // For the search everybody is one number: look * 64 + row * 8 + column. What a toy does to a look is worked out once.
  const LOOKS = [], LOOK = new Map(), idOf = l => { let i = LOOK.get(l); if (i === undefined) { i = LOOKS.length; LOOK.set(l, i); LOOKS.push(l); } return i; }, DID = new Map();
  function did(p, name, side, look) { const k = name + side + '|' + look; let x = DID.get(k); if (!x) DID.set(k, x = T.act(p, side, LOOKS[look], false, new Map()).map(([s, l]) => [s, idOf(l)])); return x; }
  const pack = b => idOf(b.look) * 64 + b.r * 8 + b.c;

  // The fewest toys that take this crowd to the wish, and among those answers one that can be started latest.
  // Alone, each critter needs some number of toys to reach any wished-for place. The whole crowd needs at least the largest
  // of these numbers, which cuts off almost every false start. Written as a generator so the game can do a little per frame.
  function* solve(S, crowd, wish, tools, most, o) {
    o = o || {}; const goal = wish.map(pack).sort((a, b) => a - b), goalKey = goal.join(), goals = new Set(goal), kit = []; let total = 0, work = 0;
    for (const t of tools) { const z = T.parse(t); for (const d of T.TYPES[z.type].turn ? [0, 1] : [1]) kit.push({ p: T.piece(z.type, 0, 0, z.a, d), w: wide(z.type), name: z.type + z.a + d + '/', ramp: z.type === 'ramp', d }); }
    const nails = new Map(); for (const [k, p] of S.nail) nails.set(k, { p, c: p.c, name: p.type + p.a + p.d + '/' });
    const cell = [], open = []; for (let r = 0; r < S.h; r++) for (let c = 0; c < W; c++) { cell[r * 8 + c] = S.shut.has(at(c, r)) ? 'rock' : nails.get(at(c, r)) || null; open[r * 8 + c] = free(S, c, r); }
    const down = (b, x) => {                     // one critter through one cell: x is a toy, a rock or nothing
      const c = b & 7, r = (b >> 3) & 7, look = b >> 6; if (!x) return [b + 8]; if (x === 'rock') return null; if (x.p.type === 'hole') return [look * 64 + (S.exit.r + 1) * 8 + S.exit.c];
      return did(x.p, x.name, c - x.c, look).map(([s, l]) => l * 64 + (r + 1) * 8 + x.c + s);
    };
    const alone = new Map(), need = b => {
      let n = alone.get(b); if (n !== undefined) return n; const c = b & 7, r = (b >> 3) & 7; if (r >= S.h) { n = goals.has(b) ? 0 : 99; alone.set(b, n); return n; }
      const via = x => { const q = down(b, x); return q ? q.reduce((m, z) => Math.max(m, need(z)), 0) : 99; }; n = via(cell[r * 8 + c]);
      if (open[r * 8 + c]) for (const k of kit) for (let s = 0; s < k.w; s++) { const c0 = c - s; if (c0 < 0 || c0 + k.w > W || (k.w === 2 && !open[r * 8 + c0 + 1 - s])) continue; n = Math.min(n, 1 + via({ p: k.p, c: c0, name: k.name })); }
      alone.set(b, n); return n;
    };
    const first = crowd.map(pack).sort((a, b) => a - b); if (first.some(b => need(b) > most)) return null;
    let layer = new Map([[first.join(), { crowd: first, n: 0, late: S.h, back: null }]]);
    for (let r = 0; r < S.h; r++) {
      const next = new Map();
      for (const s of layer.values()) {
        const here = [], rest = []; for (const b of s.crowd) ((b >> 3) & 7) === r ? here.push(b) : rest.push(b); const has = [0, 0, 0, 0, 0, 0]; for (const b of here) has[b & 7] = 1; const row = [null, null, null, null, null], list = [];
        const put = () => {
          work++; const q = rest.slice(), n = s.n + list.length; let worst = 0;
          for (const b of here) { const z = down(b, row[b & 7] || cell[r * 8 + (b & 7)]); if (!z) return; for (const y of z) { q.push(y); const m = need(y); if (m > worst) worst = m; } } if (n + worst > most || q.length > goal.length) return;
          q.sort((a, b) => a - b); const k = q.join(), late = list.length ? Math.min(s.late, r) : s.late, old = next.get(k);
          if (!old || n < old.n || (n === old.n && late > old.late)) next.set(k, { crowd: q, n, late, back: list.length ? { toys: list.map(x => T.piece(x.p.type, x.c, r, x.p.a, x.p.d)), back: s.back } : s.back });
        };
        const go = c => {
          if (c >= W) return put(); go(c + 1); if (s.n + list.length >= most || !open[r * 8 + c]) return;
          for (const k of kit) {
            if (k.w === 2 ? !(has[c] || has[c + 1]) || c + 1 >= W || !open[r * 8 + c + 1] : !has[c]) continue; if (k.ramp && !has[k.d ? c : c + 1]) continue;   // a slide nobody would slide on
            const x = { p: k.p, c, name: k.name }; list.push(x); row[c] = x; if (k.w === 2) row[c + 1] = x; go(c + k.w); list.pop(); row[c] = null; if (k.w === 2) row[c + 1] = null;
          }
        };
        go(0); if (work > 220) { total += work; work = 0; yield; if (total > (o.budget || 60000)) return null; }
      }
      layer = next;
    }
    const e = layer.get(goalKey); if (!e) return null; const toys = []; for (let b = e.back; b; b = b.back) toys.push(...b.toys);
    return { n: e.n, late: e.late, toys: toys.sort((a, b) => a.r - b.r || a.c - b.c) };
  }
  const finish = g => { let x; do x = g.next(); while (!x.done); return x.value; };

  /* ---------- the zones ---------- */
  // tools: what is in the tray. crew: how many set out, and how many there are at the end. toys: how many toys a section needs, from first to last.
  // bits: what else may be on the boards.
  const ZONES = [
    { tools: ['\\'], crew: [1, 2], toys: [1, 2], bits: ['', '', 'rock', '', 'rock', 'rock'] },
    { tools: ['\\', 'x'], is: 'cross', crew: [2, 3], toys: [1, 3], bits: ['', '', 'rock', '', 'rock', 'rock'] },
    { tools: ['\\', 'x', '@g'], is: 'hoop', crew: [2, 3], toys: [1, 3], bits: ['', '', '', 'rock', 'nail', 'rock'] },
    { tools: ['\\', 't', 'x'], is: 'twin', crew: [1, 4], toys: [1, 3], bits: ['', '', 'rock', '', 'rock', 'nail'] },
    { tools: ['\\', 'x', 'o'], is: 'wheel', crew: [2, 3], toys: [1, 3], looks: 'pyb', bits: ['', '', 'nail', 'rock', 'nail', 'nail'] },
    { tools: ['\\', '?p>', 'x'], is: 'door', crew: [2, 4], toys: [1, 3], looks: 'pybg', pairs: true, bits: ['', '', '', 'rock', 'nail', 'rock'] },
    { tools: ['\\', 'x', '@b'], crew: [3, 4], toys: [2, 3], bits: ['worm', '', 'worm', 'rock', 'worm', 'worm'] },
    { tools: ['\\', '^c', '^t', 'x'], is: 'hat', crew: [2, 4], toys: [1, 3], hats: true, bits: ['', '', 'rock', 'nail', 'rock', 'worm'] },
    { tools: ['\\', '*', 'w', 'x'], is: 'cactus', crew: [1, 3], toys: [1, 3], bubble: true, bits: ['', '', 'rock', '', 'nail', 'rock'] },
  ];
  function zone(z, D) {                          // after the last one, mixtures for ever
    if (z < ZONES.length) return ZONES[z];
    const more = D.mix(['@' + D.pick('pybg'.split('')), 't', 'o', '?' + D.pick('pyb'.split('')) + '>', '^c', 'w', '*']), pick = more.slice(0, 2 + (z % 2)), tools = ['\\', 'x'].concat(pick), has = s => pick.some(q => q[0] === s);
    return { tools, mix: true, crew: [has('t') || has('*') ? 2 : 3, 5], toys: [2, Math.min(5, 3 + Math.floor((z - ZONES.length) / 2))], looks: has('o') ? 'pyb' : 'pybg', pairs: has('?'), hats: has('^') && D.r() < 0.5, bubble: has('*'), bits: D.mix(['', 'rock', 'rock', 'nail', 'worm', 'nail', 'rock']) };
  }
  const LONG = z => z === 0 ? 6 : 7;              // sections in a zone

  /* ---------- making a section ---------- */
  // Put random toys on a random board, see where that takes the crew, and ask for it. Then look for the shortest answer.
  const shapeOf = (S, toys) => { const c0 = Math.min(...S.start.map(s => s.c)); return S.h + '|' + S.start.map(s => s.c - c0).join('') + '|' + toys.map(p => T.code(p) + (p.c - c0) + p.r).join(' ') + '|' + S.shut.size + S.nails.map(T.code).join(''); };
  function* section(D, Z, z, k, crew, old) {
    const n = LONG(z), f = k / (n - 1), size = Math.round(Z.crew[0] + (Z.crew[1] - Z.crew[0]) * f), looks = (Z.looks || 'pybg').split(''), most = Z.crew[1] + 1;
    const want = Math.round(Z.toys[0] + (Z.toys[1] - Z.toys[0]) * Math.min(1, f * 1.15)), bit0 = k === n - 1 && z ? Z.bits[5] : Z.bits[k % Z.bits.length];
    let best = null;
    for (let tries = 0; tries < 400; tries++) {
      if (tries % 4 === 3) yield; if (best && tries > 60) break; const bit = tries < 110 ? bit0 : '', lax = tries > 160;   // rather something plain than nothing
      const aim = Math.max(1, tries < 120 ? want : D.int(1, lax ? 2 : want + 1)), S = { zone: z, k, h: Math.max(4, Math.min(6, aim + 2 + (bit === 'rock' ? 1 : 0) + (bit === 'worm' ? 1 : 0))), shut: new Set(), nail: new Map(), nails: [], exit: null, bit };
      // who sets out: everybody who came through the last gate, and perhaps a friend who was waiting there
      const start = crew.map(b => ({ c: b.c, look: b.look })), lanes = () => D.mix(T.range(W).filter(c => !start.some(s => s.c === c)));
      const fresh = () => { const has = start.map(s => s.look[0]), l = D.pick(looks.filter(q => !has.includes(q)).concat(has.length > 3 ? looks : [])) || D.pick(looks); return l + (Z.hats && D.r() < 0.5 ? D.pick(['c', 't']) : ''); };
      while (start.length < (crew.length ? Math.min(size, crew.length + 1) : size) && lanes().length) {
        const c = Z.pairs && start.length && !crew.length && D.r() < 0.7 ? start[0].c : lanes()[0];
        let look = fresh(); if (Z.bubble && (!crew.length || D.r() < 0.4)) { const o = D.pick(looks.filter(q => q !== look[0])); look = T.bubble([look, o]); } start.push({ c, look, join: crew.length > 0 });
      }
      S.start = start; const crowd = start.map(s => ({ c: s.c, r: 0, look: s.look }));
      // what is on the board already
      const nail = (s, c, r) => { const q = T.parse(s), p = T.piece(q.type, c, r, q.a, q.d, true); if (c + wide(q.type) > W || !fits(S, p)) return false; S.nails.push(p); for (const x of T.cellsOf(p)) S.nail.set(x.join(), p); if (q.type === 'exit') S.exit = p; return true; };
      if (bit === 'worm') { const r = D.int(0, S.h - 4), a = D.pick(start).c, b = D.pick(T.range(W).filter(c => c !== a)); if (!nail('i', a, r) || !nail('u', b, D.int(r + 1, S.h - 2))) continue; }
      if (bit === 'nail') for (let i = D.int(1, 2); i > 0; i--) { const s = D.pick(['\\', '/', '\\', '/', 'x'].concat(Z.tools.filter(q => 'o@^'.includes(q[0])))), c = D.pick(start).c - (wide(T.parse(s).type) === 2 ? D.int(0, 1) : 0); nail(s, c, D.int(0, S.h - 2)); }
      if (bit === 'rock') { const m = Math.min(3, 1 + (D.r() < f ? 1 : 0) + (z > 2 ? D.int(0, 1) : 0)); for (let i = 0; i < m; i++) { const c = i && D.r() < 0.5 ? D.int(0, W - 1) : D.pick(start).c, r = D.int(1, S.h - 1); if (free(S, c, r)) S.shut.add(at(c, r)); } if (!S.shut.size) continue; }
      if (bit === 'worm' || bit === 'nail') if (!S.nails.length) continue;
      // a machine at random, each toy under somebody
      const when = T.range(aim).map(() => D.int(0, S.h - 1)).sort((a, b) => a - b); let q = crowd, left = aim, must = Z.mix ? D.r() < 0.8 ? D.pick(Z.tools.slice(1)) : null : Z.is && (k < 2 || D.r() < 0.85) ? Z.tools.find(s => T.parse(s).type === Z.is) : null;
      for (let r = 0; r < S.h && q; r++) {
        const toys = new Map();
        for (const x of when) if (x === r) { const s = must || D.pick(Z.tools.concat('\\')), y = T.parse(s), here = q.filter(b => b.r === r); if (!here.length) continue; const c = D.pick(here).c - (wide(y.type) === 2 ? D.int(0, 1) : 0), p = T.piece(y.type, c, r, y.a, T.TYPES[y.type].turn ? D.int(0, 1) : 1); if (!fits(S, p) || T.cellsOf(p).some(v => toys.has(v[0]))) continue; for (const v of T.cellsOf(p)) toys.set(v[0], p); left--; must = null; }
        q = through(S, r, toys, q);
      }
      if (!q || left === aim || q.length > most || q.length < 1) continue;
      S.want = T.range(W).map(c => q.filter(b => b.c === c).map(b => b.look).sort()); if (S.want.some(l => l.length > (Z.pairs || z > 5 || lax ? 3 : 2))) continue;
      const a = yield* solve(S, crowd, q, Z.tools, aim, { budget: 6000 }); if (!a || a.n < 1) continue;
      const name = shapeOf(S, a.toys), kinds = new Set(a.toys.map(p => p.type)); let note = -Math.abs(a.n - want) * 3 + kinds.size - (old.includes(name) ? 20 : 0) - (Z.is && !kinds.has(Z.is) ? k < 2 ? 9 : 1 : 0) - (z > 1 && kinds.size === 1 && kinds.has('ramp') ? 1 : 0) - (crew.length && new Set(q.map(b => b.look)).size < 2 && q.length > 2 ? 3 : 0) + (S.want.filter(l => l.length).length > 1 ? 1 : 0);
      if (!best || note > best.note) best = { S, a, note, q, name }; if (note >= 1 + (Z.is ? 1 : 0)) break;
    }
    if (!best) return null;
    const { S, a, q } = best; S.sol = a.toys; S.min = a.n; S.late = a.late; S.name = best.name; S.tools = Z.tools;
    // who goes home here: everybody at the end of a zone, otherwise only if it gets crowded
    S.pot = new Set(); S.last = k === n - 1; if (S.last) S.want.forEach((l, c) => l.length && S.pot.add(c)); else { let m = q.length; for (const c of D.mix(T.range(W).filter(c => S.want[c].length))) if (m > Math.max(2, Math.min(size + 1, 5)) && m > S.want[c].length) { S.pot.add(c); m -= S.want[c].length; } }
    S.next = q.filter(b => !S.pot.has(b.c)).map(b => ({ c: b.c, look: b.look }));
    // stars: some on the way, some beside it
    S.stars = new Set(); const way = []; let w = S.start.map(s => ({ c: s.c, r: 0, look: s.look })); for (let r = 0; r < S.h; r++) { const toys = new Map(); for (const p of S.sol) if (p.r === r) for (const v of T.cellsOf(p)) toys.set(v[0], p); for (const b of w) if (b.r === r && !toys.has(b.c) && free(S, b.c, r)) way.push(at(b.c, r)); w = through(S, r, toys, w); }
    for (const c of D.mix([...new Set(way)]).slice(0, k === 3 ? 9 : z === 0 && k < 2 ? 3 : D.int(0, 2))) S.stars.add(c);   // once in every zone the whole way is full of stars
    if (k !== 3 && D.r() < 0.55) for (let i = 0; i < 6; i++) { const c = D.int(0, W - 1), r = D.int(1, S.h - 1); if (free(S, c, r) && !way.includes(at(c, r))) { S.stars.add(at(c, r)); break; } }
    return S;
  }
  // How long a player of pace 1 needs for it, in seconds: to look, to think, and to put everything on.
  const work = S => 0.75 + 0.22 * S.start.length + 0.38 * S.min + 0.12 * (S.shut.size + S.nails.length) + S.sol.reduce((n, p) => n + (p.type === 'ramp' ? 0.55 : 1), 0) + (S.k === 0 ? 0.6 : 0);
  const slack = n => 0.8 + 1.5 * 0.975 ** n;      // after n gates: kind at first, then closer and closer, and never quite standing still

  /* ---------- the fall ---------- */
  function Flight(o) {
    o = Object.assign({ seed: 1, zone: 0, pace: 1.5, view: 7.5 }, o);
    const D = Maker.dice(o.seed), F = { t: -SKY - 0.3, v: 0.6, clock: 0, secs: [], balls: [], gates: 0, hearts: 3, stars: 0, home: 0, zone: o.zone, pace: o.pace, view: o.view, over: false, cur: null, news: [], tries: 0 };
    let ids = 0, plan = null, zk = 0, zz = o.zone, Z = zone(zz, D), crew = [], depth = 0; const old = [];
    const tell = (type, x) => F.news.push(Object.assign({ type }, x));

    /* building the tower ahead */
    function ahead(ms) {                         // work on the next sections for at most this long
      const t0 = Date.now(); let n = 0;
      while (F.secs.length < 2 || F.secs[F.secs.length - 1].d0 < F.t + F.view + 9) {
        if (!plan) plan = section(D, Z, zz, zk, crew, old);
        const x = plan.next(); n++;
        if (x.done) {
          plan = null; const S = x.value; if (!S) { F.tries++; if (crew.length > 1) crew = crew.slice(0, -1); else crew = []; if (F.secs.length) { const p = F.secs[F.secs.length - 1]; bridge(p); } continue; }
          S.n = F.secs.length ? F.secs[F.secs.length - 1].n + 1 : 0; S.d0 = depth; S.fresh = zk === 0; S.placed = []; S.toys = new Map(); S.seen = new Set(); S.taken = new Map(); S.spare = S.want.map(l => l.slice()); S.lost = []; S.inside = 0; S.due = S.start.length; S.done = S.missed = false; S.got = new Set(); S.seats = S.start.map(s => Object.assign({ used: false }, s));
          old.push(S.name); if (old.length > 40) old.shift(); S.foresee = foresee(S); S.solved = S.foresee.ok; F.secs.push(S); tell('section', { S });
          depth += S.h + GATE; crew = S.next; zk++; if (S.last) { zz++; zk = 0; Z = zone(zz, D); crew = []; depth += SKY - 0.7; }
          if (S.fresh) S.start.forEach((s, i) => { const b = ball(s.look); S.seats[i].used = true; b.step = { type: 'drop', S, c: s.c, t0: S.d0 - 9, t1: S.d0 + S.start.slice(0, i).filter(q => q.c === s.c).length * 0.95 }; b.born = true; tell('drop', { b }); });
        }
        if (Date.now() - t0 >= ms) break;
      }
      return n;
    }
    function bridge(p) { for (let c = 0; c < W; c++) if (p.want[c].length && !p.pot.has(c) && !crew.some(b => b.c === c)) p.pot.add(c); p.next = crew; }   // rare: nothing could be made for so many, so somebody goes home earlier

    /* who is where */
    function ball(look) { const b = { id: ids++, look, step: null }; F.balls.push(b); return b; }
    const pieceAt = (S, c, r) => S.toys.get(at(c, r)) || S.nail.get(at(c, r));
    const nextOf = S => F.secs[F.secs.indexOf(S) + 1];
    function book(S, c, r, t) { const k = at(c, r), q = Math.max(t, (S.taken.has(k) ? S.taken.get(k) : -99) + GAP); S.taken.set(k, q); return q; }   // one at a time
    function enter(b, S, c, r, t) {
      if (r === 0) { S.due--; S.inside++; }
      if (r >= S.h) return arrive(b, S, c, t);
      const k = at(c, r); S.seen.add(k); if (S.stars.has(k) && !S.got.has(k)) { S.got.add(k); F.stars++; tell('star', { S, c, r, b }); }
      if (S.shut.has(k)) { tell('bonk', { b, S, c, r }); return lose(b, S, c, r, t); }
      const p = pieceAt(S, c, r); let to = c, out = b.look;
      if (p && p.type === 'hole') { const x = S.exit, e = S.h; b.step = { type: 'cell', S, t0: t, c, r, to: x.c, jump: x.r, look: b.look, out, p, side: 0 }; b.step.t1 = book(S, x.c, x.r + 1, t + Math.max(1.4, x.r + 1 - r)); S.seen.add(at(x.c, x.r)); tell('step', { b, e }); return; }
      if (p) for (const q of T.cellsOf(p)) S.seen.add(q.join());
      const outs = p ? T.act(p, c - p.c, b.look, false, new Map()) : [[0, b.look]];
      outs.forEach(([s, look], i) => {
        let z = b; if (i) { z = ball(look); z.mum = b; S.inside++; } to = p ? p.c + s : c; out = look;
        z.step = { type: 'cell', S, t0: t, c, r, to, look: b.was || b.look, out, p, side: p ? c - p.c : 0, born: i > 0, many: outs.length }; z.step.t1 = book(S, to, r + 1, t + 1);
      });
      for (const z of F.balls) if (z.step && z.step.t0 === t && z.step.S === S && z.step.c === c && z.step.r === r) z.look = z.step.out;
      tell('step', { b });
    }
    function arrive(b, S, c, t) {
      const i = S.spare[c].indexOf(b.look); if (i < 0) { tell('wrong', { b, S, c }); return lose(b, S, c, S.h, t); }
      S.spare[c].splice(i, 1); S.inside--; F.home++; tell('right', { b, S, c, pot: S.pot.has(c), plus: level() }); F.stars += level(); pass(b, S, c, t, 'gate'); settle(S, t);
    }
    function pass(b, S, c, t, how) {             // on through the ring, or down into the pot
      if (S.pot.has(c)) { b.step = { type: how === 'gate' ? 'pot' : 'ride', S, c, t0: t, t1: how === 'gate' ? Infinity : t + 1.1, pot: true, from: b.step }; return; }
      const N = nextOf(S) || (ahead(1e9), nextOf(S)), seat = N.seats.find(s => !s.used && !s.join && s.c === c && s.look === b.look); if (seat) seat.used = true;
      b.step = { type: how, S, N, c, t0: t, t1: book(N, c, 0, Math.max(t + (how === 'gate' ? 0.95 : 1.15), N.d0)), from: b.step };
    }
    function lose(b, S, c, r, t) {
      S.inside--; if (!S.missed) { S.missed = true; F.hearts--; F.pace = Math.min(5, F.pace * 1.07); tell('miss', { S, b }); if (F.hearts <= 0) { F.over = true; tell('over', {}); } }
      b.step = { type: 'bubble', S, c, r, t0: t, t1: Infinity, from: b.step }; S.lost.push(b); settle(S, t);
    }
    function settle(S, t) {                      // once everybody is through: whoever went wrong is carried to a place that is still empty
      if (S.inside > 0 || S.due > 0 || S.done) return; S.done = true; F.gates++;
      S.spare.forEach((l, c) => l.slice().forEach(look => { let i = S.lost.findIndex(b => b.look === look); if (i < 0) i = S.lost.length ? 0 : -1; const b = i >= 0 ? S.lost.splice(i, 1)[0] : ball(look); if (i < 0) b.step = { type: 'bubble', S, c: -1, r: S.h, t0: t, t1: Infinity }; b.look = look; pass(b, S, c, t, 'ride'); tell('ride', { b, S, c }); }));
      for (const b of S.lost) { b.step = { type: 'away', S, c: b.step.c, r: b.step.r, t0: t, t1: t + 4, from: b.step }; } S.lost = [];
      tell('gate', { S, clean: !S.missed }); if (S.last) { F.zone = S.zone + 1; if (F.hearts < 3 && !F.over) { F.hearts++; tell('heart', {}); } tell('zone', { S, zone: F.zone }); }
    }

    /* time */
    function next(b, t) {
      const s = b.step;
      if (s.type === 'cell') { const r = s.jump !== undefined ? s.jump + 1 : s.r + 1; enter(b, s.S, s.to, r, t); }
      else if (s.type === 'drop') enter(b, s.S, s.c, 0, t);
      else if (s.type === 'gate' || s.type === 'ride') { if (s.pot) { b.step = { type: 'pot', S: s.S, c: s.c, t0: t, t1: Infinity, from: s }; return; } enter(b, s.N, s.c, 0, t); }
      else if (s.type === 'away') b.step.t1 = Infinity;
    }
    function joiners() { for (const S of F.secs) if (S.due > 0 && S.d0 - 1.6 < F.t) for (const s of S.seats) if (s.join && !s.used) { s.used = true; const b = ball(s.look); b.step = { type: 'wait', S, c: s.c, t0: S.d0 - 1.6, t1: book(S, s.c, 0, S.d0) }; b.step.type = 'drop'; b.step.hop = true; tell('join', { b, S }); } }
    function run(dt) {                           // dt in seconds
      F.clock += dt; speed(dt); const end = F.t + F.v * dt; joiners();
      for (let guard = 0; guard < 400; guard++) { let b = null; for (const q of F.balls) if (q.step.t1 <= end && (!b || q.step.t1 < b.step.t1)) b = q; if (!b) break; next(b, b.step.t1); }
      F.t = end; for (const S of F.secs.slice()) if (S.done && S.d0 + S.h + GATE + 7 < F.t) { F.secs.shift(); F.balls = F.balls.filter(b => b.step.S !== S || (b.step.N && b.step.type !== 'pot')); tell('gone', { S }); }
    }

    /* speed: enough time for the first thing that is not solved yet. The further ahead you are, the faster it goes. */
    const level = () => F.v < 0.95 ? 1 : F.v < 1.5 ? 2 : F.v < 2.2 ? 3 : F.v < 3 ? 4 : 5;
    const shown = S => S.d0 + S.h * 0.6 - F.view, last = S => S.d0 + S.late + 0.5;    // depth at which most of it has come into view, and at which building has to start
    const span = S => Math.max(1.2, last(S) - Math.max(F.t, shown(S)));
    const top = () => 1.9 + 2.3 * (1 - Math.exp(-F.gates / 45));                     // the speed limit rises slowly
    function speed(dt) {
      const S = F.secs.find(s => !s.done && !s.solved && F.t < s.d0 + s.h - 0.5) || null;
      if (S !== F.cur) { F.cur = S; F.since = null; if (S) F.goal = span(S) / (work(S) * F.pace * slack(F.gates) * (F.calm ? 1.5 : 1)); }
      if (S && F.since === null && F.t >= shown(S)) F.since = F.clock;
      const want = F.over ? 0.16 : clamp(S ? F.goal : Math.max(F.goal || 1, F.v), 0.28, top()); F.v += (want - F.v) * (1 - Math.exp(-dt * (F.over ? 1.6 : want > F.v ? 1.5 : 2.6)));
    }

    /* changing the machine */
    function foresee(S) {                        // where everybody in S is heading, with the toys as they are now
      const go = [], ways = []; for (const s of S.seats || S.start) if (!s.used || S.d0 > F.t + 99) go.push({ c: s.c, r: 0, look: s.look, t: S.d0 });
      for (const b of F.balls) { const s = b.step; if (!s) continue; if (s.type === 'cell' && s.S === S) go.push({ c: s.to, r: s.jump !== undefined ? s.jump + 1 : s.r + 1, look: s.out, t: s.t1 }); else if ((s.type === 'drop' && s.S === S) || (s.N === S && (s.type === 'gate' || s.type === 'ride'))) go.push({ c: s.c, r: 0, look: b.look, t: s.t1 }); }
      const spare = S.spare ? S.spare.map(l => l.slice()) : S.want.map(l => l.slice()); let ok = !S.lost || !S.lost.length;
      while (go.length && ways.length < 90) {
        const b = go.pop(), k = at(b.c, b.r);
        if (b.r >= S.h) { const i = spare[b.c].indexOf(b.look); if (i >= 0) spare[b.c].splice(i, 1); else ok = false; ways.push({ end: true, c: b.c, look: b.look, t: b.t, ok: i >= 0 }); continue; }
        if (S.shut.has(k)) { ok = false; ways.push({ bonk: true, c: b.c, r: b.r, look: b.look, t: b.t }); continue; }
        const p = pieceAt(S, b.c, b.r); if (p && p.type === 'hole') { const x = S.exit, t = b.t + Math.max(1.4, x.r + 1 - b.r); ways.push({ c: b.c, r: b.r, to: x.c, jump: x.r, look: b.look, out: b.look, p, side: 0, t: b.t, t1: t }); go.push({ c: x.c, r: x.r + 1, look: b.look, t }); continue; }
        (p ? T.act(p, b.c - p.c, b.look, false, new Map()) : [[0, b.look]]).forEach(([s, look], i) => { const to = p ? p.c + s : b.c; ways.push({ c: b.c, r: b.r, to, look: b.look, out: look, p, side: p ? b.c - p.c : 0, born: i > 0, t: b.t, t1: b.t + 1 }); go.push({ c: to, r: b.r + 1, look, t: b.t + 1 }); });
      }
      return { ways, ok: ok && spare.every(l => !l.length) };
    }
    function changed(S) {
      const was = S.solved; S.foresee = foresee(S); S.solved = S.foresee.ok;
      if (S.solved && !was) { if (S === F.cur && F.since !== null && !S.missed) { const saw = clamp((F.clock - F.since) / work(S), F.pace / 2, F.pace * 2); F.pace = clamp(F.pace * (saw / F.pace) ** 0.16, 0.25, 5); } tell('solved', { S }); }
    }
    const mine = (S, c, r) => S.toys.get(at(c, r));
    function aim(S, p) {                         // which way round a gate helps most
      if (!put(S, p, true)) return p; const was = new Map(S.toys); let best = null;
      for (const d of [p.d, 1 - p.d]) { const q = Object.assign({}, p, { d }); S.toys = new Map(was); for (const x of T.cellsOf(q)) S.toys.set(x.join(), q); const f = foresee(S), n = f.ways.filter(w => w.ok).length - f.ways.filter(w => w.bonk || w.ok === false).length; if (!best || n > best.n) best = { n, q }; }
      S.toys = was; return best.q;
    }
    const firstRow = S => { if (S.due > 0 || !F.balls.some(b => b.step.type === 'cell' && b.step.S === S)) return 0; return Math.min(...F.balls.filter(b => b.step.type === 'cell' && b.step.S === S).map(b => b.step.r + 1)); };   // rows above this are behind everybody
    function put(S, p, dry) {                    // false if it cannot go there. Your own toys make way, unless somebody has been on them
      if (!fits(S, p) || S.done) return false; const gone = new Set(T.cellsOf(p).map(([c, r]) => mine(S, c, r)).filter(Boolean)); for (const q of gone) if (!fits(S, q)) return false; if (dry) return true;
      const turned = [...gone].some(q => q.type === p.type && q.a === p.a && q.c === p.c && q.r === p.r); for (const q of gone) take(S, q, true); S.placed.push(p); for (const x of T.cellsOf(p)) S.toys.set(x.join(), p); tell('put', { S, p, turned }); changed(S); return true;
    }
    const turn = (S, p) => S.toys.get(at(p.c, p.r)) === p && put(S, Object.assign({}, p, { d: 1 - p.d }));
    const turnSolves = (S, p) => { if (!T.TYPES[p.type].turn || !fits(S, p)) return false; const was = S.toys, q = Object.assign({}, p, { d: 1 - p.d }); S.toys = new Map(was); for (const x of T.cellsOf(q)) S.toys.set(x.join(), q); const ok = foresee(S).ok; S.toys = was; return ok; };
    // quiet: true when another toy is about to take its place, 'held' when it is in somebody's hand
    function take(S, p, quiet) { if (!fits(S, p)) return false; S.placed = S.placed.filter(q => q !== p); for (const x of T.cellsOf(p)) S.toys.delete(x.join()); tell('take', { S, p, quiet }); if (quiet !== true) changed(S); return true; }
    // The rest of an answer from where everybody is now, for the helping hand and for the tests. Toys already out of reach are kept.
    function rescue(S, most) {
      const go = [], N = S; for (const s of S.seats) if (!s.used) go.push({ c: s.c, r: 0, look: s.look }); for (const b of F.balls) { const s = b.step; if (s.type === 'cell' && s.S === S) go.push({ c: s.to, r: s.jump !== undefined ? s.jump + 1 : s.r + 1, look: s.out }); else if ((s.type === 'drop' && s.S === S) || (s.N === S && s.type !== 'pot')) go.push({ c: s.c, r: 0, look: b.look }); }
      const kept = S.placed.filter(p => !fits(S, p)), nail = new Map(S.nail); for (const p of kept) for (const x of T.cellsOf(p)) nail.set(x.join(), p);
      return finish(solve(Object.assign({}, N, { nail }), go, S.spare.flatMap((l, c) => l.map(look => ({ c, r: S.h, look }))), S.tools, most || S.min + 2, { budget: 90000 }));
    }
    Object.assign(F, { ahead, run, put, take, turn, turnSolves, aim, firstRow, level, rescue, pieceAt, fits, foresee, zoneOf: z => zone(z, D) }); ahead(1e9); return F;
  }

  const api = { W, GATE, GAP, SKY, ZONES, LONG, Flight, section, solve, finish, through, nameOf, work, slack, zone, fits, free };
  if (node) module.exports = api; else root.Fall = api;
})(typeof window !== 'undefined' ? window : globalThis);
