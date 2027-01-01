// The rules of the toy. No graphics here: this file also runs in Node for the tests.
//
// A board is a grid. Critters enter at the top of a column and fall one row at a time.
// A piece sits on one row and covers one or two columns; an empty cell lets a critter straight through.
//
// A look is a string:  kind + hat   e.g. 'p' (pink bunny), 'yc' (yellow chick with a crown),
// or a bubble holding looks:  '(p,yc)'  with its contents sorted.
(function (root) {
  'use strict';

  const KINDS = 'pybg';                        // pink bunny, yellow chick, blue koala, green frog
  const WHEEL = { p: 'y', y: 'b', b: 'p', g: 'g' };
  const UNWHEEL = { y: 'p', b: 'y', p: 'b', g: 'g' };

  /* ---------- looks ---------- */
  const isBubble = l => l[0] === '(';
  function inside(l) {                         // '(a,(b,c))' -> ['a', '(b,c)']
    const out = []; let depth = 0, from = 1;
    for (let i = 1; i < l.length; i++) {
      const ch = l[i];
      if (ch === '(') depth++;
      if ((ch === ',' && depth === 0) || (ch === ')' && depth === 0)) { if (i > from) out.push(l.slice(from, i)); from = i + 1; }
      if (ch === ')') depth--;
    }
    return out;
  }
  const bubble = ls => '(' + ls.slice().sort().join(',') + ')';
  const mapLook = (f, l) => isBubble(l) ? bubble(inside(l).map(x => mapLook(f, x))) : f(l);
  const kindOf = l => isBubble(l) ? null : l[0];
  const hatOf = l => isBubble(l) ? null : l.slice(1);

  /* ---------- pieces ---------- */
  // type, how many columns it covers, whether a tap turns it round
  const TYPES = {
    ramp:   { w: 2, turn: true },              // everyone ends on one side
    cross:  { w: 2 },                          // the two sides trade places
    twin:   { w: 2 },                          // one comes in, one goes out on each side
    hoop:   { w: 1 },                          // a: kind. Become that animal.
    wheel:  { w: 1 },                          // pink > yellow > blue > pink
    hat:    { w: 1 },                          // a: 'c' crown, 't' party hat, '' hat off
    door:   { w: 2, turn: true },              // a: kind (or '^c' for a hat). That one goes to side d, the rest to the other.
    flip:   { w: 2, turn: true },              // sends to side d, then tips over
    wand:   { w: 1 },                          // wrap in a bubble
    cactus: { w: 1 },                          // pop a bubble
    bell:   { w: 1 },                          // a: '1'..'6'
    hole:   { w: 1 },                          // swirl: in here ...
    exit:   { w: 1 },                          // ... and out there
  };
  const piece = (type, c, r, a, d, nailed) => ({ type, c, r, a: a || '', d: d === undefined ? 1 : d, nailed: !!nailed });
  // '\' ramp to the right, '/' ramp to the left, 'x', 't', '@p', 'o', '^c', '?p>' '?p<', '%>' '%<', 'w', '*', '#3', 'i', 'u'
  function parse(s) {
    const a = s[0];
    if (a === '\\') return { type: 'ramp', d: 1, a: '' };
    if (a === '/') return { type: 'ramp', d: 0, a: '' };
    if (a === '@') return { type: 'hoop', d: 1, a: s[1] };
    if (a === '^') return { type: 'hat', d: 1, a: s[1] || '' };
    if (a === '?') return { type: 'door', d: s[s.length - 1] === '<' ? 0 : 1, a: s.slice(1, -1) };
    if (a === '%') return { type: 'flip', d: s[1] === '<' ? 0 : 1, a: '' };
    if (a === '#') return { type: 'bell', d: 1, a: s[1] };
    const t = { x: 'cross', t: 'twin', o: 'wheel', w: 'wand', '*': 'cactus', i: 'hole', u: 'exit' }[a];
    if (!t) throw Error('unknown piece ' + s);
    return { type: t, d: 1, a: s[1] || '' };    // swirls come in two colours: 'i' leads to 'u', 'i2' to 'u2'
  }
  const code = p => ({
    ramp: p.d ? '\\' : '/', cross: 'x', twin: 't', hoop: '@' + p.a, wheel: 'o', hat: '^' + p.a, door: '?' + p.a + (p.d ? '>' : '<'),
    flip: p.d ? '%>' : '%<', wand: 'w', cactus: '*', bell: '#' + p.a, hole: 'i' + p.a, exit: 'u' + p.a,
  })[p.type];
  const sort = s => { const p = parse(s); return p.type + p.a; };  // a toy's name, whichever way round

  /* ---------- what a piece does ---------- */
  // side: 0 or 1, the column the critter came in by. up: it is travelling upwards.
  // Returns [[side, look], ...], the critters that leave.
  function act(p, side, look, up, state) {
    switch (p.type) {
      case 'ramp': return [[up ? 1 - p.d : p.d, look]];
      case 'cross': return [[1 - side, look]];
      case 'twin': return [[0, look], [1, look]];
      case 'hoop': return [[0, mapLook(x => p.a + x.slice(1), look)]];
      case 'wheel': return [[0, mapLook(x => (up ? UNWHEEL : WHEEL)[x[0]] + x.slice(1), look)]];
      case 'hat': return [[0, mapLook(x => x[0] + p.a, look)]];
      case 'door': {
        const mine = p.a[0] === '^' ? hatOf(look) === p.a.slice(1) && !isBubble(look) : kindOf(look) === p.a;
        return [[mine ? p.d : 1 - p.d, look]];
      }
      case 'flip': {
        const now = state.get(p) === undefined ? p.d : state.get(p);
        state.set(p, 1 - now);
        return [[now, look]];
      }
      case 'wand': return [[0, bubble([look])]];
      case 'cactus': return isBubble(look) ? inside(look).map(l => [0, l]) : [[0, look]];
      default: return [[0, look]];
    }
  }

  /* ---------- levels ---------- */
  // Tied regions: {a:[c,r,w,h], to:[c,r], how}. A toy put in region a appears in region `to` as well, translated by `how`.
  const HOW = {
    same: (p, w) => p,
    mirror: (p, w) => Object.assign({}, p, { c: w - p.c - TYPES[p.type].w, d: 1 - p.d }),
    // one plan, other toys: slides become bridges, and pink and blue trade places
    other: (p, w) => p.type === 'ramp' ? Object.assign({}, p, { type: 'cross' })
      : p.a === 'p' || p.a === 'b' ? Object.assign({}, p, { a: p.a === 'p' ? 'b' : 'p' }) : p,
  };
  const within = (c, r, a, w) => c >= a[0] && c + w <= a[0] + a[2] && r >= a[1] && r < a[1] + a[3];

  function copies(L, p) {                       // p and everything it drags along
    const out = [p];
    for (const t of L.tie || []) {
      if (!within(p.c, p.r, t.a, TYPES[p.type].w)) continue;
      const q = HOW[t.how || 'same'](Object.assign({}, p, { c: p.c - t.a[0], r: p.r - t.a[1] }), t.a[2]);
      out.push(Object.assign({}, q, { c: q.c + t.to[0], r: q.r + t.to[1], ghost: true, of: p }));
    }
    return out;
  }
  const cellsOf = p => TYPES[p.type].w === 2 ? [[p.c, p.r], [p.c + 1, p.r]] : [[p.c, p.r]];

  function prepare(L) {                         // expand the compact form once
    if (L.ready) return L;
    L.nails = (L.nail || []).map(([s, c, r]) => { const q = parse(s); return piece(q.type, c, r, q.a, q.d, true); });
    L.shut = new Set((L.block || []).map(([c, r]) => c + ',' + r));
    L.cols = range(L.w).map(c => ({
      in: split((L.top || {})[c]), out: L.home && L.home[c] !== undefined ? L.home[c] : null,
      upIn: split((L.low || {})[c]), upOut: L.roof && L.roof[c] !== undefined ? L.roof[c] : null,
    }));
    L.ready = true;
    return L;
  }
  const range = n => Array.from({ length: n }, (_, i) => i);
  function split(s) {                           // 'p yc (p,b)' -> looks
    if (!s) return [];
    return s.split(' ').filter(Boolean).map(l => isBubble(l) ? bubble(inside(l)) : l);
  }

  function canPut(L, placed, p) {               // may p go there, together with its copies?
    prepare(L);
    const taken = new Set();
    for (const q of L.nails) for (const x of cellsOf(q)) taken.add(x.join());
    for (const q of placed) for (const z of copies(L, q)) for (const x of cellsOf(z)) taken.add(x.join());
    for (const t of L.tie || []) {              // the far side of a tie, and the edges of both, are off limits
      const w = TYPES[p.type].w, reg = [t.to[0], t.to[1], t.a[2], t.a[3]];
      for (const box of [t.a, reg]) {
        const cells = cellsOf(p).filter(([c, r]) => within(c, r, box, 1)).length;
        if (cells && cells < w) return false;
        if (cells && box === reg) return false;
      }
    }
    if (L.hide && cellsOf(p).some(([c, r]) => within(c, r, L.hide, 1))) return false;
    for (const z of copies(L, p)) for (const [c, r] of cellsOf(z)) {
      const k = c + ',' + r;
      if (c < 0 || r < 0 || c >= L.w || r >= L.h || taken.has(k) || L.shut.has(k)) return false;
      taken.add(k);
    }
    return true;
  }

  /* ---------- running ---------- */
  // Everything happens in time order, one row per beat. Each critter's trip is a list of steps,
  // {t, c, r, to, look, out, p, side, up}; the pictures replay them and the solver only looks at the landings.
  const GAP = 0.42, MAXSTEP = 60, MAXBALLS = 64;
  function run(L, placed, opt) {
    prepare(L);
    opt = opt || {};
    const at = new Map();
    for (const p of L.nails) for (const x of cellsOf(p)) at.set(x.join(), p);
    for (const p of placed) for (const z of copies(L, p)) for (const x of cellsOf(z)) at.set(x.join(), z);
    const exits = [...new Set(at.values())].filter(p => p.type === 'exit').sort((a, b) => a.c - b.c || a.r - b.r);
    const state = new Map(), last = new Map(), balls = [], landings = [], queue = [], bells = [];
    let seq = 0, lost = 0, peek = null;
    const push = e => { e.n = seq++; queue.push(e); };
    const start = opt.start || startOf(L);
    for (const s of start) {
      const b = { id: balls.length, from: s.from === undefined ? s.c : s.from, look0: s.look, t0: s.t, c0: s.c, up: s.up, steps: [], end: null, mum: -1 };
      balls.push(b);
      push({ t: s.t, b, c: s.c, r: s.up ? L.h - 1 : 0, look: s.look });
    }
    while (queue.length) {
      let m = 0;
      for (let i = 1; i < queue.length; i++) { const a = queue[i], z = queue[m]; if (a.t < z.t - 1e-9 || (Math.abs(a.t - z.t) < 1e-9 && a.n < z.n)) m = i; }
      const e = queue.splice(m, 1)[0], b = e.b;
      const off = e.r < 0 || e.r >= L.h;
      const k = (off ? 'end' : '') + (b.up ? 'u' : 'd') + e.c + ',' + e.r;
      const t = Math.max(e.t, (last.has(k) ? last.get(k) : -9) + GAP);
      if (t > e.t + 1e-9) { push(Object.assign(e, { t })); continue; }       // wait your turn
      last.set(k, t);
      if (off) { b.end = { t, c: e.c, look: e.look, up: b.up }; landings.push(Object.assign({ ball: b.id, from: b.from, look0: b.look0 }, b.end)); continue; }
      if (b.steps.length >= MAXSTEP || balls.length > MAXBALLS) { b.end = { t, c: e.c, look: e.look, dizzy: true }; lost++; continue; }
      const key = e.c + ',' + e.r, p = at.get(key);
      if (!p && opt.ask) { const a = opt.ask(e.c, e.r); if (a) { peek = [e.c, e.r]; break; } }
      const next = b.up ? e.r - 1 : e.r + 1;
      if (!p) { b.steps.push({ t, c: e.c, r: e.r, to: e.c, look: e.look, out: e.look, up: b.up }); push({ t: t + 1, b, c: e.c, r: next, look: e.look }); continue; }
      const way = p.type === 'hole' && exits.find(x => x.a === p.a);
      if (way) {
        const x = way, r2 = b.up ? x.r - 1 : x.r + 1;
        b.steps.push({ t, c: e.c, r: e.r, to: x.c, jump: x.r, look: e.look, out: e.look, p, side: 0, up: b.up });
        push({ t: t + 1.4, b, c: x.c, r: r2, look: e.look });
        continue;
      }
      if (p.type === 'bell') bells.push({ t, note: +p.a, ball: b.id, p });
      const side = e.c - p.c, outs = act(p, side, e.look, b.up, state);
      outs.forEach(([s, look], i) => {
        let z = b;
        if (i) { z = { id: balls.length, from: b.from, look0: b.look0, t0: t, c0: e.c, up: b.up, steps: [], end: null, mum: b.id }; balls.push(z); }
        z.steps.push({ t, c: e.c, r: e.r, to: p.c + s, look: e.look, out: look, p, side, up: b.up, born: i > 0, many: outs.length, nth: i });
        push({ t: t + 1, b: z, c: p.c + s, r: next, look });
      });
      if (!outs.length) { b.end = { t, c: e.c, look: e.look, gone: true }; }
    }
    landings.sort((a, b) => a.t - b.t || a.ball - b.ball);
    return { balls, landings, bells, lost, peek, end: Math.max(0, ...balls.map(b => b.end ? b.end.t : 0)) };
  }
  function startOf(L) {
    const s = [], beat = L.beat || 1.1;
    L.cols.forEach((c, i) => c.in.forEach((look, k) => s.push({ c: i, look, t: k * beat, up: false })));
    L.cols.forEach((c, i) => c.upIn.forEach((look, k) => s.push({ c: i, look, t: k * beat, up: true })));
    return s;
  }

  // While they fall: every cell somebody has entered by time t. Nothing before t depends on any other cell, so those may still change.
  function past(res, t) {
    const s = new Set();
    for (const b of res.balls) for (const st of b.steps) if (st.t <= t) { s.add(st.c + ',' + st.r); if (st.p) for (const q of cellsOf(st.p)) s.add(q.join()); if (st.jump !== undefined) s.add(st.to + ',' + st.jump); }
    return s;
  }
  const open = (L, seen, p) => copies(L, p).every(z => cellsOf(z).every(q => !seen.has(q.join())));

  /* ---------- did it work? ---------- */
  // home[c] is a wish list such as 'p p', '' (nobody, please), '~' (a pond: anybody, any number), '?' (a basket with no name on it)
  const bag = ls => ls.slice().sort().join(' ');
  function judge(L, placed, res) {
    prepare(L);
    res = res || run(L, placed);
    const v = { win: true, cols: {}, roof: {}, res };
    const fail = () => { v.win = false; };
    if (res.lost) fail();
    for (const up of [false, true]) {
      L.cols.forEach((col, c) => {
        const want = up ? col.upOut : col.out;
        const got = res.landings.filter(x => !!x.up === up && x.c === c);
        let ok;
        if (want === null) ok = got.length === 0;
        else if (want === '~' || want === '?') ok = true;
        else ok = bag(got.map(x => x.look)) === bag(split(want));
        (up ? v.roof : v.cols)[c] = ok;
        if (!ok) fail();
      });
    }
    if (L.pals) {                               // tied friends share a basket, strangers do not
      const spot = {};
      for (const x of res.landings) spot[x.from] = x.c;
      const ids = L.cols.map((c, i) => c.in.length ? i : -1).filter(i => i >= 0), group = {};
      ids.forEach(i => { group[i] = i; });
      const find = i => group[i] === i ? i : find(group[i]);
      L.pals.forEach(([a, b]) => { group[find(a)] = find(b); });
      v.bad = [];
      for (const a of ids) for (const b of ids) if (a < b && (find(a) === find(b)) !== (spot[a] === spot[b])) v.bad.push([a, b]);
      if (v.bad.length) fail();
    }
    if (L.hide) {                               // the two boards must do the same to everybody
      const half = L.twin;                      // columns between the two boards
      const a = res.landings.filter(x => x.c < L.hide[0] + L.hide[2] && x.c >= L.hide[0]), b = res.landings.filter(x => !a.includes(x));
      const show = xs => bag(xs.map(x => (x.from % half) + ':' + (x.c % half) + x.look));
      v.same = show(a) === show(b);
      if (!v.same) fail();
    }
    if (L.tune) {
      v.played = res.bells.map(b => b.note).join('');
      if (v.played !== L.tune) fail();
    }
    if (L.back && v.win) {                      // turn the whole toy over: everyone must go back where they came from
      v.back = ride(L, placed, res);
      v.back.ok = v.back.res.landings.length === startOf(L).length && v.back.res.landings.every(x => x.c === x.from && x.look === x.look0);
      if (v.back.res.lost || !v.back.ok) fail();
    }
    return v;
  }
  function ride(L, placed, res) {
    const start = res.landings.map((x, i) => ({ c: x.c, look: x.look, t: 0, up: true, from: x.from, look0: x.look0 }));
    const count = {};
    start.forEach(s => { count[s.c] = (count[s.c] || 0) + 1; s.t = (count[s.c] - 1) * 1.1; });
    const back = run(L, placed, { start });
    start.forEach((s, i) => { back.balls[i].look0 = s.look0; });
    back.landings.forEach(x => { let b = back.balls[x.ball]; while (b.mum >= 0) b = back.balls[b.mum]; x.look0 = b.look0; });
    return { res: back };
  }

  /* ---------- solving ---------- */
  // Follow the critters. Whenever one reaches an empty cell where a toy could go, try every toy that fits and also none.
  function solve(L, opt) {
    prepare(L);
    opt = Object.assign({ max: 200, budget: 400000 }, opt);
    const tray = (L.tray || []).map(parse), out = [], seen = new Set();
    let nodes = 0, over = false;
    const left = {};
    for (const p of tray) { const k = p.type + p.a; (left[k] = left[k] || { p, n: 0 }).n++; }
    const canonical = (c, r) => {               // a cell on the far side of a tie is decided on the near side
      for (const t of L.tie || []) if (within(c, r, [t.to[0], t.to[1], t.a[2], t.a[3]], 1)) {
        const dc = c - t.to[0];
        return [t.a[0] + (t.how === 'mirror' ? t.a[2] - 1 - dc : dc), t.a[1] + r - t.to[1]];
      }
      return [c, r];
    };
    (function go(placed, none) {
      if (over || out.length >= opt.max) return;
      if (++nodes > opt.budget) { over = true; return; }
      const any = Object.values(left).some(x => x.n > 0);
      const ask = (c, r) => {
        if (!any) return false;
        const [a, b] = canonical(c, r);
        return !none.has(a + ',' + b) && !L.shut.has(a + ',' + b) && !(L.hide && within(a, b, L.hide, 1));
      };
      const res = run(L, placed, { ask });
      if (!res.peek) {
        if (judge(L, placed, res).win) {
          const key = placed.map(p => code(p) + p.c + ',' + p.r).sort().join(' ');
          if (!seen.has(key)) { seen.add(key); out.push(placed.map(p => Object.assign({}, p))); }
        }
        return;
      }
      const [c, r] = canonical(res.peek[0], res.peek[1]);
      for (const k in left) {
        const x = left[k]; if (!x.n) continue;
        const w = TYPES[x.p.type].w;
        for (const c0 of w === 2 ? [c - 1, c] : [c]) for (const d of TYPES[x.p.type].turn ? [1, 0] : [1]) {
          const p = piece(x.p.type, c0, r, x.p.a, d);
          if (cellsOf(p).some(z => none.has(z.join())) || !canPut(L, placed, p)) continue;
          x.n--; go(placed.concat([p]), none); x.n++;
        }
      }
      go(placed, new Set(none).add(c + ',' + r));
    })([], new Set());
    out.sort((a, b) => a.length - b.length);
    return { all: out, min: out.length ? out[0].length : null, nodes, over };
  }

  const api = { KINDS, TYPES, WHEEL, parse, code, sort, piece, prepare, copies, cellsOf, canPut, run, judge, solve, split, inside, bubble, mapLook, isBubble, bag, range, startOf, act, HOW, within, past, open };
  if (typeof module !== 'undefined') module.exports = api; else root.Toy = api;
})(typeof window !== 'undefined' ? window : globalThis);
