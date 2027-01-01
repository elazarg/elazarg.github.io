// The world of the game, with no drawing in it.
// A look is three characters: kind, colour, hat. 'cr-' is a red cat with no hat.
// Everything that walks is a list of looks (a train); a lone critter is a train of one.
(function (root) {
  const KIND = { c: 'cat', b: 'bunny', o: 'bear', e: 'egg' };
  const COLOUR = { r: 'red', y: 'yellow', b: 'blue', g: 'green', w: 'grey' };
  const HAT = { k: 'crown', f: 'flower', p: 'party hat', '-': 'no hat' };

  const perm = m => l => l[0] + (m[l[1]] || l[1]) + l[2];
  // f acts on one critter; F acts on a whole train. Every gate has exactly one of them.
  const gate = (id, t, say, rest) => ({ id, t, say, ...rest });
  const G = {
    id: gate('id', 'id', 'just walk through', { m: 'id', f: l => l }),
    paint: c => gate('paint ' + c, 'paint', 'paint ' + COLOUR[c], { c, f: l => l[0] + c + l[2] }),
    swap: (a, b) => gate('swap ' + a + b, 'swap', `swap ${COLOUR[a]} and ${COLOUR[b]}`, { a, b, f: perm({ [a]: b, [b]: a }) }),
    cyc: gate('cyc', 'cyc', 'red to yellow to blue to red', { ring: 'ryb', f: perm({ r: 'y', y: 'b', b: 'r' }) }),
    cyk: gate('cyk', 'cyc', 'red to blue to yellow to red', { ring: 'rby', f: perm({ r: 'b', b: 'y', y: 'r' }) }),
    hat: h => gate('hat ' + h, 'hat', 'put on a ' + HAT[h], { h, f: l => l[0] + l[1] + h }),
    be: k => gate('be ' + k, 'be', 'turn into a ' + KIND[k], { k, f: l => k + l[1] + l[2] }),
    to: x => gate('to ' + x, 'to', 'become a ' + describe(x), { x, f: () => x }),
    // look at one part of the critter: attr 0, 1, 2; keys that are not listed stay as they are
    by: (attr, map) => gate('by ' + attr + JSON.stringify(Object.entries(map).map(([k, g]) => [k, g.id])), 'by',
      Object.entries(map).map(([k, g]) => `${[KIND, COLOUR, HAT][attr][k]}: ${g.say}`).join('; '),
      { attr, map, f: l => (map[l[attr]] ? map[l[attr]].f(l) : l) }),
    seeColour: gate('seeColour', 'seeColour', 'keep only the colour', { m: 'π₁', f: l => 'e' + l[1] + '-' }),
    seeKind: gate('seeKind', 'seeKind', 'keep only the animal', { m: 'π₂', f: l => l[0] + 'w-' }),
    seeHat: gate('seeHat', 'seeHat', 'keep only the hat', { m: 'π₃', f: l => 'ew' + l[2] }),
    sleep: gate('sleep', 'sleep', 'everyone becomes the same sleepy egg', { m: '!', f: () => 'ew-' }),
    then: (...gs) => gate('(' + gs.map(g => g.id).join(' ; ') + ')', 'then', gs.map(g => g.say).join(', then '),
      { gs, f: l => gs.reduce((x, g) => g.f(x), l) }),
    // gates that see the whole train
    turn: gate('turn', 'turn', 'turn the train around', { m: 'rev', F: xs => [...xs].reverse() }),
    dropLast: gate('dropLast', 'dropLast', 'unhook the last wagon', { F: xs => xs.slice(0, -1) }),
    dropFirst: gate('dropFirst', 'dropFirst', 'unhook the first wagon', { F: xs => xs.slice(1) }),
    first: g => gate('first ' + g.id, 'first', 'first wagon only: ' + g.say, { g, F: xs => xs.map((x, i) => (i ? x : g.f(x))) }),
    last: g => gate('last ' + g.id, 'last', 'last wagon only: ' + g.say, { g, F: xs => xs.map((x, i) => (i < xs.length - 1 ? x : g.f(x))) }),
  };
  const hidden = g => ({ ...g, hidden: true });

  function describe(x) {
    if (x[0] === 'e') return `${COLOUR[x[1]]} egg` + (x[2] === '-' ? '' : ` with a ${HAT[x[2]]}`);
    return `${COLOUR[x[1]]} ${KIND[x[0]]}` + (x[2] === '-' ? '' : ` with a ${HAT[x[2]]}`);
  }
  const apply = (g, train) => (g.F ? g.F(train) : train.map(g.f));
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const train = x => (Array.isArray(x) ? x : [x]);

  // ---- Turning a level into a graph: nodes at (u, v), u along the journey and v across it.
  function build(L) {
    const nodes = [], edges = [], tests = [], slots = [];
    const node = (u, v, big) => nodes.push({ u, v, big: !!big }) - 1;
    // via bends the arrow in the notebook; path, if given, bends the bridge on the screen
    const edge = (a, b, via, g, at = 0.5, path = [via]) => {
      const e = { a, b, via, path, g: g || null, slot: null, at };
      if (g === null) { e.slot = slots.length; slots.push({ edge: edges.length }); }
      return edges.push(e) - 1;
    };
    // a road of n gates from node a to node z, running along v = side
    const road = (a, z, gs, side) => {
      const n = gs.length, A = nodes[a], Z = nodes[z];
      if (n === 1) return [edge(a, z, [(A.u + Z.u) / 2, 2 * side - (A.v + Z.v) / 2], gs[0])];
      const us = { 2: [0.5], 3: [0.32, 0.68], 4: [0.21, 0.5, 0.79] }[n];
      const mids = us.map(u => node(u, side));
      const all = [a, ...mids, z];
      return gs.map((g, i) => {
        const p = nodes[all[i]], q = nodes[all[i + 1]];
        const via = i === 0 ? [p.u + (q.u - p.u) * 0.2, side] : i === n - 1 ? [q.u - (q.u - p.u) * 0.2, side] : [(p.u + q.u) / 2, side];
        return edge(all[i], all[i + 1], via, g, n > 2 && i === 0 ? (n === 4 ? 0.8 : 0.66) : n > 2 && i === n - 1 ? (n === 4 ? 0.2 : 0.4) : 0.5);
      });
    };
    const xs = (L.A || []).map(train);
    const kind = L.lay || 'roads';
    let start = [], pick = null;

    if (kind === 'roads') {
      const a = node(0, 0.5, 1), z = node(1, 0.5, 1);
      const p = road(a, z, L.top, 0), q = road(a, z, L.bot, 1);
      tests.push({ xs, p, q, from: a, end: z });
      start = [{ node: a, xs }];
      if (L.pick) pick = { type: 'one', node: a, items: L.pick.map(x => [train(x), train(x)]) };
    }
    if (kind === 'couples') {
      const a = node(0, 0, 1), b = node(0, 1, 1), z = node(1, 0.5, 1);
      const side = (from, gs, v) => {
        if (gs.length === 1) return [edge(from, z, [0.72, v], gs[0], 0.45)];
        const m = node(0.5, v);
        return [edge(from, m, [0.25, v], gs[0]), edge(m, z, [0.92, v], gs[1], 0.45)];
      };
      tests.push({ xs: [], p: side(a, L.top, 0), q: side(b, L.bot, 1), from: a, from2: b, end: z });
      pick = { type: 'two', node: a, node2: b, items: L.pick.map(([x, y]) => [train(x), train(y)]) };
    }
    if (kind === 'guess') {
      const p = node(0.08, 0.5, 1);
      slots.push({ node: p });
      const n = L.see.length;
      L.see.forEach(([g, want], i) => {
        const v = n === 1 ? 0.5 : i / (n - 1), z = node(1, v, 1);
        const e = edge(p, z, [0.45, v], g, 0.6);
        tests.push({ slot: 0, p: [e], want: train(want), from: p, end: z });
      });
    }
    if (kind === 'into') { // W -> P with P -> A, P -> B, and the two direct roads
      // W on one side, P on the other, A and B between them, so that no two bridges meet except at an island
      const w = node(0, 0.5, 1), p = node(1, 0.5), a = node(0.5, 0, 1), b = node(0.5, 1, 1);
      const f = edge(w, a, [0.1, 0], L.f, 0.55, [[0.05, 0], [0.2, 0]]), g = edge(w, b, [0.1, 1], L.g, 0.55, [[0.05, 1], [0.2, 1]]);
      const u = edge(w, p, [0.5, 0.5], L.u), p1 = edge(p, a, [0.9, 0], L.p1, 0.55, [[0.95, 0], [0.8, 0]]), p2 = edge(p, b, [0.9, 1], L.p2, 0.55, [[0.95, 1], [0.8, 1]]);
      tests.push({ xs, p: [f], q: [u, p1], from: w, end: a }, { xs, p: [g], q: [u, p2], from: w, end: b });
      start = [{ node: w, xs }];
    }
    if (kind === 'outof') { // A -> S <- B, S -> C, and the two direct roads
      const a = node(0, 0, 1), b = node(0, 1, 1), s = node(0.27, 0.5), c = node(1, 0.5, 1);
      const i1 = edge(a, s, [0.12, 0.2], undefined), i2 = edge(b, s, [0.12, 0.8], undefined);
      let mid;
      if (L.u.length === 1) mid = [edge(s, c, [0.65, 0.5], L.u[0])];
      else { const m = node(0.58, 0.5); mid = [edge(s, m, [0.5, 0.5], L.u[0]), edge(m, c, [0.8, 0.5], L.u[1])]; }
      const f = edge(a, c, [0.72, -0.12], L.f, 0.5, [[0.6, 0], [0.96, 0]]), g = edge(b, c, [0.72, 1.12], L.g, 0.5, [[0.6, 1], [0.96, 1]]);
      const as = L.A.map(train), bs = L.B.map(train);
      tests.push({ xs: as, p: [f], q: [i1, ...mid], from: a, end: c }, { xs: bs, p: [g], q: [i2, ...mid], from: b, end: c });
      start = [{ node: a, xs: as }, { node: b, xs: bs }];
    }
    if (kind === 'ladder') {
      const A = [0, 0.5, 1].map(u => node(u, 0, 1)), B = [0, 0.5, 1].map(u => node(u, 1, 1));
      const t = L.row.map((g, i) => edge(A[i], A[i + 1], [0.25 + i / 2, 0], g, [0.5, 0.74]));
      const d = L.row.map((g, i) => edge(B[i], B[i + 1], [0.25 + i / 2, 1], g, [0.5, 0.74]));
      const r = L.rungs.map((g, i) => edge(A[i], B[i], [i / 2, 0.5], g, 0.58));
      tests.push({ xs, p: [t[0], r[1]], q: [r[0], d[0]], from: A[0], end: B[1] },
        { xs, p: [t[0], t[1], r[2]], q: [r[0], d[0], d[1]], from: A[0], end: B[2] });
      start = [{ node: A[0], xs }];
    }
    return { nodes, edges, tests, slots, start, pick, inTurn: kind === 'ladder', trains: [...xs].some(x => x.length > 1) };
  }

  const gateOf = (B, e, fill) => { const E = B.edges[e]; return E.slot === null ? E.g || G.id : fill[E.slot]; };
  // Follow a road. null means there is still a gap in it.
  function follow(B, path, x, fill) {
    for (const e of path) { const g = gateOf(B, e, fill); if (!g) return null; x = apply(g, x); }
    return x;
  }
  function check(B, t, fill, x, y) {
    if (t.slot !== undefined) x = fill[t.slot] && train(fill[t.slot]);
    if (!x) return null;
    const p = follow(B, t.p, x, fill), q = t.want || follow(B, t.q, y || x, fill);
    return p && q && same(p, q);
  }
  const works = (B, fill) => B.tests.every(t => (t.slot !== undefined ? check(B, t, fill) : t.xs.every(x => check(B, t, fill, x))));

  // Every way to fill the gaps, up to swapping identical tiles, and the ones that work.
  function solve(L) {
    const B = build(L);
    if (B.pick) {
      const good = B.pick.items.map(([x, y]) => check(B, B.tests[0], [], x, y));
      return { ways: 2 ** good.length, good };
    }
    const seen = new Map(), key = g => (typeof g === 'string' ? g : g.id);
    const go = (used, fill) => {
      if (fill.length === B.slots.length) { const k = fill.map(key).join(' | '); if (!seen.has(k)) seen.set(k, { used: [...used], ok: works(B, fill) }); return; }
      L.tray.forEach((g, i) => { if (!used.includes(i)) go([...used, i], [...fill, g]); });
    };
    go([], []);
    const all = [...seen.values()];
    return { ways: all.length, wins: all.filter(s => s.ok).map(s => s.used) };
  }

  const api = { G, hidden, KIND, COLOUR, HAT, describe, apply, same, train, build, gateOf, follow, check, works, solve };
  if (typeof module !== 'undefined') module.exports = api; else root.CT = api;
})(this);
