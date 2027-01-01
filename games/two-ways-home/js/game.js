{
  const { build, solve, apply, same, train, works, check } = CT;
  const { t: word, look, gate } = LANG, A = ART, $ = id => document.getElementById(id), svg = $('stage'), NS = 'http://www.w3.org/2000/svg';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- What is remembered between visits
  let save = { done: {}, sound: 2 };
  try { save = { ...save, ...JSON.parse(localStorage.getItem('two-ways-home') || '{}') }; } catch { /* play without it */ }
  if (!save.v) { // earlier version: three puzzles have since been added to the third island
    const old = save.done; save.done = {};
    for (const k in old) { const [w, l] = k.split('.').map(Number); save.done[w + '.' + (w === 2 ? l + (l < 3 ? 2 : 3) : l)] = 1; }
    save.v = 2;
  }
  const keep = () => { try { localStorage.setItem('two-ways-home', JSON.stringify(save)); } catch { /* fine */ } };
  const done = (w, l) => !!save.done[w + '.' + l];
  const open = (w, l) => l === 0 || done(w, l - 1) || done(w, l);
  const nextIn = w => { const i = WORLDS[w].levels.findIndex((_, l) => !done(w, l)); return i < 0 ? 0 : i; };
  if (typeof save.sound === 'boolean') save.sound = save.sound ? 2 : 0; // from an earlier version
  SOUND.mode = save.sound;

  // ---- State. view is 'map' or 'level'.
  const S = { view: 'map', w: 0, l: 0, fill: [], chosen: [], run: 0, running: false, speed: 1, fails: 0, won: false, hinted: true };
  let L, B, W, H, land, layer = {}, pos = [], roads = [], rest = [];

  // ---- Small helpers
  const el = (parent, html = '', attrs = {}) => { const e = document.createElementNS(NS, 'g'); for (const k in attrs) e.setAttribute(k, attrs[k]); e.innerHTML = html; parent.append(e); return e; };
  const move = (e, x, y, sx = 1, sy = sx, r = 0) => e.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(1)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`);
  const never = new Promise(() => {});
  // Run f(0..1) over ms of game time. If the level changes meanwhile, it stops and never resolves.
  function tween(ms, f = () => {}) {
    const run = S.run; let t = 0, last = performance.now();
    return new Promise(res => {
      const step = now => {
        if (run !== S.run) return;
        t += Math.min(now - last, 60) * S.speed; last = now;
        const k = Math.min(1, t / ms); f(k);
        k < 1 ? requestAnimationFrame(step) : res();
      };
      requestAnimationFrame(step);
    });
  }
  const wait = ms => tween(ms);
  const ease = k => (k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);
  const say = t => { $('say').textContent = t; };

  // ---- Fitting the scene to any screen, wide or tall
  function fit() {
    const w = svg.clientWidth || 800, h = svg.clientHeight || 600;
    const wide = Math.min(w / 760, h / 640), tall = Math.min(w / 540, h / 900);
    land = wide >= tall; const s = land ? wide : tall;
    W = w / s; H = h / s; S.scale = s;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  }
  const layers = names => { svg.innerHTML = ''; layer = {}; names.forEach(n => { layer[n] = el(svg); }); };

  // ---- The map
  function map() {
    S.view = 'map'; S.run++; S.running = false; S.speed = 1;
    $('home').classList.add('off'); $('pips').classList.add('off'); $('lang').classList.remove('off'); $('next').hidden = true; SOUND.scene('map');
    fit(); layers(['bg', 'isles', 'title', 'fx']);
    const hz = H * (land ? 0.34 : 0.24);
    layer.bg.innerHTML = A.backdrop(0, W, H, hz, true);
    const cols = land ? 4 : 2, rows = 8 / cols, top = land ? H * 0.49 : H * 0.335, bottom = H - (land ? 128 : 112), k = Math.min(1.15, (bottom - top) / (rows - 1) / (land ? 190 : 172), W / cols / 178);
    const now = (() => { const i = WORLDS.findIndex((_, w) => WORLDS[w].levels.some((_, l) => !done(w, l))); return i < 0 ? 0 : i; })();
    WORLDS.forEach((world, w) => {
      const c = w % cols, r = Math.floor(w / cols), T = A.THEMES[w];
      const x = W * (c + 0.5) / cols + (land ? 0 : (r % 2 ? 12 : -12)), y = top + (bottom - top) * r / (rows - 1) + (land ? (c % 2 ? 16 : -12) : (c ? 14 : -10)) * k;
      const n = world.levels.length, all = world.levels.every((_, l) => done(w, l));
      const pips = world.levels.map((_, l) => `<circle cx="${(l - (n - 1) / 2) * 19}" cy="46" r="${done(w, l) ? 7.5 : 5}" fill="${done(w, l) ? '#ffd23f' : '#fff'}" ${done(w, l) ? 'stroke="#c98a10" stroke-width="2"' : 'opacity=".75"'}/>`).join('');
      const twins = w === now ? `<g class="bob">${A.g(-60, 14, 0.62, A.critter('cy-', 'happy'))}${A.g(62, 14, 0.62, A.critter('cy-', 'happy'))}</g>` : '';
      const name = `<text y="74" text-anchor="middle" font-size="22" fill="#fff" stroke="#17506b" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${word(world.name)}</text>`;
      const e = el(layer.isles, `<ellipse class="ring" cy="6" rx="100" ry="52" fill="none" stroke="#33253f" stroke-width="5"/>${A.island(T, 84, 28, true)}${A.g(0, 2, 1.02, A.LANDMARK[w])}${twins}${pips}${name}${all ? A.g(58, -78, 1.1, `<path d="${A.MARK.y}" transform="scale(2.400)" fill="#ffd23f" stroke="#c98a10" stroke-width=".8"/>`) : ''}<rect x="-90" y="-105" width="180" height="190" fill="transparent"/>`, { role: 'button', tabindex: 0, 'aria-label': word('{island}, {k} of {n} done', { island: word(world.name), k: world.levels.filter((_, l) => done(w, l)).length, n }) });
      move(e, x, y, k); press(e, () => { SOUND.pop(); level(w, nextIn(w)); });
    });
    const fs = land ? Math.min(92, W * 0.1) : 68, ty = land ? H * 0.205 : H * 0.145;
    layer.title.innerHTML = `<text x="${W / 2}" y="${ty}" text-anchor="middle" font-size="${fs}" fill="#fff8e6" stroke="#1c5a7a" stroke-width="${fs * 0.17}" paint-order="stroke" stroke-linejoin="round">${word('Two ways home')}</text>`;
  }
  function press(e, f) {
    e.addEventListener('click', () => { SOUND.wake(); f(); });
    e.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); SOUND.wake(); f(); } });
  }

  // ---- A level
  function level(w, l, state) {
    Object.assign(S, { view: 'level', w, l, fails: 0, won: false, running: false, demo: false, speed: 1, run: S.run + 1 });
    L = WORLDS[w].levels[l]; B = build(L);
    S.fill = state?.fill?.length === B.slots.length ? state.fill : B.slots.map(() => null);
    S.chosen = state?.chosen || [];
    S.hinted = l > 0 && w > 0;
    SOUND.scene(w); $('lang').classList.add('off'); $('home').classList.remove('off'); $('pips').classList.remove('off'); $('next').hidden = true;
    $('pips').innerHTML = WORLDS[w].levels.map((_, i) => `<button aria-label="${word('Puzzle {n}', { n: i + 1 })}" ${i === l ? 'aria-current="step"' : ''} class="${done(w, i) ? 'done' : ''}" ${open(w, i) ? '' : 'disabled'}><i></i></button>`).join('');
    scene(); say(word('{island}, puzzle {n}', { island: word(WORLDS[w].name), n: l + 1 }));
    if (l === 0 && !L.lay && !B.pick) demo(); else if (l === 0 || (w === 0 && l === 2)) coach();
  }
  function scene() {
    fit(); layers(['bg', 'shore', 'road', 'isle', 'pad', 'world', 'fx', 'tray', 'top']);
    const hz = land ? H * 0.2 : 190, T = A.THEMES[S.w];
    layer.bg.innerHTML = A.backdrop(S.w, W, H, hz);
    const m = B.trains ? 132 : 112;
    const y0 = land ? 178 + (H - 640) * 0.3 : 264, y1 = land ? Math.min(H - 192, y0 + 360) : H - 284;
    const at = (u, v) => (land ? [m + u * (W - 2 * m), y0 + v * (y1 - y0)] : [m + v * (W - 2 * m), y0 + u * (y1 - y0)]);
    pos = B.nodes.map(n => at(n.u, n.v));
    roads = B.edges.map(e => {
      const c = [pos[e.a], ...e.path.map(q => at(...q)), pos[e.b]], pts = []; let len = 0;
      const bend = (ps, t) => (ps.length === 1 ? ps[0] : bend(ps.slice(1).map((q, i) => [ps[i][0] + (q[0] - ps[i][0]) * t, ps[i][1] + (q[1] - ps[i][1]) * t]), t));
      for (let i = 0; i <= 40; i++) {
        const [x, y] = bend(c, i / 40);
        if (i) len += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]);
        pts.push([x, y, len]);
      }
      const s = len * (Array.isArray(e.at) ? e.at[land ? 0 : 1] : e.at);
      return { pts, len, s, d: 'M' + pts.map(q => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join('L'), gate: along(pts, s) };
    });
    const strokes = [[34, '#0d3a50', 0.18, 11], [32, '#8a5a2f', 1, 4], [30, '#d9a565', 1, 0], [30, '#b57f45', 1, 0, '3 13'], [22, '#e9bd80', 0.35, 0]];
    layer.road.innerHTML = strokes.map(([w, c, o, dy, dash]) => roads.map(r => `<path d="${r.d}" transform="translate(0 ${dy})" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`).join('')).join('');
    const size = n => (n.big ? (B.trains ? [112, 40, true] : [88, 30, true]) : [44, 17]), each = f => B.nodes.map((n, i) => `<g transform="translate(${pos[i]})">${f(T, ...size(n))}</g>`).join('');
    layer.shore.innerHTML = each(A.shore); layer.isle.innerHTML = each(A.grass);
    if (L.lay !== 'guess') new Set(B.tests.map(t => t.end)).forEach(i => { const x = pos[i][0] + (B.trains ? 84 : 52), y = pos[i][1] - (B.trains ? 14 : 7); const h = el(layer.world, A.house); move(h, x, y, 0.8); stand(h, y); });
    arrange(); gates(); resting(); tray();
  }
  // Everything that stands somewhere lives in layer.world, from back to front. y is where its feet are.
  function stand(e, y) {
    e.foot = y; const a = e.previousElementSibling, b = e.nextElementSibling;
    if ((a && a.foot > y) || (b && b.foot < y)) layer.world.insertBefore(e, [...layer.world.children].find(o => o !== e && o.foot > y) || null);
    return e;
  }
  const along = (pts, s) => { // the point at arc length s
    if (s <= 0) return [pts[0][0], pts[0][1]];
    for (let i = 1; i < pts.length; i++) if (pts[i][2] >= s) { const a = pts[i - 1], b = pts[i], k = (s - a[2]) / (b[2] - a[2] || 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
    const z = pts[pts.length - 1]; return [z[0], z[1]];
  };
  const tile = i => (i === null || i === undefined ? null : L.tray[i]);
  const filling = () => S.fill.map(tile);

  // Where each gate goes. Its pad lies on the bridge and its sign stands in the water beside it: behind the bridge, to the left
  // or right, or in front. Gates slide along their bridges until no sign covers any bridge, another sign, an island, anybody
  // waiting, or a button. A sign is about as tall as a critter, or smaller where space is short.
  let place = [];
  const fitIn = (q, at) => (at.w ? ['row', 'stack'].map(dir => { const b = A.sign(q, dir); return { dir, k: Math.min(at.k, at.w / b.w, at.h / b.h) }; }).sort((a, b) => b.k - a.k)[0] : at);
  function arrange() {
    const u = 1 / S.scale, hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    const n = WORLDS[S.w].levels.length, small = svg.clientWidth <= 560, pw = Math.min(46, svg.clientWidth * 0.12) * n * u / 2;
    const fixed = [[0, 0, 74 * u, 74 * u], [W - 140 * u, 0, W, 74 * u], [W / 2 - pw, (small ? 78 : 20) * u, W / 2 + pw, (small ? 114 : 56) * u]];
    const keep = (node, l, r = l, up = 84) => fixed.push([pos[node][0] - l, pos[node][1] - up, pos[node][0] + r, pos[node][1] + 8]);
    B.start.forEach(s => keep(s.node, B.trains ? 92 : 24 + 23 * Math.max(1, s.xs.length), B.trains ? 80 : undefined));
    if (B.pick) [B.pick.node, B.pick.node2].forEach(q => q !== undefined && keep(q, 60));
    if (L.lay === 'guess') { keep(0, 36); B.tests.forEach(t => keep(t.end, 6, 60)); } else B.tests.forEach(t => keep(t.end, B.trains ? -52 : -22, B.trains ? 114 : 82, 62));
    const isles = B.nodes.map((q, j) => { const rx = q.big ? (B.trains ? 112 : 88) : 44, ry = q.big ? (B.trains ? 40 : 30) : 17; return [pos[j][0] - rx * 0.94, pos[j][1] - ry * 0.8, pos[j][0] + rx * 0.94, pos[j][1] + ry + 16]; });
    const floor = land ? H - 146 : H - 246, gated = B.edges.map((e, i) => i).filter(i => B.edges[i].g || B.edges[i].slot !== null);
    // level 0: everything clear. 1: a sign may stand on the shore at either end of its own bridge. 2: on any shore. 3: it may cover bridges.
    const options = (i, k, level) => {
      const e = B.edges[i], r = roads[i], home = r.want / r.len, out = [], sizes = [];
      if (e.slot === null) ['row', 'stack'].forEach(dir => { const b = A.sign(e.g, dir); sizes.push({ w: b.w * k, h: b.h * k, at: { k, dir }, cost: dir === 'row' ? 0 : 22 }); });
      else for (const cw of [400, 236, 180, 118]) for (const ch of [76, 112, 150]) {
        const f = L.tray.map(q => { const c = fitIn(q, { k, w: cw, h: ch }), b = A.sign(q, c.dir); return [b.w * c.k, b.h * c.k, c.k]; }), least = Math.min(...f.map(q => q[2]));
        if (least >= k * 0.62) sizes.push({ w: Math.max(...f.map(q => q[0])), h: Math.max(...f.map(q => q[1])), at: { k, w: cw, h: ch }, cost: (k - least) * 160 });
      }
      for (const z of sizes) for (let t = 0.16; t < 0.85; t += 0.03) {
        const [x, y] = along(r.pts, t * r.len), w = Math.max(z.w, e.slot === null ? 0 : 60), h = z.h + A.FOOT;
        if (isles.some((o, j) => (j === e.a || j === e.b) && ((x - pos[j][0]) / (o[2] - o[0]) * 2) ** 2 + ((y - pos[j][1]) / (B.nodes[j].big ? (B.trains ? 40 : 30) : 17)) ** 2 < 1.5)) continue; // the pad itself must lie on the bridge
        const over = r.pts.filter(p => Math.abs(p[0] - x) < w / 2 + 14), back = Math.min(...over.map(p => p[1])) - 18, front = Math.max(...over.map(p => p[1])) + 24 + h;
        const spots = [[x, back, 0], [x, front, 60]];
        for (const up of [10, 34, -14]) { const near = r.pts.filter(p => p[1] > y + up - h - 18 && p[1] < y + up + 18); spots.push([Math.min(...near.map(p => p[0])) - 21 - w / 2, y + up, 14], [Math.max(...near.map(p => p[0])) + 21 + w / 2, y + up, 12]); }
        for (const [cx, base, extra] of spots) {
          const behind = base === back;
          const away = Math.max(0, Math.abs(cx - x) - w / 2 - 22) + (base > y + 40 ? base - h - y - 24 : Math.max(0, y - 18 - base)); if (away > 46) continue;
          const b = [cx - w / 2 - 3, base - h - 3, cx + w / 2 + 3, base + 3];
          if (b[0] < 3 || b[2] > W - 3 || b[1] < 4 || b[3] > floor || fixed.some(o => hit(b, o))) continue;
          if (level < 2 && isles.some((o, j) => (level < 1 || (j !== e.a && j !== e.b)) && hit(b, o))) continue;
          if (level < 3 && roads.some(q => q.pts.some(p => p[0] > b[0] - 15 && p[0] < b[2] + 15 && p[1] > b[1] - 19 && p[1] < b[3] + 13))) continue;
          out.push({ at: { ...z.at, s: t * r.len, x: cx, y: base, room: w, behind, slot: Math.min(1, w / 88, (h + 2) / 86) }, box: b, pad: [x - 28, y - 13, x + 28, y + 14], cost: Math.abs(t - home) * r.len + z.cost + extra + away * 1.5 });
        }
      }
      return out.sort((a, b) => a.cost - b.cost);
    };
    place = []; roads.forEach(r => { r.want = r.want || r.s; });
    const rounds = []; [[0, 0.96, 0.78], [1, 0.96, 0.7], [2, 0.96, 0.6], [0, 0.75, 0.55], [1, 0.68, 0.5], [2, 0.58, 0.45], [3, 0.8, 0.35]].forEach(([level, from, to]) => { for (let k = from; k >= to; k -= 0.06) rounds.push([k, level]); });
    for (const [k, level] of rounds) {
      const all = gated.map(i => [i, options(i, k, level)]).sort((a, b) => a[1].length - b[1].length), got = []; let tries = 0;
      if (all.length && !all[0][1].length) continue;
      const go = j => {
        if (j === all.length) return true;
        for (const o of all[j][1]) { if (++tries > 4000) return false; if (got.some(p => hit(p.box, o.box) || hit(p.pad, o.pad))) continue; got.push(o); if (go(j + 1)) return true; got.pop(); }
        return false;
      };
      if (go(0)) { all.forEach(([i], j) => { place[i] = got[j].at; roads[i].s = got[j].at.s; roads[i].gate = along(roads[i].pts, roads[i].s); }); S.signs = k; S.level = level; return; }
    }
    gated.forEach(i => { place[i] = { k: 0.5, dir: 'stack', slot: 0.6, x: roads[i].gate[0], y: roads[i].gate[1] - 18 }; }); S.signs = 0; S.level = 9;
  }
  // Where a sign of width w stands in the room kept for it: as near to its pad as it can be
  function spotFor(i, w) {
    const p = place[i], r = roads[i]; if (!p.room) return [p.x, p.y];
    const d = Math.max(0, (p.room - w) / 2), x = Math.min(p.x + d, Math.max(p.x - d, r.gate[0]));
    return [x, p.behind ? Math.max(p.y, Math.min(r.gate[1] - 18, ...r.pts.filter(q => Math.abs(q[0] - x) < w / 2 + 14).map(q => q[1] - 18))) : p.y];
  }
  const slotAt = i => { const s = B.slots[i]; return s.edge !== undefined ? spotFor(s.edge, 88 * place[s.edge].slot) : pos[s.node]; };

  function gates() {
    layer.world.querySelectorAll(':scope > [data-sign]').forEach(e => e.remove()); layer.pad.innerHTML = '';
    B.edges.map((e, i) => [e, i]).filter(([e]) => e.g || e.slot !== null).sort((a, b) => place[a[1]].y - place[b[1]].y).forEach(([e, i]) => {
      const q = e.slot === null ? e.g : tile(S.fill[e.slot]);
      const pad = roads[i].pad = el(layer.pad, A.pad(!q)); move(pad, ...roads[i].gate); roads[i].art = null;
      if (!q) { const [sx, sy] = slotAt(e.slot), s = el(layer.world, A.slotArt, { 'data-sign': i }); move(s, sx, sy, place[i].slot); stand(s, sy); return; }
      const at = fitIn(q, place[i]), b = A.sign(q, at.dir), w = b.w * at.k + 14, h = b.h * at.k, y = -A.FOOT - h, [sx, sy] = spotFor(i, b.w * at.k); roads[i].sign = [sx, sy];
      const x = el(layer.world, `<rect class="ring" x="${-w / 2}" y="${y - 7}" width="${w}" height="${h + 14}" rx="20" fill="none" stroke="#33253f" stroke-width="5"/>${A.gateArt(q, at)}<rect x="${-w / 2}" y="${y}" width="${w}" height="${-y}" fill="transparent"/>`, { role: 'button', tabindex: 0, 'data-sign': i, 'aria-label': word(e.slot === null ? 'Look closer: {it}' : 'Take back: {it}', { it: q.hidden ? word('a mystery') : gate(q) }) });
      roads[i].art = x; move(x, sx, sy); stand(x, sy); press(x, () => (e.slot === null ? zoom(q) : take(e.slot)));
    });
  }
  // Tap a gate that is already there to see its sign large.
  function zoom(q) {
    if (S.running) return;
    uncoach(); SOUND.pop(); SOUND.gate(q);
    const b = [A.sign(q, 'row'), A.sign(q, 'stack')].map(s => ({ ...s, k: Math.min(2.4, W * 0.86 / s.w, H * 0.6 / s.h) })).sort((a, c) => c.k - a.k)[0];
    const back = document.activeElement, e = el(layer.top, `<rect width="${W}" height="${H}" fill="#0d2f45" opacity=".55"/>`, { role: 'button', tabindex: 0, 'aria-label': word('Close') }), s = el(e, b.svg);
    tween(200, k => move(s, W / 2, H * 0.46, b.k * (0.4 + 0.6 * ease(k)))).catch(() => {});
    move(s, W / 2, H * 0.46, b.k * 0.4); press(e, () => { e.remove(); back?.isConnected && back.focus?.({ preventScroll: true }); }); e.focus({ preventScroll: true });
  }

  // ---- Critters and trains
  const chosenItems = () => S.chosen.map(i => B.pick.items[i]);
  class Actor {
    constructor(looks) { this.parts = []; this.s = B.trains ? 0.6 : 0.88; if (B.trains) this.loco = this.part(A.loco); this.cars = []; this.set(looks); }
    part(art) { const e = el(layer.world, art, { 'data-who': '' }); e.foot = -1e6; layer.world.prepend(e); this.parts.push(e); return e; }
    set(looks, mood = '') {
      this.looks = looks; this.mood = mood;
      while (this.cars.length > looks.length) { const e = this.cars.pop(); e.remove(); this.parts = this.parts.filter(q => q !== e); }
      while (this.cars.length < looks.length) this.cars.push(this.part(''));
      looks.forEach((x, i) => { this.cars[i].innerHTML = B.trains ? A.g(0, 0, 1.3, A.cart(A.WAG[i % 3])) + A.g(0, -8, 1, A.critter(x, mood)) : `<ellipse cy="1" rx="27" ry="7" fill="#173247" opacity=".22"/><g>${A.critter(x, mood)}</g>`; });
    }
    // p maps an offset along the direction of travel to a point
    draw(p, hop = 0, squash = 0) {
      const n = this.cars.length, gap = 45, up = B.trains ? 9 : 0; // wheels, not axles, are on the ground
      this.cars.forEach((c, i) => { const [x, y] = p(B.trains ? ((n - 1) / 2 - i) * gap - 14 : 0); move(c, x, y - hop - up, this.s * (1 + squash), this.s * (1 - squash)); stand(c, y); });
      if (this.loco) { const [x, y] = p((n - 1) / 2 * gap + 32); move(this.loco, x, y - 1 - up, 1); stand(this.loco, y); }
    }
    at(x, y, hop, squash) { this.x = x; this.y = y; this.draw(d => [x + d, y], hop, squash); return this; }
    async glide(x, y, ms = 350) { const X = this.x, Y = this.y; await tween(ms, k => { const e = ease(k); this.at(X + (x - X) * e, Y + (y - Y) * e, B.trains ? 0 : Math.sin(k * Math.PI) * 14); }); }
    fade(o) { this.parts.forEach(e => e.setAttribute('opacity', o)); }
    hide() { this.parts.forEach(e => { e.style.display = 'none'; }); }
    gone() { this.parts.forEach(e => e.remove()); }
  }
  const spot = (node, i, n) => { const [x, y] = pos[node], gap = Math.min(50, 132 / Math.max(1, n)); return B.trains ? [x, y + 8] : [x + (i - (n - 1) / 2) * gap, y + 5 + (n > 2 ? (i % 2) * 9 - 3 : 0)]; };

  // Everyone who is standing still before the walk
  function resting() {
    layer.world.querySelectorAll(':scope > [data-who]').forEach(e => e.remove()); rest = [];
    const thing = (art, node) => { const e = el(layer.world, art, { 'data-who': '' }), [x, y] = pos[node]; move(e, x, y + 5, 1.1); stand(e, y + 5); };
    const put = (node, xs) => xs.forEach((x, i) => { const a = new Actor(x).at(...spot(node, i, xs.length)); a.key = node + ':' + i; rest.push(a); if (L.lay !== 'guess') tickle(a); });
    B.start.forEach(s => { if (s.xs.length) put(s.node, s.xs); else thing(A.basket, s.node); });
    if (B.pick) { put(B.pick.node, chosenItems().map(p => p[0])); if (B.pick.type === 'two') put(B.pick.node2, chosenItems().map(p => p[1])); }
    if (L.lay === 'guess') {
      const x = tile(S.fill[0]);
      if (x) { put(0, [train(x)]); const r = rest.at(-1).cars[0]; r.setAttribute('role', 'button'); r.setAttribute('tabindex', 0); r.setAttribute('aria-label', word('Take back: {it}', { it: look(x) })); press(r, () => take(0)); }
      else thing(A.seatArt, 0);
      B.tests.forEach(t => { const [x, y] = pos[t.end], a = new Actor(t.want).at(x + 26, y + 5); a.want = t; rest.push(a); tickle(a); });
    }
  }

  // Touch anyone who is waiting, and they hop and say hello.
  function tickle(a) {
    const hello = () => {
      if (S.running) return;
      SOUND.wake(); a.looks.forEach((x, i) => SOUND.sing(x, i * 0.3));
      tween(420, k => a.at(a.x, a.y, Math.sin(k * Math.PI) * 26, k < 1 ? 0.09 * Math.sin(k * 12) : 0));
    };
    a.parts.forEach(e => { e.style.cursor = 'pointer'; e.addEventListener('click', hello); });
  }

  // ---- The tray and the big button
  const good = () => solve(L);
  function tray() {
    const had = document.activeElement?.dataset?.tile;
    layer.tray.innerHTML = '';
    const items = B.pick ? B.pick.items : L.tray, two = B.pick?.type === 'two', critters = B.pick || L.lay === 'guess';
    // Tiles are as large as the tray allows; each picks the arrangement of its boards that suits best.
    const gap = 14, room = land ? W - 176 : W - 44, tall = 112, cy = land ? H - 74 : H - 176, cx = land ? (W - 116) / 2 : W / 2;
    const figure = (x, dx) => A.g(dx, 46, 0.9, A.critter(x));
    const shapes = items.map(it => (two ? [{ w: 142, h: 104, svg: figure(it[0][0], -33) + figure(it[1][0], 33) }] : critters ? [{ w: 82, h: 104, svg: figure(B.pick ? it[0][0] : it, 0) }] : [A.sign(it, 'row'), A.sign(it, 'stack')]));
    let fitted = [], k = 1.04, sum = 0;
    for (; k > 0.35; k -= 0.04) {
      fitted = shapes.map(o => o.map(b => ({ b, k: Math.min(k, tall / b.h) })).sort((p, q) => q.k - p.k || p.b.w * p.k - q.b.w * q.k)[0]);
      sum = fitted.reduce((a, f) => a + f.b.w * f.k + 16 + gap, -gap); if (sum <= room) break;
    }
    const ch = Math.max(...fitted.map(f => f.b.h * f.k)) + 16;
    layer.tray.innerHTML = `<rect x="${cx - room / 2 - 13}" y="${cy - ch / 2 - 10}" width="${room + 26}" height="${ch + 20}" rx="30" fill="${S.w > 5 ? '#dfe3ff' : '#0d2f45'}" opacity="${S.w > 5 ? 0.24 : 0.28}"/>`;
    let x = cx - sum / 2;
    items.forEach((it, i) => {
      const f = fitted[i], w = f.b.w * f.k + 16, used = B.pick ? S.chosen.includes(i) : S.fill.includes(i);
      const name = two ? word('{a} and {b}', { a: look(it[0][0]), b: look(it[1][0]) }) : critters ? look(B.pick ? it[0][0] : it) : gate(it);
      const art = `<rect x="${-w / 2}" y="${-ch / 2 + 3}" width="${w}" height="${ch}" rx="20" fill="#b98a55"/><rect x="${-w / 2}" y="${-ch / 2 - 1}" width="${w}" height="${ch}" rx="20" fill="#fff3d9"/>${A.g(0, -1, f.k, f.b.svg)}`;
      const t = el(layer.tray, '', { role: 'button', tabindex: 0, 'aria-label': name, 'aria-pressed': used, 'data-tile': i });
      t.innerHTML = `<rect class="ring" x="${-w / 2 - 6}" y="${-ch / 2 - 7}" width="${w + 12}" height="${ch + 14}" rx="25" fill="none" stroke="#33253f" stroke-width="5"/><g class="body" ${used ? 'opacity=".32"' : ''}>${art}</g>`;
      move(t, x + w / 2, cy); t.home = [x + w / 2, cy, 1]; t.art = art; x += w + gap;
      t.addEventListener('pointerdown', ev => grab(ev, i, t));
      t.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); SOUND.wake(); tap(i); } });
    });
    const ready = B.pick ? S.chosen.length > 0 : S.fill.every(f => f !== null), gx = land ? W - 62 : W / 2, gy = land ? H - 70 : H - 58;
    const go = el(layer.tray, `<g class="${ready && !S.running && !S.won ? 'go-ready' : ''}"><circle class="ring" r="56" fill="none" stroke="#33253f" stroke-width="5"/><circle cy="6" r="45" fill="#b63a35"/><circle r="45" fill="#ef5b4c"/><path d="M-32,-20 A38,38 0 0 1 0,-38" stroke="#ff9a86" stroke-width="6" stroke-linecap="round" fill="none"/><path d="${S.running ? 'M-20,-16 L0,0 -20,16Z M4,-16 L24,0 4,16Z' : 'M-12,-21 L22,0 -12,21Z'}" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round"/></g>`, { role: 'button', tabindex: 0, 'aria-label': word(S.running ? 'Faster' : 'Go'), id: 'go' });
    if (S.won) go.setAttribute('opacity', 0.35);
    move(go, gx, gy); press(go, walk);
    if (had !== undefined) layer.tray.querySelector(`[data-tile="${had}"]`)?.focus();
  }

  const busy = () => S.running || S.won;
  function refresh() { if (S.demo) { S.demo = false; S.run++; layer.fx.innerHTML = ''; } gates(); resting(); tray(); }
  function put(slot, i) {
    S.fill = S.fill.map(f => (f === i ? null : f)); S.fill[slot] = i;
    if (L.lay === 'guess') SOUND.sing(L.tray[i]); else { SOUND.pop(); SOUND.gate(L.tray[i]); }
    uncoach(); refresh();
    if (L.auto && S.fill.every(f => f !== null)) { const run = S.run; wait(550).then(() => { if (run === S.run && !busy()) walk(); }); }
  }
  function take(slot) { if (busy()) return; S.fill[slot] = null; SOUND.drop(); refresh(); }
  function tap(i) {
    if (busy()) return;
    if (B.pick) {
      const was = S.chosen.includes(i);
      S.chosen = was ? S.chosen.filter(c => c !== i) : [...S.chosen, i];
      was ? SOUND.drop() : B.pick.items[i].forEach((x, j) => (j && B.pick.type === 'one' ? 0 : SOUND.sing(x[0], j * 0.2)));
      uncoach(); refresh(); return;
    }
    const at = S.fill.indexOf(i);
    if (at >= 0) return take(at);
    const free = S.fill.indexOf(null);
    if (free >= 0) put(free, i); else if (S.fill.length === 1) put(0, i); else SOUND.drop();
  }
  function grab(ev, i, t) {
    if (busy() || ev.button) return;
    ev.preventDefault(); SOUND.wake(); t.focus({ preventScroll: true });
    const id = ev.pointerId, x0 = ev.clientX, y0 = ev.clientY, [hx, hy, k] = t.home; let ghost = null;
    const at = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) / S.scale, (e.clientY - r.top) / S.scale]; };
    const near = p => {
      if (B.pick) { const c = [B.pick.node, B.pick.node2].filter(n => n !== undefined).map(n => Math.hypot(pos[n][0] - p[0], pos[n][1] - p[1])); return Math.min(...c) < 135 ? 0 : -1; }
      let best = -1, d = 125; S.fill.forEach((_, s) => { const q = slotAt(s), e = Math.hypot(q[0] - p[0], q[1] - (B.slots[s].edge !== undefined ? 45 : 30) - p[1]); if (e < d) { d = e; best = s; } }); return best;
    };
    const onMove = e => {
      if (e.pointerId !== id) return;
      if (!ghost && Math.hypot(e.clientX - x0, e.clientY - y0) > 9) { ghost = el(layer.top, t.art); t.querySelector('.body').setAttribute('opacity', 0.32); }
      if (ghost) { const p = at(e); move(ghost, p[0], p[1], 0.92, 0.92, near(p) >= 0 ? 0 : -5); }
    };
    const end = async e => {
      if (e.pointerId !== id) return;
      removeEventListener('pointermove', onMove); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
      if (!ghost) { if (e.type === 'pointerup') tap(i); return; }
      const p = at(e), s = e.type === 'pointerup' && !busy() ? near(p) : -1;
      if (s >= 0) { ghost.remove(); if (B.pick) { S.chosen.includes(i) ? tray() : tap(i); } else put(s, i); return; }
      SOUND.drop(); await tween(180, q => move(ghost, p[0] + (hx - p[0]) * q, p[1] + (hy - p[1]) * q, k)); ghost.remove(); tray();
    };
    addEventListener('pointermove', onMove); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  }

  // ---- A pointing hand for the first puzzle of an island
  let hand = null;
  function uncoach() { hand?.remove(); hand = null; }
  async function coach() {
    uncoach(); const run = S.run; await wait(1300);
    if (run !== S.run || busy() || S.fill.some(f => f !== null) || S.chosen.length) return;
    const s = good(), i = s.good ? s.good.indexOf(true) : s.wins[0][0], t = layer.tray.querySelector(`[data-tile="${i}"]`);
    if (!t) return;
    const h = hand = el(layer.top, A.hand, { 'pointer-events': 'none' }), [x, y] = t.home, q = B.pick ? pos[B.pick.node] : slotAt(0), up = B.pick || L.lay === 'guess' ? 10 : 34;
    while (hand === h) { await tween(1500, k => { const e = ease(Math.min(1, Math.max(0, (k - 0.15) / 0.65))); move(h, x + (q[0] - x) * e, y + 10 + (q[1] - up - y - 10) * e, k < 0.12 || k > 0.85 ? 1.1 : 0.98); }); await wait(500); }
  }

  // ---- Acting out the story, so that the goal is plain before anything is asked:
  // one twin gets home, the other is stuck at the gap and thinks of the first.
  async function demo() {
    uncoach(); await wait(700); if (busy() || S.fill.some(f => f !== null)) return;
    S.demo = true; const t = B.tests[0], x = t.xs[0], r = rest.find(q => q.key === t.from + ':0');
    if (r) r.hide();
    const a = new Actor(x), b = new Actor(x);
    await Promise.all([travel(a, t.p, 3600, true).then(() => a.glide(pos[t.end][0] - (B.trains ? 0 : 27), pos[t.end][1] + 5)), travel(b, t.q, 3600)]);
    a.set(a.looks, 'happy'); a.at(a.x, a.y); b.set(b.looks, 'puzzled'); b.at(b.x, b.y);
    think(b, a.looks); a.looks.forEach((q, i) => SOUND.sing(q, i * 0.3));
    await wait(1100); coach();
  }
  // A thought bubble with a wish in it.
  function think(who, looks) {
    const n = looks.length, w = 34 + n * 32, e = el(layer.fx, `<circle cx="-4" cy="4" r="4" fill="#fff"/><circle cx="3" cy="-7" r="6.500" fill="#fff"/><rect x="${-w / 2 + 14}" y="-74" width="${w}" height="62" rx="28" fill="#fff"/>${[...looks].map((x, i) => A.g(14 + ((n - 1) / 2 - i) * 32, -18, 0.5, A.critter(x, 'happy'))).join('')}`);
    const x = who.x - (B.trains ? 16 : 34), y = who.y - (B.trains ? 66 : 78); move(e, x, y); tween(300, k => move(e, x, y, 0.3 + 0.7 * ease(k))); return e;
  }

  // ---- Walking
  function bubble(x, y, what = '?') {
    const e = el(layer.fx, `<path d="M-20,-46 a22,20 0 1 1 26,18 l-8,12 l-1,-12 a22,20 0 0 1 -17,-18Z" fill="#fff"/><text x="1" y="-39" text-anchor="middle" font-size="30" fill="#ef5b4c">${what}</text>`);
    move(e, x, y); tween(260, k => move(e, x, y, 0.3 + 0.8 * ease(k))); return e;
  }
  function burst(x, y, n, shape, spread = 90, ms = 700) {
    if (calm) n = Math.min(n, 4);
    const cols = ['#ef5b4c', '#f9bf26', '#3f8fe6', '#56b862', '#ff8fc4', '#fff'];
    const bits = Array.from({ length: n }, (_, i) => { const a = Math.random() * 6.283, v = spread * (0.4 + Math.random() * 0.8); return { e: el(layer.fx, shape === 'heart' ? `<path d="${A.heart}" fill="#ff5d7d"/>` : shape === 'paper' ? `<rect x="-6" y="-4" width="12" height="8" rx="2" fill="${cols[i % 6]}"/>` : `<circle r="${3 + Math.random() * 6}" fill="#fff" opacity=".85"/>`), x: Math.cos(a) * v, y: Math.sin(a) * v - (shape ? spread * 0.6 : 0), r: Math.random() * 500 - 250 }; });
    tween(ms, k => bits.forEach(b => { const o = 1 - (1 - k) ** 2; move(b.e, x + b.x * o, y + b.y * o + (shape === 'paper' ? 260 * k * k : 0), shape === 'heart' ? 0.8 + k * 0.6 : 1 - k * 0.5, undefined, shape === 'paper' ? b.r * k : 0); b.e.setAttribute('opacity', k > 0.7 ? (1 - k) / 0.3 : 1); })).then(() => bits.forEach(b => b.e.remove()));
  }

  // Send one actor down a road. Resolves to true if it reached the end, false at a gap.
  async function travel(actor, path, ms, loud) {
    const pts = [], stops = []; let len = 0;
    path.forEach(e => { const r = roads[e]; r.pts.forEach((p, i) => { if (i || !pts.length) pts.push([p[0], p[1], len + p[2]]); }); if (B.edges[e].slot !== null || B.edges[e].g) stops.push({ s: len + r.s, r, g: CT.gateOf(B, e, filling()) }); len += r.len; });
    const first = pts[0], last = pts[pts.length - 1], p = s => { const q = s < 0 ? [first[0] + s, first[1]] : s > len ? [last[0] + s - len, last[1]] : along(pts, s); return [q[0], q[1] + 5]; };
    const gap = stops.find(q => !q.g), goal = gap ? Math.max(0, gap.s - (B.trains ? 112 : 44)) : len, steps = Math.max(4, Math.round(len / 48));
    await tween(ms * goal / len, k => {
      const s = goal * k;
      while (stops.length && stops[0].g && s >= stops[0].s) {
        const { g, r } = stops.shift(), next = apply(g, actor.looks);
        if (r.art && g !== CT.G.id) { const { art, pad, gate, sign: [x, y] } = r; tween(340, k => { const d = 0.08 * Math.sin(k * 9.42) * (1 - k); move(art, x, y, 1 + d, 1 - d); move(pad, ...gate, 1 + 0.3 * Math.sin(k * 3.14)); }).catch(() => {}); }
        if (!same(next, actor.looks)) { const q = p(s); burst(q[0], q[1] - 30, 9, null, 60, 420); const k = Math.max(0, next.findIndex((x, i) => x !== actor.looks[i])); SOUND.gate(g, actor.looks[k]); if (loud) SOUND.sing(next[k], 0.14, 0.5); }
        actor.set(next);
      }
      const h = Math.abs(Math.sin(k * goal / len * steps * Math.PI));
      actor.draw(d => p(s + d), B.trains ? 0 : h * 11, B.trains ? 0 : 0.07 * (1 - h) - 0.02);
    });
    [actor.x, actor.y] = p(goal); actor.at(actor.x, actor.y);
    return !gap;
  }

  async function meet(t, a, b, okA, okB, i, n) {
    const [x, y] = pos[t.end];
    if (!okA || !okB) {
      [[a, okA], [b, okB]].forEach(([q, ok]) => { if (!ok) { q.set(q.looks, 'puzzled'); q.at(q.x, q.y); const e = okA !== okB ? think(q, (okA ? a : b).looks) : bubble(q.x + 22, q.y - 78); wait(1900).then(() => e.remove()); } });
      await wait(1900); return 'gap';
    }
    const T = B.trains;
    await Promise.all([a.glide(x - (T ? 0 : 27), y + (T ? -17 : 5)), b.glide(x + (T ? 0 : 27), y + (T ? 31 : 5))]);
    if (same(a.looks, b.looks)) {
      a.set(a.looks, 'happy'); b.set(b.looks, 'happy');
      a.looks.forEach((q, j) => SOUND.sing(q, j * 0.3, 0.95)); // two voices, one sound
      const [sx, sy] = spot(t.end, i, n);
      a.at(a.x, a.y); b.at(b.x, b.y); await wait(T ? 650 : 180);
      await Promise.all([a.glide(sx, sy, 330), b.glide(sx, sy, 330)]);
      b.gone(); a.looks.forEach(() => burst(sx, sy - 50, 4, 'heart', 46, 800)); return 'same';
    }
    a.set(a.looks, 'puzzled'); b.set(b.looks, 'puzzled');
    const odd = Math.max(0, a.looks.findIndex((q, j) => q !== b.looks[j])); // two voices, two sounds
    [a, b].forEach((q, j) => { if (q.looks[odd]) SOUND.sing(q.looks[odd], j * 0.3, 0.8, true); });
    const ax = a.x, bx = b.x; await tween(420, k => { const d = Math.sin(k * 18) * 5 * (1 - k); a.at(ax + d, a.y); b.at(bx - d, b.y); }); a.at(ax, a.y); b.at(bx, b.y);
    const e = bubble(x + 6, y - (T ? 104 : 88)); await wait(1250); e.remove();
    await tween(250, k => { a.fade(1 - k); b.fade(1 - k); }); a.gone(); b.gone();
    return 'different';
  }

  async function walk() {
    if (S.won) return;
    if (S.running) { S.speed = 3; return; }
    uncoach(); if (S.demo) { S.demo = false; layer.fx.innerHTML = ''; }
    const run = ++S.run;
    if (B.pick && !S.chosen.length) return nudge(good().good.map((g, i) => (g ? i : -1)));
    if (L.lay === 'guess' && S.fill[0] === null) return nudge(L.tray.map((_, i) => i));
    S.running = true; S.speed = 1; if (B.trains) SOUND.gate(CT.G.turn); resting(); tray();
    const longest = Math.max(...B.tests.flatMap(t => [t.p.length, (t.q || []).length])), ms = 2300 + 520 * longest;
    const total = {}, seen = {}, results = [];
    const journeys = t => (t.slot !== undefined ? [[train(tile(S.fill[t.slot]))]] : B.pick ? chosenItems() : t.xs.map(x => [x, x]));
    if (!B.inTurn) B.tests.forEach(t => { total[t.end] = (total[t.end] || 0) + journeys(t).length; });
    const one = async (t, [x, y], i) => {
      await wait(i * 1050 + 10);
      rest.filter(r => r.key === t.from + ':' + i || (t.from2 !== undefined && r.key === t.from2 + ':' + i)).forEach(r => r.hide());
      const a = new Actor(x), wantA = rest.find(r => r.want === t);
      let okA, okB = true, b;
      if (t.want) { okA = await travel(a, t.p, ms, true); b = new Actor(t.want).at(wantA.x, wantA.y); wantA.hide(); }
      else { b = new Actor(y); [okA, okB] = await Promise.all([travel(a, t.p, ms, true), travel(b, t.q, ms)]); }
      const n = total[t.end] || 1, k = (seen[t.end] = (seen[t.end] || 0) + 1) - 1;
      results.push(await meet(t, a, b, okA, okB, B.inTurn ? 0 : k, B.inTurn ? 1 : n));
    };
    if (B.inTurn) for (const t of B.tests) { resting(); await one(t, journeys(t)[0], 0); if (results.at(-1) !== 'same') break; await wait(400); }
    else await Promise.all(B.tests.flatMap(t => journeys(t).map((j, i) => one(t, j, i))));
    if (run !== S.run) return;
    if (!results.every(r => r === 'same')) {
      if (results.includes('different')) S.fails++;
      await wait(250); back(); if (S.fails >= (S.l ? 3 : 2)) hint(); return;
    }
    if (B.pick) { // everybody aboard matches, but is somebody missing?
      const left = good().good.map((g, i) => (g && !S.chosen.includes(i) ? i : -1)).filter(i => i >= 0);
      if (left.length) { S.fails++; await wait(300); back(); nudge(left, '!'); return; }
    }
    win();
  }
  function back() { S.running = false; S.speed = 1; refresh(); }
  function nudge(ids, what) {
    ids.forEach(i => { const t = layer.tray.querySelector(`[data-tile="${i}"]`); if (!t) return; t.querySelector('.body').setAttribute('class', 'body wiggle'); if (what) { const e = bubble(t.home[0] + 20, t.home[1] - 38, what); wait(2200).then(() => e.remove()); } });
    SOUND.pop();
  }
  // After a few misses, the right tile (or the wrong passenger) wiggles.
  function hint() {
    const s = good();
    if (s.good) { const bad = s.good.map((g, i) => (g === S.chosen.includes(i) ? -1 : i)).filter(i => i >= 0); return nudge(bad.slice(0, 1)); }
    const key = i => { const t = tile(i); return t && (t.id || t); };
    const best = s.wins.map(w => [w, w.filter((i, k) => key(i) === key(S.fill[k])).length]).sort((a, b) => b[1] - a[1])[0][0];
    const k = best.findIndex((i, j) => key(i) !== key(S.fill[j])); if (k >= 0) nudge([best[k]]);
  }

  async function win() {
    S.running = false; S.won = true; S.speed = 1; save.done[S.w + '.' + S.l] = 1; keep();
    $('pips').children[S.l]?.classList.add('done'); tray(); SOUND.win(); say(word('They match!'));
    burst(W * 0.3, H * 0.4, 22, 'paper', 190, 1900); burst(W * 0.7, H * 0.4, 22, 'paper', 190, 1900);
    await wait(900); $('next').hidden = false; $('next').focus({ preventScroll: true });
  }
  $('next').addEventListener('click', () => { SOUND.wake(); SOUND.pop(); const n = S.l + 1; n < WORLDS[S.w].levels.length ? level(S.w, n) : map(); });
  $('home').addEventListener('click', () => { SOUND.wake(); SOUND.drop(); map(); });
  $('pips').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) level(S.w, [...$('pips').children].indexOf(b)); });
  const showSound = () => { $('sound').dataset.mode = SOUND.mode; $('sound').setAttribute('aria-label', word(['Sound: off', 'Sound: critters only', 'Sound: critters and music'][SOUND.mode])); };
  $('sound').addEventListener('click', () => { SOUND.mode = save.sound = (SOUND.mode + 2) % 3; keep(); showSound(); SOUND.pop(); });
  showSound();
  LANG.page(); $('lang').addEventListener('click', () => { SOUND.wake(); SOUND.pop(); LANG.flip(); showSound(); map(); });

  // ---- The owl opens the notebook, but only for someone patient
  $('owl').innerHTML = `<svg viewBox="-30 -48 60 72">${A.owl}</svg>`;
  let hold = 0;
  const openBook = () => BOOK.open(S.view === 'level' ? [S.w, S.l] : null);
  $('owl').addEventListener('pointerdown', () => {
    const t0 = performance.now(), id = ++hold; SOUND.wake();
    const step = () => { if (id !== hold) return; const k = (performance.now() - t0) / 800; $('owl').style.setProperty('--p', Math.min(100, k * 100)); if (k < 1) requestAnimationFrame(step); else { letGo(false); openBook(); } };
    step();
  });
  const letGo = tip => { hold++; $('owl').style.setProperty('--p', 0); if (tip) { SOUND.hoot(); $('owltip').classList.add('on'); clearTimeout(letGo.t); letGo.t = setTimeout(() => $('owltip').classList.remove('on'), 2200); } };
  $('owl').addEventListener('pointerup', () => letGo(true));
  ['pointerleave', 'pointercancel'].forEach(n => $('owl').addEventListener(n, () => letGo(false)));
  $('owl').addEventListener('contextmenu', e => e.preventDefault());
  $('owl').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openBook(); } });

  // ---- Start, resize, and coming back after an update of the page
  let size = '';
  const ro = new ResizeObserver(() => {
    const now = svg.clientWidth + 'x' + svg.clientHeight; if (now === size) return; size = now;
    if (S.view === 'map') return map();
    S.run++; S.running = S.demo = false; hand = null; scene();
  });
  const start = d => { if (d && d.view === 'level' && WORLDS[d.w]?.levels[d.l]) level(d.w, d.l, d); else map(); size = svg.clientWidth + 'x' + svg.clientHeight; ro.observe(svg); };
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => ({ view: S.view, w: S.w, l: S.l, fill: S.fill, chosen: S.chosen }));
  if (hot?.ready) hot.ready(start); else start(hot?.data);
  window.GAME = { S, level, map, walk, tap };
}
