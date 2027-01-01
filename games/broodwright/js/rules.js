/* Broodwright rules engine: genetics, hex grid and deterministic battle rules.
   No DOM and no rendering: the same file runs in the page, in the tests and in the balance simulations. */
(function (root) {
'use strict';
const BW = root.BW = root.BW || {};

/* ---------- seeded random ---------- */
class RNG {
  constructor(seed) { this.s = (seed >>> 0) || 1; }
  next() { let t = (this.s = (this.s + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  int(n) { return Math.floor(this.next() * n); }
  pick(a) { return a[this.int(a.length)]; }
  chance(p) { return this.next() < p; }
  shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = this.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
}

/* ---------- genes ----------
   Six loci, two alleles each. Everywhere but the gland, both alleles show:
   two different alleles give both gifts at base strength, two alike ("true") give one gift at full strength.
   The gland is recessive: "dry" masks the others. */
const LOCI = ['frame', 'arms', 'hide', 'gait', 'temper', 'gland'];
const LOCUS = {
  frame:  { name: 'Frame',  alleles: ['slight', 'stout'] },
  arms:   { name: 'Arms',   alleles: ['horn', 'scythe', 'maul', 'fang'] },
  hide:   { name: 'Hide',   alleles: ['plate', 'quill', 'dapple'] },
  gait:   { name: 'Gait',   alleles: ['climb', 'leap', 'stride'] },
  temper: { name: 'Temper', alleles: ['bold', 'pack', 'steady'] },
  gland:  { name: 'Gland',  alleles: ['dry', 'ember', 'fume'] },
};
const GENE = {
  slight: { n: 'Slight', one: '', two: 'Light frame: 8 health, moves 5.' },
  stout:  { n: 'Stout',  one: '', two: 'Great frame: 16 health, moves 3, +1 damage.' },
  horn:   { n: 'Horn',   one: 'Charge: 3 damage, +1 for each hex closed on the target this turn (up to +2). Shoves it back after closing 2.', two: 'Charge: 4 damage, +1 for each hex closed on the target this turn (up to +3). Always shoves.' },
  scythe: { n: 'Scythe', one: 'Sweep: 3 damage to the target and to enemies on either side of it.', two: 'Sweep: 4 damage to the target and to enemies on either side of it.' },
  maul:   { n: 'Maul',   one: 'Crush: 4 damage. Breaks 1 armour for the rest of the battle.', two: 'Crush: 5 damage. Breaks 2 armour for the rest of the battle.' },
  fang:   { n: 'Fang',   one: 'Grip: 4 damage. The target cannot move on its next turn.', two: 'Grip: 5 damage. The target cannot move on its next turn, and the biter heals 2.' },
  plate:  { n: 'Plate',  one: 'Armour 1: every hit hurts 1 less.', two: 'Armour 2: every hit hurts 2 less.' },
  quill:  { n: 'Quill',  one: 'Melee attackers take 1 damage.', two: 'Melee attackers take 3 damage.' },
  dapple: { n: 'Dapple', one: 'Takes 1 less damage in scrub or on scree.', two: 'Takes 2 less damage in scrub or on scree, and breath cannot reach it there.' },
  climb:  { n: 'Climb',  one: 'Scales any cliff.', two: 'Scales any cliff at no extra cost, and deals +1 damage from above.' },
  leap:   { n: 'Leap',   one: 'Leaps over beasts and chasms.', two: 'Leaps over beasts and chasms. Enemies cannot pin it. +1 move.' },
  stride: { n: 'Stride', one: '+1 move.', two: '+2 move.' },
  bold:   { n: 'Bold',   one: '+1 damage at half health or less.', two: '+3 damage at half health or less.' },
  pack:   { n: 'Pack',   one: '+1 damage if a friend is next to the target.', two: '+2 damage if a friend is next to the target.' },
  steady: { n: 'Steady', one: 'Strikes back for 2 when hit in melee.', two: 'Strikes back for 4 when hit in melee. Cannot be shoved or gripped.' },
  dry:    { n: 'Dry',    one: '', two: 'No breath.' },
  ember:  { n: 'Ember',  one: 'Carried, not shown.', two: 'Ember breath: 4 damage along a line of 3 hexes, ignoring armour. Ready every other round.' },
  fume:   { n: 'Fume',   one: 'Carried, not shown.', two: 'Fume breath: 2 damage in a cloud, range 3, ignoring armour. Those caught move 2 less next turn. Ready every other round.' },
};
/* Ember with fume: both glands work and mix. */
const FIREDAMP = 'Firedamp: 4 damage in a burst, range 3, ignoring armour. It harms friends too. Ready every other round.';

function has(g, locus, allele) { return (g[locus][0] === allele ? 1 : 0) + (g[locus][1] === allele ? 1 : 0); }
function isTrue(g, locus) { return g[locus][0] === g[locus][1]; }
function breathOf(g) {
  const a = g.gland; if (a[0] === 'dry' || a[1] === 'dry') return null;
  return a[0] !== a[1] ? 'damp' : a[0];
}
function genome(spec) { /* 'slight/stout horn/horn plate/quill climb/leap bold/pack dry/ember' */
  const g = {}; spec.trim().split(/\s+/).forEach((p, i) => { const q = p.split('/'); g[LOCI[i]] = [q[0], q[1] || q[0]].sort(byAllele(LOCI[i])); }); return g;
}
function byAllele(locus) { const o = LOCUS[locus].alleles; return (a, b) => o.indexOf(a) - o.indexOf(b); }
function randomGenome(rng, glandP) {
  const g = {}; for (const l of LOCI) { const A = LOCUS[l].alleles;
    g[l] = l === 'gland' ? [0, 1].map(() => rng.chance(glandP == null ? .25 : glandP) ? rng.pick(['ember', 'fume']) : 'dry').sort(byAllele(l)) : [rng.pick(A), rng.pick(A)].sort(byAllele(l)); }
  return g;
}
function stats(g, frail) {
  const st = has(g, 'frame', 'stout'), s = {};
  s.weight = st; s.hp = [8, 12, 16][st] - (frail || 0); s.move = [5, 4, 3][st] + has(g, 'gait', 'stride') + (has(g, 'gait', 'leap') === 2 ? 1 : 0);
  s.power = st === 2 ? 1 : 0; s.armour = has(g, 'hide', 'plate'); s.quill = [0, 1, 3][has(g, 'hide', 'quill')]; s.dapple = has(g, 'hide', 'dapple');
  s.climb = has(g, 'gait', 'climb'); s.leap = has(g, 'gait', 'leap'); s.bold = [0, 1, 3][has(g, 'temper', 'bold')]; s.pack = has(g, 'temper', 'pack');
  s.steady = has(g, 'temper', 'steady'); s.breath = breathOf(g);
  s.arms = {}; for (const a of LOCUS.arms.alleles) { const n = has(g, 'arms', a); if (n) s.arms[a] = n; }
  return s;
}
/* A rough worth used by the AI houses, the Tally and the battle evaluator. */
function worth(g, frail) {
  const s = stats(g, frail); let w = s.hp * .55 + s.move * .7 + s.power * 2 + s.armour * 2 + s.quill + s.dapple * .6 + s.climb * .4 + s.leap * .7 + s.bold * .7 + s.pack + s.steady * 1.4;
  for (const a in s.arms) w += s.arms[a] === 2 ? 2.2 : 1.1; if (s.breath) w += 4; return w;
}
/* ---------- pedigree: Wright's kinship, computed exactly on the recorded ancestry ---------- */
function kinship(a, b, book, memo) {
  if (a == null || b == null) return 0; memo = memo || new Map();
  const k = a < b ? a + ':' + b : b + ':' + a; if (memo.has(k)) return memo.get(k);
  let r; if (a === b) { const p = book[a]; r = .5 * (1 + (p && p.sire != null ? kinship(p.sire, p.dam, book, memo) : 0)); }
  else { const y = a > b ? a : b, o = a > b ? b : a, p = book[y]; r = !p || p.sire == null ? 0 : .5 * (kinship(p.sire, o, book, memo) + kinship(p.dam, o, book, memo)); }
  memo.set(k, r); return r;
}
/* offspring's inbreeding coefficient is its parents' kinship; each eighth costs one health */
function frailty(a, b, book) { return Math.min(5, Math.round(kinship(a, b, book) * 8)); }

function cross(rng, ga, gb, mutate) {
  const g = {}; let mut = null;
  for (const l of LOCI) { const p = [rng.pick(ga[l]), rng.pick(gb[l])];
    if (rng.chance(mutate == null ? .015 : mutate)) { const i = rng.int(2), n = rng.pick(LOCUS[l].alleles); if (n !== p[i]) { p[i] = n; mut = n; } }
    g[l] = p.sort(byAllele(l)); }
  return { genome: g, mutation: mut };
}
/* exact odds for one locus: [[pairKey, probability]] */
function odds(ga, gb, locus) {
  const m = {}; for (const x of ga[locus]) for (const y of gb[locus]) { const k = [x, y].sort(byAllele(locus)).join('/'); m[k] = (m[k] || 0) + .25; }
  return Object.entries(m).sort((a, b) => b[1] - a[1]);
}

/* ---------- hex grid: pointy-top, odd-r offset ---------- */
const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]]; /* axial */
const toAx = (c, r) => [c - ((r - (r & 1)) >> 1), r];
const toOff = (q, r) => [q + ((r - (r & 1)) >> 1), r];
const TERRAIN = {
  ground: { n: 'Open ground', cost: 1 }, scrub: { n: 'Thorn scrub', cost: 1, cover: 1, d: 'Hits on a beast here do 1 less damage.' },
  scree: { n: 'Scree', cost: 2, d: 'Costs 2 to enter.' }, water: { n: 'Shallows', cost: 2, d: 'Costs 2 to enter. Ember does 2 less here.' },
  chasm: { n: 'Chasm', cost: 99, d: 'Only leapers cross. A beast shoved in is lost.' }, pillar: { n: 'Rock pillar', cost: 99, d: 'Blocks movement and breath.' },
};
class Board {
  constructor(w, h) { this.w = w; this.h = h; this.n = w * h; this.ter = new Array(this.n).fill('ground'); this.hgt = new Array(this.n).fill(0); this.build(); }
  build() {
    const { w, h, n } = this; this.nb = new Array(n); this.ax = new Array(n);
    for (let i = 0; i < n; i++) this.ax[i] = toAx(i % w, (i / w) | 0);
    for (let i = 0; i < n; i++) { const [q, r] = this.ax[i]; this.nb[i] = DIRS.map(d => this.at(q + d[0], r + d[1])); }
    this.dist = new Uint8Array(n * n);
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const A = this.ax[a], B = this.ax[b], dq = A[0] - B[0], dr = A[1] - B[1]; this.dist[a * n + b] = (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; }
  }
  at(q, r) { const [c, rr] = toOff(q, r); return c < 0 || rr < 0 || c >= this.w || rr >= this.h ? -1 : rr * this.w + c; }
  d(a, b) { return this.dist[a * this.n + b]; }
  /* direction index from a to b when b is on a straight line from a, else -1 */
  line(a, b) { const A = this.ax[a], B = this.ax[b], k = this.d(a, b); if (!k) return -1; for (let i = 0; i < 6; i++) if (A[0] + DIRS[i][0] * k === B[0] && A[1] + DIRS[i][1] * k === B[1]) return i; return -1; }
  step(a, dir, k) { const A = this.ax[a]; return this.at(A[0] + DIRS[dir][0] * k, A[1] + DIRS[dir][1] * k); }
}

/* ---------- battle state ----------
   units: {id,side,g,s,hp,max,arm,pos,acted,slow,gripped,cd,brace,dead,kind,tether,name} */
const ROUNDS = 12;
function makeUnit(o) {
  const s = o.s || stats(o.g, o.frail); const max = s.hp;
  return { id: o.id, name: o.name, side: o.side, g: o.g, s, max, hp: o.hp == null ? max : Math.min(max, o.hp), arm: s.armour, pos: o.pos == null ? -1 : o.pos, acted: false, walked: false, home: -1, slow: 0, gripped: 0, cd: 0, brace: 0, dead: false, kind: o.kind || 'beast', tether: o.tether == null ? -1 : o.tether, hollow: !!o.hollow, ally: o.ally || null, w: o.w || worth(o.g, o.frail) };
}
/* The Gleaners' machine-bodied overseer. */
function tallyman(id, side, name, hp) {
  const g = genome('stout/stout scythe/maul plate/plate climb/climb steady/steady dry/dry');
  const s = stats(g, 0); s.hp = hp || 18; s.move = 3; s.power = 0; s.armour = 1; s.steady = 0; s.noshove = 1; s.breath = 'lance'; s.weight = 3; s.climb = 1;
  return makeUnit({ id, side, name, g, s, kind: 'tallyman', w: 20 });
}
class Battle {
  constructor(board, units, opts) {
    this.b = board; this.u = units; this.round = 1; this.side = (opts && opts.first) || 0; this.first = this.side; this.over = null; this.opts = opts || {}; this.maxRounds = this.opts.rounds || ROUNDS;
    this.occ = new Int16Array(board.n).fill(-1); this.smoke = null; units.forEach((u, i) => { if (!u.dead && u.pos >= 0) this.occ[u.pos] = i; });
    /* a side that fields nobody has already lost; a side with nobody ready lets the other begin */
    this.check(() => {}); if (!this.over && !this.ready(this.side).length) this.side = 1 - this.side;
  }
  clone() {
    const c = Object.create(Battle.prototype); c.b = this.b; c.round = this.round; c.side = this.side; c.first = this.first; c.over = this.over; c.opts = this.opts; c.maxRounds = this.maxRounds; c.occ = this.occ.slice();
    c.u = this.u.map(u => ({ id: u.id, name: u.name, side: u.side, g: u.g, s: u.s, max: u.max, hp: u.hp, arm: u.arm, pos: u.pos, acted: u.acted, walked: u.walked, home: u.home, slow: u.slow, gripped: u.gripped, cd: u.cd, brace: u.brace, dead: u.dead, kind: u.kind, tether: u.tether, hollow: u.hollow, ally: u.ally, w: u.w })); return c;
  }
  alive(side) { return this.u.filter(u => !u.dead && u.side === side); }
  ready(side) { const a = []; for (let i = 0; i < this.u.length; i++) { const u = this.u[i]; if (!u.dead && u.side === side && !u.acted) a.push(i); } return a; }
  unitAt(h) { const i = this.occ[h]; return i < 0 ? null : this.u[i]; }

  moveOf(u) { return u.gripped || u.walked || u.acted ? 0 : Math.max(1, u.s.move - (u.slow ? 2 : 0)); }
  pinned(side, h) { const nb = this.b.nb[h]; for (let k = 0; k < 6; k++) { const j = nb[k]; if (j >= 0 && this.occ[j] >= 0 && this.u[this.occ[j]].side !== side) return true; } return false; }
  /* Dijkstra over hexes. Entering a hex beside an enemy ends the move, unless the beast is a true leaper. */
  reach(ui) {
    const u = this.u[ui], b = this.b, max = this.moveOf(u), cost = new Map([[u.pos, 0]]), from = new Map(), out = new Map([[u.pos, 0]]); if (!max) return { out, from };
    const buckets = Array.from({ length: max + 1 }, () => []); buckets[0].push(u.pos); const trueLeap = u.s.leap === 2;
    for (let c = 0; c <= max; c++) for (let qi = 0; qi < buckets[c].length; qi++) {
      const h = buckets[c][qi]; if (cost.get(h) !== c) continue;
      if (h !== u.pos && !trueLeap && this.occ[h] < 0 && this.pinned(u.side, h)) continue;
      for (const n of b.nb[h]) { if (n < 0) continue;
        const t = b.ter[n]; if (t === 'pillar') continue; if (t === 'chasm' && !u.s.leap) continue;
        const o = this.occ[n]; if (o >= 0 && this.u[o].side !== u.side && !u.s.leap) continue;
        const up = b.hgt[n] - b.hgt[h]; if (Math.abs(up) > 1 && !u.s.climb && !(u.s.leap && up < 0)) continue;
        let k = t === 'chasm' ? 1 : TERRAIN[t].cost; if (u.s.leap === 2) k = 1; if (up > 0 && u.s.climb !== 2) k += Math.min(up, 2); const nc = c + k;
        if (nc > max || (cost.has(n) && cost.get(n) <= nc)) continue; cost.set(n, nc); from.set(n, h); buckets[nc].push(n);
        if (o < 0 && t !== 'chasm') out.set(n, nc); }
    }
    return { out, from };
  }
  path(from, start, end) { const p = [end]; let h = end, g = 0; while (h !== start && g++ < 60) { h = from.get(h); if (h == null) return [start, end]; p.push(h); } return p.reverse(); }

  /* ---- damage ---- */
  cover(t, src) { const ter = this.b.ter[t.pos]; let c = ter === 'scrub' ? 1 : 0; if (ter === 'scrub' || ter === 'scree') c += t.s.dapple; return c; }
  friendNear(u, t) { const nb = this.b.nb[t.pos]; for (let k = 0; k < 6; k++) { const o = nb[k] >= 0 ? this.occ[nb[k]] : -1; if (o >= 0) { const f = this.u[o]; if (f.side === u.side && f !== u && !f.dead) return true; } } return false; }
  hit(u, t, base, at) {
    const dh = this.b.hgt[at] - this.b.hgt[t.pos]; let d = base + u.s.power; if (dh > 0) d += 1 + (u.s.climb === 2 ? 1 : 0); else if (dh < 0) d -= 1;
    if (u.s.bold && u.hp * 2 <= u.max) d += u.s.bold; if (u.s.pack && this.friendNear(u, t)) d += u.s.pack; d -= t.arm + this.cover(t) + (t.brace ? 2 : 0); return Math.max(1, d);
  }
  breathHit(t, base, kind) { let d = base - (t.brace ? 1 : 0); if (kind === 'ember' && this.b.ter[t.pos] === 'water') d -= 2; return Math.max(1, d); }
  clear(a, b) { /* pillars block breath */
    const B = this.b, n = B.d(a, b), A = B.ax[a], Z = B.ax[b]; for (let i = 1; i < n; i++) { const t = i / n, q = A[0] + (Z[0] - A[0]) * t + 1e-6, r = A[1] + (Z[1] - A[1]) * t + 2e-6, s = -q - r; let rq = Math.round(q), rr = Math.round(r), rs = Math.round(s); const dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs - s); if (dq > dr && dq > ds) rq = -rr - rs; else if (dr > ds) rr = -rq - rs; const h = B.at(rq, rr); if (h >= 0 && B.ter[h] === 'pillar') return false; } return true;
  }
  /* every attack a beast could make from hex `at`, as {kind, target(hex)} */
  attacks(ui, at) {
    const u = this.u[ui], b = this.b, res = []; for (const n of b.nb[at]) { if (n < 0) continue; const o = this.occ[n]; if (o < 0 || this.u[o].side === u.side) continue; if (Math.abs(b.hgt[n] - b.hgt[at]) > 2) continue; for (const a in u.s.arms) res.push({ kind: a, target: n }); }
    if (u.s.breath && !u.cd) {
      if (u.s.breath === 'ember' || u.s.breath === 'lance') { const len = u.s.breath === 'lance' ? 4 : 3; for (let d = 0; d < 6; d++) { const h = b.step(at, d, 1); if (h < 0) continue; const hexes = this.rayHexes(at, d, len); if (hexes.some(x => this.foeIn(x, u, true))) res.push({ kind: u.s.breath, target: h }); } }
      else for (let h = 0; h < b.n; h++) { if (b.d(at, h) > 3 || h === at || b.ter[h] === 'pillar') continue; if (!this.foeIn(h, u, true) && !b.nb[h].some(x => x >= 0 && this.foeIn(x, u, true))) continue; if (this.clear(at, h)) res.push({ kind: u.s.breath, target: h }); }
    } return res;
  }
  foeIn(h, u, breath) { const o = this.occ[h]; if (o < 0) return false; const t = this.u[o]; return t.side !== u.side && !(breath && this.hidden(t)); }
  hidden(t) { const ter = this.b.ter[t.pos]; return t.s.dapple === 2 && (ter === 'scrub' || ter === 'scree'); }
  rayHexes(at, dir, len) { const r = []; for (let k = 1; k <= len; k++) { const h = this.b.step(at, dir, k); if (h < 0 || this.b.ter[h] === 'pillar') break; r.push(h); } return r; }
  /* hexes an attack touches, for previews */
  area(ui, at, atk) {
    const b = this.b; if (atk.kind === 'ember' || atk.kind === 'lance') return this.rayHexes(at, b.line(at, atk.target), atk.kind === 'lance' ? 4 : 3);
    if (atk.kind === 'fume' || atk.kind === 'damp') return [atk.target, ...b.nb[atk.target].filter(x => x >= 0 && b.ter[x] !== 'pillar')];
    if (atk.kind === 'scythe') { const d = b.nb[at].indexOf(atk.target); return [atk.target, b.nb[at][(d + 1) % 6], b.nb[at][(d + 5) % 6]].filter(x => x >= 0); } return [atk.target];
  }
  charge(u, start, at, target) { const c = this.b.d(start, target) - this.b.d(at, target); return Math.max(0, c); }

  /* ---- acting ----
     action: {unit, path:[hex...] or to, atk:{kind,target}|null, brace:bool}. Returns an event log; mutates state. */
  act(a, quiet) {
    const u = this.u[a.unit], log = quiet ? null : [], ev = e => { if (log) log.push(e); }, from = u.pos, start = u.walked ? u.home : u.pos, to = a.to == null ? u.pos : a.to; u.brace = 0;
    if (to !== from) { this.occ[start] = -1; u.pos = to; this.occ[to] = a.unit; ev({ t: 'move', u: a.unit, path: a.path || [from, to] }); }
    if (a.atk) this.strike(a.unit, start, a.atk, ev); else if (!u.dead) { u.brace = 1; ev({ t: 'brace', u: a.unit }); }
    u.acted = true; u.slow = 0; u.gripped = 0;
    this.check(ev); if (!this.over) this.pass(ev); return log;
  }
  /* ---- whole-side turns (opts.phases) ----
     A beast may walk once and then strike once, and others may act in between. Nothing is hidden or random, so a caller can
     keep clones and rewind freely until endTurn. A beast that has not struck by then braces. */
  walk(ui, to, path) { const u = this.u[ui], from = u.pos; if (u.walked || u.acted || this.occ[to] >= 0 || !this.reach(ui).out.has(to)) return null; this.occ[from] = -1; u.home = from; u.walked = true; u.pos = to; this.occ[to] = ui; return [{ t: 'move', u: ui, path: path || [from, to] }]; }
  endTurn() {
    const log = []; if (this.over) return log; for (const u of this.u) if (!u.dead && u.side === this.side) { if (!u.acted) u.brace = 1; u.acted = true; u.slow = u.gripped = 0; u.walked = false; u.home = -1; }
    this.side = 1 - this.side; if (this.side === this.first) { this.round++; log.push({ t: 'round', n: this.round }); if (this.round > this.maxRounds) { this.over = { winner: this.opts.holder == null ? 1 : this.opts.holder, why: 'dusk' }; log.push({ t: 'end' }); return log; } }
    for (const u of this.u) if (!u.dead && u.side === this.side) { u.acted = u.walked = false; u.home = -1; u.brace = 0; if (u.cd) u.cd--; } return log;
  }
  hurt(ti, d, ev, src, kind) {
    const t = this.u[ti]; if (t.dead) return; t.hp -= d; ev({ t: 'hurt', u: ti, d, hp: Math.max(0, t.hp), src, kind }); if (t.hp <= 0) this.kill(ti, ev);
  }
  kill(ti, ev, fell) {
    const t = this.u[ti]; if (t.dead) return; t.dead = true; t.hp = 0; if (this.occ[t.pos] === ti) this.occ[t.pos] = -1; ev({ t: 'die', u: ti, fell: !!fell });
    if (t.kind === 'tallyman') for (let i = 0; i < this.u.length; i++) if (!this.u[i].dead && this.u[i].tether === t.id) { ev({ t: 'sever', u: i }); this.kill(i, ev); }
  }
  strike(ui, start, atk, ev) {
    const u = this.u[ui], at = u.pos, b = this.b, kind = atk.kind;
    if (kind === 'ember' || kind === 'lance' || kind === 'fume' || kind === 'damp') {
      const hexes = this.area(ui, at, atk), base = { ember: 4, lance: 4, fume: 2, damp: 4 }[kind]; u.cd = 2; ev({ t: 'breath', u: ui, kind, target: atk.target, hexes });
      for (const h of hexes) { const o = this.occ[h]; if (o < 0) continue; const t = this.u[o]; if (kind !== 'damp' && t.side === u.side) continue; if (t === u || this.hidden(t)) continue; const d = this.breathHit(t, base, kind); if (kind === 'fume') t.slow = 1; this.hurt(o, d, ev, ui, kind); } return;
    }
    const ti = this.occ[atk.target]; if (ti < 0) return; const t = this.u[ti], n = u.s.arms[kind]; ev({ t: 'strike', u: ui, kind, target: ti, at: atk.target });
    if (kind === 'scythe') { for (const h of this.area(ui, at, atk)) { const o = this.occ[h]; if (o >= 0 && this.u[o].side !== u.side && Math.abs(b.hgt[h] - b.hgt[at]) <= 2) this.hurt(o, this.hit(u, this.u[o], n + 2, at), ev, ui, kind); } }
    else if (kind === 'horn') {
      const c = this.charge(u, start, at, atk.target); this.hurt(ti, this.hit(u, t, n + 2 + Math.min(c, n + 1), at), ev, ui, kind);
      if (!t.dead && (c >= 2 || n === 2) && t.s.steady !== 2 && !t.s.noshove && t.s.weight <= u.s.weight + 1) { const d = b.nb[at].indexOf(atk.target), to = b.step(atk.target, d, 1);
        if (to < 0 || b.ter[to] === 'pillar' || this.occ[to] >= 0 || b.hgt[to] - b.hgt[t.pos] > 0) { ev({ t: 'slam', u: ti }); this.hurt(ti, 1, ev, ui, 'slam'); if (to >= 0 && this.occ[to] >= 0 && this.u[this.occ[to]].side !== u.side) this.hurt(this.occ[to], 1, ev, ui, 'slam'); }
        else { this.occ[t.pos] = -1; const was = t.pos; t.pos = to; ev({ t: 'shove', u: ti, from: was, to }); if (b.ter[to] === 'chasm') this.kill(ti, ev, true); else { this.occ[to] = ti; const drop = b.hgt[was] - b.hgt[to]; if (drop > 0) this.hurt(ti, drop, ev, ui, 'fall'); } } }
    } else if (kind === 'maul') { this.hurt(ti, this.hit(u, t, n + 3, at), ev, ui, kind); if (!t.dead && t.arm) { t.arm = Math.max(0, t.arm - n); ev({ t: 'crack', u: ti, arm: t.arm }); } }
    else if (kind === 'fang') { this.hurt(ti, this.hit(u, t, n + 3, at), ev, ui, kind); if (!t.dead && t.s.steady !== 2) { t.gripped = 1; ev({ t: 'grip', u: ti }); } if (n === 2 && u.hp < u.max) { u.hp = Math.min(u.max, u.hp + 2); ev({ t: 'heal', u: ui, hp: u.hp }); } }
    /* reprisals: quills, then a steady beast strikes back if it still stands beside the attacker */
    if (t.s.quill) this.hurt(ui, t.s.quill, ev, ti, 'quill');
    if (!u.dead && !t.dead && t.s.steady && b.d(t.pos, u.pos) === 1) { ev({ t: 'riposte', u: ti, target: ui }); this.hurt(ui, Math.max(1, t.s.steady * 2 - u.arm), ev, ti, 'riposte'); }
  }
  check(ev) {
    const a = [0, 0]; let tallymen = 0; for (const u of this.u) if (!u.dead) { a[u.side]++; if (u.kind === 'tallyman') tallymen++; }
    if (!a[0] || !a[1]) { this.over = { winner: a[0] ? 0 : 1, why: 'field' }; ev({ t: 'end' }); }
  }
  pass(ev) {
    if (this.opts.phases) return;
    const other = 1 - this.side; if (this.ready(other).length) { this.side = other; return; } if (this.ready(this.side).length) return;
    this.round++; if (this.round > this.maxRounds) { this.over = { winner: this.opts.holder == null ? 1 : this.opts.holder, why: 'dusk' }; ev({ t: 'end' }); return; }
    for (const u of this.u) { u.acted = false; if (u.cd) u.cd--; } this.first = 1 - this.first; this.side = this.ready(this.first).length ? this.first : 1 - this.first; ev({ t: 'round', n: this.round });
  }
  /* Predicted result of an action without changing anything. */
  preview(a) { const c = this.clone(); const before = this.u.map(u => u.hp); const log = c.act(a); return { log, units: c.u, loss: c.u.map((u, i) => before[i] - u.hp), dead: c.u.map((u, i) => u.dead && !this.u[i].dead) }; }
}

/* ---------- battlefields ---------- */
/* Each style shapes height and terrain; deployment rows stay clear. Side 0 enters from the left. */
function makeBoard(style, seed) {
  const W = 12, H = 9, rng = new RNG(seed * 7919 + 13), b = new Board(W, H), N = (c, r) => r * W + c, mid = (W - 1) / 2;
  const blob = (c, r, rad, f) => { const o = N(c, r); for (let i = 0; i < b.n; i++) if (b.d(o, i) <= rad) f(i, b.d(o, i)); };
  const scatter = (k, t, pred) => { let g = 0; while (k > 0 && g++ < 400) { const i = rng.int(b.n), c = i % W; if (c < 2 || c > W - 3 || b.ter[i] !== 'ground' || (pred && !pred(i))) continue; b.ter[i] = t; k--; } };
  const S = {
    ridge() { const x = 5 + rng.int(2); for (let r = 0; r < H; r++) { const c = x + Math.round(Math.sin(r * .9 + rng.s % 7) * .9); b.hgt[N(c, r)] = 2; b.hgt[N(c + 1, r)] = Math.max(1, b.hgt[N(c + 1, r)]); b.hgt[N(c - 1, r)] = Math.max(1, b.hgt[N(c - 1, r)]); } const g = 1 + rng.int(7); for (let c = x - 2; c <= x + 3; c++) b.hgt[N(c, g)] = Math.min(1, b.hgt[N(c, g)]); scatter(7, 'scrub'); scatter(5, 'scree'); },
    chasm() { let c = 5 + rng.int(2); const gaps = [1 + rng.int(2), 6 + rng.int(2)]; for (let r = 0; r < H; r++) { if (!gaps.includes(r)) { b.ter[N(c, r)] = 'chasm'; if (rng.chance(.35)) b.ter[N(c + 1, r)] = 'chasm'; } c = Math.max(4, Math.min(7, c + rng.int(3) - 1)); } blob(3, rng.pick([2, 6]), 1, i => { b.hgt[i] = 1; }); blob(9, rng.pick([2, 6]), 1, i => { b.hgt[i] = 1; }); scatter(8, 'scrub'); scatter(3, 'pillar'); },
    ford() { for (let r = 0; r < H; r++) { const c = Math.round(mid + Math.sin(r * .7 + seed) * 1.2); for (const k of [-1, 0, 1]) b.ter[N(c + k, r)] = 'water'; } blob(3, 4, 1, i => { b.hgt[i] = 1; }); blob(8, rng.pick([1, 7]), 1, i => { b.hgt[i] = 1; b.ter[i] = 'ground'; }); scatter(9, 'scrub'); scatter(3, 'pillar'); },
    pillars() { scatter(11, 'pillar'); scatter(6, 'scrub'); scatter(6, 'scree'); blob(5 + rng.int(2), 2 + rng.int(5), 1, (i, d) => { if (b.ter[i] === 'pillar') b.ter[i] = 'ground'; b.hgt[i] = d ? 1 : 2; }); },
    terraces() { for (let i = 0; i < b.n; i++) { const c = i % W, r = (i / W) | 0; const v = c + Math.sin(r * .8 + seed) * 1.1; b.hgt[i] = v > 8.2 ? 2 : v > 5 ? 1 : 0; } scatter(8, 'scrub'); scatter(5, 'scree'); scatter(2, 'pillar'); },
    bowl() { for (let i = 0; i < b.n; i++) { const c = i % W, r = (i / W) | 0; if (c > 2 && c < W - 3 && (r < 2 || r > H - 3)) b.hgt[i] = r === 0 || r === H - 1 ? 2 : 1; } scatter(9, 'scrub'); scatter(4, 'pillar'); scatter(5, 'scree'); blob(5 + rng.int(2), 4, 1, i => { if (rng.chance(.6)) b.ter[i] = 'water'; }); },
    hold() { for (let r = 0; r < H; r++) { b.hgt[N(3, r)] = 1; b.hgt[N(2, r)] = 1; b.hgt[N(1, r)] = 1; b.hgt[N(0, r)] = 1; } for (const r of [0, 2, 6, 8]) { b.hgt[N(3, r)] = 2; } for (const r of [1, 7]) b.ter[N(4, r)] = 'chasm'; scatter(9, 'scrub'); scatter(6, 'scree'); scatter(4, 'pillar'); },
  };
  (S[style] || S.ridge)(); for (let i = 0; i < b.n; i++) { if (b.ter[i] === 'pillar' || b.ter[i] === 'chasm') { const c = i % W; if (c < 2 || c > W - 3) b.ter[i] = 'ground'; } if (b.ter[i] === 'chasm') b.hgt[i] = 0; } b.style = style; b.seed = seed;
  /* every walker must be able to cross from left to right */
  const seen = new Set([N(0, 4)]), q = [N(0, 4)]; while (q.length) { const h = q.pop(); for (const n of b.nb[h]) if (n >= 0 && !seen.has(n) && TERRAIN[b.ter[n]].cost < 99 && Math.abs(b.hgt[n] - b.hgt[h]) <= 1) { seen.add(n); q.push(n); } }
  for (let i = 0; i < b.n; i++) { const c = i % W; if ((c < 2 || c > W - 3) && !seen.has(i)) return seed > 1e6 ? b : makeBoard(style, seed + 1009); }
  return b;
}
/* deployment hexes, best-first from the middle row */
function zone(b, side) { const r = []; for (let i = 0; i < b.n; i++) { const c = i % b.w; if ((side === 0 ? c < 2 : c > b.w - 3) && TERRAIN[b.ter[i]].cost < 99) r.push(i); } return r; }
function deploy(b, units, side) {
  const z = zone(b, side), front = side === 0 ? 1 : b.w - 2, used = new Set(units.filter(u => u.side !== side && u.pos >= 0).map(u => u.pos));
  const list = units.filter(u => u.side === side).sort((x, y) => (y.s.armour * 2 + y.s.steady * 2 + y.max / 6 - (y.s.breath ? 6 : 0)) - (x.s.armour * 2 + x.s.steady * 2 + x.max / 6 - (x.s.breath ? 6 : 0)));
  const cells = z.slice().sort((p, q) => (Math.abs(p % b.w - front) * 2.6 + Math.abs(((p / b.w) | 0) - 4)) - (Math.abs(q % b.w - front) * 2.6 + Math.abs(((q / b.w) | 0) - 4)));
  for (const u of list) { const h = cells.find(x => !used.has(x)); u.pos = h; used.add(h); }
}

Object.assign(BW, { RNG, LOCI, LOCUS, GENE, FIREDAMP, TERRAIN, DIRS, Board, Battle, has, isTrue, breathOf, genome, randomGenome, stats, worth, kinship, frailty, cross, odds, byAllele, makeUnit, tallyman, makeBoard, zone, deploy });
if (typeof module !== 'undefined') module.exports = BW;
})(typeof globalThis !== 'undefined' ? globalThis : this);
