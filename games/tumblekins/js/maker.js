// Makes new puzzles: put toys on a board at random, watch where everybody lands, and ask for exactly that.
// A puzzle is kept only if the solver finds that every toy is needed and that there are few ways to do it.
(function (root) {
  'use strict';
  const T = typeof module !== 'undefined' ? require('./engine.js') : root.Toy;

  function dice(seed) {                         // small repeatable random numbers
    let s = seed >>> 0 || 1;
    const r = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const api = { r, int: (a, b) => a + Math.floor(r() * (b - a + 1)), pick: a => a[Math.floor(r() * a.length)] };
    api.mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    return api;
  }

  // A recipe says what may turn up: {w,h, heads:()=>top, tray:[...], nails:[...], back, pals, tune, ...}
  function attempt(R, D) {
    const val = x => typeof x === 'function' ? x(D) : x;
    const L = { w: val(R.w), h: val(R.h) };
    for (const k of ['top', 'low', 'block', 'tie', 'hide', 'twin', 'back', 'beat']) { const v = val(typeof R[k] === 'function' ? () => R[k](D, L) : R[k]); if (v !== undefined) L[k] = v; }
    const tray = val(R.tray), nails = val(R.nails) || [];
    L.nail = [];
    for (const s of nails) {
      let ok = false;
      for (let i = 0; i < 20 && !ok; i++) {
        const [name, c, r] = Array.isArray(s) ? s : [s];
        const q = T.parse(name), d = T.TYPES[q.type].turn ? D.int(0, 1) : 1;
        const p = T.piece(q.type, c === undefined ? D.int(0, L.w - 1) : c, r === undefined ? D.int(0, L.h - 1) : r, q.a, Array.isArray(s) ? q.d : d);
        L.ready = false;
        if (L.hide && Array.isArray(s) && s[3]) { L.nail.push([T.code(p), p.c, p.r]); ok = true; } else if (T.canPut(L, [], p)) { L.nail.push([T.code(p), p.c, p.r]); ok = true; }
      }
      if (!ok) return null;
    }
    L.ready = false;
    const placed = [];
    for (const s of tray) {
      const q = T.parse(s); let ok = false;
      for (let i = 0; i < 30 && !ok; i++) {
        const p = T.piece(q.type, D.int(0, L.w - 1), D.int(0, L.h - 1), q.a, T.TYPES[q.type].turn ? D.int(0, 1) : 1);
        if (T.canPut(L, placed, p)) { placed.push(p); ok = true; }
      }
      if (!ok) return null;
    }
    L.tray = tray.slice();
    const res = T.run(L, placed);
    if (res.lost || res.balls.length > 12) return null;
    L.home = {}; L.roof = {};
    for (const x of res.landings) { const o = x.up ? L.roof : L.home; (o[x.c] = o[x.c] || []).push(x.look); }
    for (const o of [L.home, L.roof]) for (const c in o) { if (o[c].length > 6) return null; o[c] = T.bag(o[c]); }
    for (const c in L.home) if (L.low && L.low[c]) return null;
    for (const c in L.roof) if (L.top && L.top[c]) return null;
    if (!Object.keys(L.roof).length) delete L.roof;
    if (R.pals) {
      const g = {}; res.landings.forEach(x => (g[x.c] = g[x.c] || []).push(x.from)); L.pals = [];
      for (const c in g) { const f = g[c].sort(); for (let i = 1; i < f.length; i++) L.pals.push([f[i - 1], f[i]]); }
      if (!L.pals.length || Object.keys(g).length < 2) return null;
      const some = R.pals === 'few'; L.home = {}; for (let c = 0; c < L.w; c++) if (!some || g[c]) L.home[c] = '?';
    }
    if (R.tune) { L.tune = res.bells.map(b => b.note).join(''); if (L.tune.length < R.tune[0] || L.tune.length > R.tune[1]) return null; }
    if (L.hide) { L.home = {}; for (let c = 0; c < L.w; c++) if (!L.block.some(b => b[0] === c)) L.home[c] = '?'; }
    L.ready = false;
    if (!T.judge(L, placed).win) return null;
    return { L, placed };
  }
  function grade(L, budget, max) {
    L.ready = false;
    const s = T.solve(L, { budget: budget || 20000, max: max || 12 });
    return { ways: s.all.length, min: s.min, nodes: s.nodes, over: s.over, all: s.all };
  }
  const tidy = L => { const o = {}; for (const k of ['w', 'h', 'top', 'home', 'low', 'roof', 'tray', 'nail', 'block', 'tie', 'hide', 'twin', 'pals', 'tune', 'back', 'beat']) if (L[k] !== undefined && !(Array.isArray(L[k]) && !L[k].length)) o[k] = L[k]; return o; };

  /* ---------- recipes ---------- */
  const heads = (n, kinds) => (D, L) => { const o = {}, cs = D.mix(T.range(L.w)).slice(0, n), ks = D.mix(kinds.split('')); cs.forEach((c, i) => { o[c] = ks[i % ks.length]; }); return o; };
  const line = (...qs) => (D, L) => ({ [D.int(0, L.w - 1)]: D.pick(qs) });
  const wall = c => (D, L) => T.range(L.h).map(r => [c, r]);
  const R = {
    slide: [{ w: 4, h: 4, top: heads(3, 'pyb'), tray: ['\\', '\\', '\\'], nails: ['\\', '\\'] }, { w: 5, h: 4, top: heads(3, 'pybg'), tray: ['\\', '\\', '\\', '\\'], nails: ['\\'] }],
    bridge: [{ w: 4, h: 4, top: heads(4, 'pybg'), tray: ['x', 'x', 'x'], nails: ['x'] }, { w: 5, h: 4, top: heads(4, 'pybg'), tray: ['x', 'x', '\\', '\\'] }, { w: 4, h: 5, top: heads(4, 'pybg'), tray: ['x', 'x', 'x', 'x'] }],
    twin: [{ w: 4, h: 4, top: heads(1, 'pybg'), tray: ['t', 't', '\\'] }, { w: 4, h: 4, top: heads(2, 'py'), tray: ['t', 't', '\\'] }, { w: 4, h: 4, top: heads(1, 'pybg'), tray: ['t', 't', '\\', '\\'] }],
    pals: [{ w: 5, h: 4, top: heads(5, 'pybg'), tray: ['x', '\\', '\\'], pals: 'few', nails: ['\\'] }, { w: 5, h: 4, top: heads(5, 'pybg'), tray: ['x', 'x', '\\', '\\'], pals: 'few' }],
    hoop: [{ w: 4, h: 4, top: line('p y b', 'p b p', 'y b p y'), tray: ['?p>', '@g', '\\'], nails: ['?b>'] }, { w: 4, h: 4, top: line('p y b', 'p y p b', 'b p y'), tray: ['?p>', '?b>', '@g', '\\'] }, { w: 4, h: 4, top: heads(3, 'pyb'), tray: ['?p>', '@b', 'x', '\\'] }],
    bell: [3, 4, 5].map(k => ({ w: 4, h: 7, top: D => ({ [D.int(0, 3)]: k === 5 ? 'p y' : D.pick(['p', 'y', 'b', 'g']) }), nails: D => [1, 3, 5].flatMap(r => D.mix(['1', '2', '3', '4', '5', '6']).slice(0, 4).map((a, c) => ['#' + a, c, r])), tray: k === 5 ? ['\\', '\\', '%>'] : k === 4 ? ['\\', '\\', '\\', 'x'] : ['\\', '\\', '\\'], tune: k === 5 ? [6, 6] : [3, 3] })),
    topsy: [{ w: 4, h: 4, top: heads(3, 'pyb'), tray: ['\\', '\\', 'x'], back: true, nails: ['\\'] }, { w: 3, h: 4, top: heads(2, 'pyb'), tray: ['o', 'x', '\\'], back: true, nails: ['o'] }, { w: 4, h: 4, top: heads(2, 'gp'), tray: ['o', '\\', '\\', '\\'], back: true }],
    hat: [{ w: 4, h: 4, top: line('pc yt b', 'pt yc pc', 'p yc pc y'), tray: ['?^c>', '^t', '\\'], nails: ['?p>'] }, { w: 4, h: 4, top: line('pc pt yc', 'yt bc pc', 'pc y pt yc'), tray: ['?p>', '?^c>', '^t', '@b'] }],
    bubble: [{ w: 4, h: 4, top: D => ({ [D.int(0, 3)]: D.pick(['(p,y)', '(p,b) y', '(y,b) p', '(p,p,y)']) }), tray: ['*', '?p>', '@g'], nails: ['\\'] }, { w: 4, h: 4, top: D => ({ [D.int(0, 3)]: D.pick(['(p,y) p', '(p,(y,b))', '(p,b) y', 'p (p,y)']) }), tray: ['*', '?p>', 'w', '\\'] }, { w: 4, h: 4, top: D => ({ [D.int(0, 3)]: D.pick(['(p,y)', '(p,(y,b))', 'p y']) }), tray: ['*', 't', '@g'], nails: ['?p>'] }],
    loop: [{ w: 4, h: 5, top: line('p', 'p y', 'y b'), nails: D => [['u', D.int(0, 3), 0], 'o', ['i', D.int(0, 3), 4]], tray: ['?b>', '\\'] }, { w: 4, h: 5, top: line('p b', 'p y b', 'y'), nails: D => [['u', D.int(0, 3), D.int(0, 1)], ['i', D.int(0, 3), 4]], tray: ['?y>', 'o', '\\'] }],
    flip: [{ w: 4, h: 4, top: line('p y b', 'p y p y', 'p p y y', 'p y b g'), tray: ['%>', '%>', '\\'], nails: ['\\'] }, { w: 4, h: 4, top: line('p p p', 'g g g g', 'p y b g'), tray: ['%>', '%>', 't'] }, { w: 3, h: 4, top: line('p', 'p y', 'y'), nails: D => [['u', D.int(0, 2), 0], 'o', ['i', D.int(0, 2), 3]], tray: ['%>', 'o'] }],
    up: [{ w: 4, h: 4, top: heads(1, 'py'), low: heads(1, 'yb'), tray: ['o', '\\', '\\'] }, { w: 4, h: 4, top: heads(1, 'py'), low: heads(1, 'yb'), tray: ['o', 'x', '\\'], nails: ['\\'] }, { w: 4, h: 4, top: heads(1, 'pg'), low: heads(1, 'yb'), tray: ['\\', '\\', 'x'] }, { w: 5, h: 4, top: heads(2, 'pg'), low: heads(1, 'yb'), tray: ['\\', '\\', '\\', 'x'] }, { w: 5, h: 4, top: heads(1, 'pg'), low: heads(2, 'yb'), tray: ['\\', '\\', 'x', '\\'] }],
    same: [{ w: 4, h: 4, top: heads(3, 'pybg'), tie: [{ a: [0, 0, 4, 2], to: [0, 2] }], tray: ['x', 'x'] }, { w: 4, h: 4, top: heads(3, 'pybg'), tie: [{ a: [0, 0, 4, 2], to: [0, 2] }], tray: ['\\', 'x'] }, { w: 7, h: 3, top: (D, L) => { const k = D.mix(['p', 'y', 'b', 'g']); return { 0: k[0], 2: k[1], 4: k[2], 5: k[3], 6: k[0] }; }, block: wall(3), tie: [{ a: [0, 0, 3, 3], to: [4, 0], how: 'other' }], tray: ['\\', '\\'] }, { w: 4, h: 6, top: heads(4, 'pybg'), tie: [{ a: [0, 0, 4, 2], to: [0, 2] }, { a: [0, 0, 4, 2], to: [0, 4] }], tray: ['x', 'x'] }],
  };
  const KEYS = Object.keys(R);
  function make(key, seed, o) {                 // one puzzle, or null if this seed gives nothing good
    o = Object.assign({ ways: 6, low: 20, high: 20000 }, o);
    const D = dice(seed), all = key ? R[key] : R[D.pick(KEYS)], rec = all[o.recipe === undefined ? D.int(0, all.length - 1) : o.recipe];
    const x = attempt(rec, D); if (!x) return null;
    const g = grade(x.L, o.high, o.ways + 1);
    if (g.over || g.min !== x.L.tray.length || g.ways > o.ways || g.nodes < o.low) return null;
    return { L: tidy(x.L), ways: g.ways, nodes: g.nodes, seed, key };
  }
  const api = { make, grade, tidy, dice, attempt, RECIPES: R, KEYS };
  if (typeof module !== 'undefined') module.exports = api; else root.Maker = api;
})(typeof window !== 'undefined' ? window : globalThis);
