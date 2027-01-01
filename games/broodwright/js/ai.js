/* Broodwright battle AI. It plays by exactly the rules the player sees: it lists every legal action,
   scores the position each one leads to, and at the higher settings checks the best reply to its favourites. */
(function (root) {
'use strict';
const BW = root.BW;
/* level 0 careless, 1 sound, 2 looks one reply ahead */
function value(u) { return u.dead ? 0 : u.w * (.38 + .62 * u.hp / u.max); }
function evaluate(s, side, push) {
  if (s.over) { let m = 0; for (const u of s.u) m += (u.side === side ? 1 : -1) * value(u); return (s.over.winner === side ? 1000 : -1000) + m; }
  let v = 0; const mine = [], foe = []; for (const u of s.u) if (!u.dead) (u.side === side ? mine : foe).push(u);
  for (const u of mine) {
    v += value(u); let d = 99; for (const f of foe) { const k = s.b.d(u.pos, f.pos); if (k < d) d = k; }
    v -= d * push; v += s.b.hgt[u.pos] * .35; if (s.b.ter[u.pos] === 'scrub') v += .3 + u.s.dapple * .2; if (u.brace) v += .35; if (u.gripped) v -= .8; if (u.slow) v -= .5; v += (u.arm - u.s.armour) * 1.1; if (u.cd) v -= .3;
    if (u.s.breath && u.s.breath !== 'lance' && d < 2) v -= .6;
  }
  for (const u of foe) { v -= value(u); v -= s.b.hgt[u.pos] * .2; if (u.gripped) v += .8; if (u.slow) v += .5; v -= (u.arm - u.s.armour) * 1.1; if (u.kind === 'tallyman') v += (u.max - u.hp) * .5; }
  return v;
}
function options(s, ui, attacksOnly) {
  const { out } = s.reach(ui), res = []; for (const to of out.keys()) { for (const atk of s.attacks(ui, to)) res.push({ unit: ui, to, atk }); if (!attacksOnly) res.push({ unit: ui, to, atk: null }); } return res;
}
function score(s, a, side, push) { const c = s.clone(); c.act(a, true); return [evaluate(c, side, push), c]; }
function bestReply(c, side, push) { /* the opponent's best immediate attack, as loss for `side` */
  const foe = 1 - side; if (c.over || c.side !== foe) return evaluate(c, side, push); let worst = evaluate(c, side, push);
  for (const ui of c.ready(foe)) for (const a of options(c, ui, true)) { const v = score(c, a, side, push)[0]; if (v < worst) worst = v; } return worst;
}
function choose(s, level, rng) {
  const side = s.side, holder = s.opts.holder === side, push = holder ? (s.opts.passive ? .1 : .3) : .55 + Math.max(0, s.round - 5) * .12, all = [];
  for (const ui of s.ready(side)) for (const a of options(s, ui)) { const [v] = score(s, a, side, push); all.push({ a, v: v + (level === 0 ? rng.next() * 3.2 : 0) }); }
  all.sort((x, y) => y.v - x.v); let best = all[0];
  if (level >= 2 && all.length > 1 && !s.over) {
    /* keep variety: the strongest few overall and the strongest for each beast */
    const keep = all.slice(0, 7), seen = new Map(); for (const o of all) { const n = seen.get(o.a.unit) || 0; if (n < 2) { seen.set(o.a.unit, n + 1); if (!keep.includes(o)) keep.push(o); } }
    let bv = -1e9; for (const o of keep) { const c = score(s, o.a, side, push)[1], v = bestReply(c, side, push) * .75 + o.v * .25; if (v > bv) { bv = v; best = o; } }
  }
  const { from } = s.reach(best.a.unit); best.a.path = s.path(from, s.u[best.a.unit].pos, best.a.to); return best.a;
}
/* play a whole battle without a screen, for the other houses' quarrels and for tuning */
function autoplay(s, levels, rng, cap) { let n = 0; while (!s.over && n++ < (cap || 400)) s.act(choose(s, levels[s.side], rng), true); return s; }
BW.AI = { choose, evaluate, autoplay, options, value };
if (typeof module !== 'undefined') module.exports = BW;
})(typeof globalThis !== 'undefined' ? globalThis : this);
