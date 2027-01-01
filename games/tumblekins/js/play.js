// The game: laying out the board, dragging toys, and acting out what the engine says will happen.
(function () {
  'use strict';
  const $ = id => document.getElementById(id), T = THREE, { X, Y, ZB, ease } = Look, WORLDS = Shelf.WORLDS, word = LANG.word;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, BEAT = calm ? 0.62 : 0.58, LEAD = 0.75, QUICK = 2.6;
  let V;
  try { V = Look.stage($('view')); } catch (e) { document.body.innerHTML = `<p dir="auto" style="padding:40px;font-size:20px">${word('This game draws in 3D, and this browser has that switched off. Please try another browser.')}</p>`; return; }

  /* ---------- what is remembered between visits ---------- */
  const SAVE = 'tumblekins-1';
  let store = { done: {}, sound: true, dice: 0, at: null };
  try { store = Object.assign(store, JSON.parse(localStorage.getItem(SAVE) || '{}')); } catch (e) { /* private window */ }
  const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(store)); } catch (e) { /* private window */ } };

  const G = { mode: 'shelf', L: null, w: 0, n: 0, placed: [], phase: 'idle', actors: [], extra: [], slots: [], tries: 0 };
  const scene = V.scene;
  let Fly = null;
  let root = null, hero = null, trayBox = null, tweens = [], clock = 0, idle = 0, dirty = false;

  /* ---------- little animations ---------- */
  function tween(dur, f, o) { o = o || {}; const t = { t: -(o.wait || 0), dur, f, done: o.done, tag: o.tag }; if (o.tag) tweens = tweens.filter(x => x.tag !== o.tag); tweens.push(t); return t; }
  function runTweens(dt) { for (const t of tweens.slice()) { t.t += dt; if (t.t < 0) continue; const k = Math.min(1, t.t / t.dur); t.f(k); if (k >= 1) { tweens = tweens.filter(x => x !== t); if (t.done) t.done(); } } }
  const pop = (o, s, tag) => tween(0.35, k => o.scale.setScalar(s * (0.6 + 0.4 * ease.back(k))), { tag });
  const shake = (o, tag) => { const x = o.userData.x0 === undefined ? (o.userData.x0 = o.position.x) : o.userData.x0; tween(0.5, k => { o.position.x = x + Math.sin(k * 25) * 0.08 * (1 - k); }, { tag }); };

  // coloured bits: sparkles and confetti
  const BITS = 220, bits = new T.InstancedMesh(new T.BoxGeometry(0.1, 0.1, 0.025), new T.MeshStandardMaterial({ roughness: 0.5 }), BITS), bitList = []; bits.frustumCulled = false; bits.count = 0;
  const DOTS = 900, dots = new T.InstancedMesh(new T.SphereGeometry(0.042, 10, 8), new T.MeshStandardMaterial({ roughness: 0.6 }), DOTS); dots.frustumCulled = false; dots.count = 0;
  const M4 = new T.Matrix4(), Q = new T.Quaternion(), E3 = new T.Euler(), P3 = new T.Vector3(), S3 = new T.Vector3(), COL = new T.Color();
  bits.setColorAt(0, COL); dots.setColorAt(0, COL);
  function burst(x, y, z, n, colors, power, lift) { if (calm) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { if (bitList.length >= BITS) bitList.shift(); const a = Math.random() * 6.28, v = (0.5 + Math.random()) * (power || 1.6); bitList.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v + (power || 1.6) * 0.8 + (lift || 0), vz: Math.random() * 1.4, t: 0, life: 0.7 + Math.random() * 0.7 * (power > 3 ? 2.4 : 1), c: colors[i % colors.length], r: Math.random() * 9 }); } }
  function runBits(dt) {
    let i = 0;
    for (const b of bitList.slice()) { b.t += dt; if (b.t > b.life) { bitList.splice(bitList.indexOf(b), 1); continue; } b.vy -= 6.5 * dt; b.vx *= 0.985; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const s = Math.min(1, (b.life - b.t) * 3); M4.compose(P3.set(b.x, b.y, b.z), Q.setFromEuler(E3.set(b.r + b.t * 7, b.t * 5, b.r)), S3.set(s, s, s)); bits.setMatrixAt(i, M4); bits.setColorAt(i, COL.set(b.c)); i++; }
    bits.count = i; bits.instanceMatrix.needsUpdate = true; if (bits.instanceColor) bits.instanceColor.needsUpdate = true;
  }
  const trail = { n: 0, clear() { this.n = 0; dots.count = 0; }, add(x, y, c) { if (this.n >= DOTS) return; M4.compose(P3.set(x, y, 0.012), Q.identity(), S3.set(1, 1, 0.45)); dots.setMatrixAt(this.n, M4); dots.setColorAt(this.n, COL.set(c)); dots.count = ++this.n; dots.instanceMatrix.needsUpdate = true; dots.instanceColor.needsUpdate = true; } };
  const tint = l => Toy.isBubble(l) ? '#ffffff' : Look.KIND[l[0]];
  const PARTY = ['#ff5f93', '#ffc92e', '#4fa8ff', '#5ccf63', '#b07cff', '#ff9d3c'];

  /* ---------- putting a level on the stage ---------- */
  const drop1 = (from, o) => { if (o) { from.remove(o); Look.free(o); } };
  function clearStage() { if (Fly) Fly.stop(); if (root) { spot(null); root.remove(dots, glow); } drop1(scene, root); drop1(V.top, trayBox); if (G.drag) drop1(V.top, G.drag.node); drop1(scene, G.stand); G.stand = null; drop1(scene, hero); root = trayBox = hero = null; tweens = []; bitList.length = 0; trail.clear(); $('counts').innerHTML = ''; hand(null); G.actors = []; G.extra = []; G.slots = []; G.drag = G.picked = null; G.cursor = null; }

  // A queue: the first sits on the flower, the others wait above, a little smaller. queue(q) is the height of number q (also in between).
  const tall = L => L.tall === undefined ? (L.tall = L.cols.some(c => c.in.length > 1 && c.in.some(l => l.length > 1)) ? 0.13 : 0) : L.tall;
  const queue = (L, q) => q <= 1 ? q * (0.76 + tall(L)) : 0.76 + tall(L) + (q - 1) * (0.56 + tall(L)), small = q => 1 - 0.3 * Math.min(1, q);
  const seat = (a, q) => a.up ? [X(G.L, a.c), -G.L.h / 2 - 0.72 - queue(G.L, q), ZB + 0.06, small(q)] : [X(G.L, a.c), G.L.h / 2 + 0.66 + queue(G.L, q), ZB + 0.06, small(q)];
  const potY = () => -G.L.h / 2 - 0.62, roofY = () => G.L.h / 2 + 0.66;

  function actor(look, o) {
    const a = Object.assign({ look: null, node: new T.Group(), body: new T.Group(), t0: Math.random() * 9 }, o); a.node.add(a.body); root.add(a.node);
    a.wear = l => { if (l === a.look) return; a.look = l; drop1(a.body, a.skin); a.skin = Look.creature(l); a.eyes = []; a.skin.traverse(q => { if (q.userData.eyes) a.eyes.push(...q.userData.eyes.map(e => [e, e.scale.y])); }); a.body.add(a.skin); if (a.up && !a.float) { a.float = Look.balloon(['#ff5964', '#8b5cf6', '#ff9d3c'][a.c % 3]); a.node.add(a.float); } };
    a.wear(look); return a;
  }

  function stageLevel(L, keep) {
    clearStage();
    G.L = Toy.prepare(L); G.placed = []; G.phase = 'idle'; G.seen = null; G.answers = null; G.tries = 0; G.turned = 0; idle = 0;
    V.sky(L.sky || 'noon');
    root = new T.Group(); scene.add(root); root.add(dots); scene.add(bits);
    root.add(Look.board(L, Look.SKY[L.sky || 'noon'].board)); G.auto = 0; G.rest = 0;
    G.nodes = new Map(); G.pots = {}; G.perches = {}; G.flowers = {};
    for (const p of L.nails) addToy(p);
    L.cols.forEach((col, c) => {
      if (col.in.length || L.any) { const f = Look.flower(c); f.position.set(X(L, c), roofY(), 0); root.add(f); G.flowers[c] = f; }
      if (col.upIn.length) { const f = Look.flower(c + 2); f.position.set(X(L, c), -L.h / 2 - 0.72, 0); root.add(f); }
      if (col.out !== null) { const f = Look.pot(col.out); f.position.set(X(L, c), potY(), 0); root.add(f); G.pots[c] = f; }
      if (col.upOut !== null) { const f = Look.perch(col.upOut); f.position.set(X(L, c), roofY(), 0); root.add(f); G.perches[c] = f; }
    });
    if (L.hide) { const [c, r, w, h] = L.hide; G.curtain = Look.curtains(w, h); G.curtain.position.set(X(L, c) + (w - 1) / 2, Y(L, r) - (h - 1) / 2, 0); root.add(G.curtain); } else G.curtain = null;
    const q = {}; G.start = Toy.startOf(L);
    G.start.forEach((s, i) => { const k = (s.up ? 'u' : 'd') + s.c; q[k] = (q[k] || 0) + 1; const a = actor(s.look, { c: s.c, up: s.up, q: q[k] - 1, i }); G.actors.push(a); });
    G.ribbons = (L.pals || []).map(([a, b]) => { const g = new T.Group(), col = PARTY[rootOf(L, a) % 6]; g.userData = { a: G.actors.find(x => x.c === a), b: G.actors.find(x => x.c === b), beads: [] }; for (let i = 0; i < 9; i++) { const m = new T.Mesh(Look.SPHERE, Look.shiny(i === 4 ? '#ff3f6e' : col)); m.scale.setScalar(i === 4 ? 0.1 : 0.055); m.castShadow = true; g.add(m); g.userData.beads.push(m); } root.add(g); return g; });
    const names = []; for (const s of L.tray || []) { const k = Toy.sort(s); let x = names.find(y => y.k === k); if (!x) names.push(x = { k, s, total: 0 }); x.total++; }
    G.slots = names;
    trayBox = new T.Group(); V.top.add(trayBox);
    layout();
    for (const a of G.actors) { place(a, seat(a, a.q)); pop(a.node, small(a.q), 'a' + a.i); }
    if (keep) for (const k of keep) { const z = Toy.parse(k[0]), p = Toy.piece(z.type, k[1], k[2], z.a, z.d); if (left(Toy.sort(k[0])) > 0 && Toy.canPut(L, G.placed, p)) put(p, true); }
    status();
  }
  const rootOf = (L, i) => { const g = {}; (L.pals || []).forEach(([a, b]) => { const x = g[a] === undefined ? a : g[a], y = g[b] === undefined ? b : g[b], m = Math.min(x, y); for (const k in g) if (g[k] === x || g[k] === y) g[k] = m; g[a] = g[b] = m; }); return g[i] === undefined ? i : g[i]; };
  function place(a, p) { a.node.position.set(p[0], p[1], p[2]); a.node.scale.setScalar(p[3] || 1); }

  // Fit board, tray and buttons on the screen, whatever its shape.
  function layout() {
    V.size();
    if (G.mode === 'shelf') return heroLayout(); if (G.mode === 'rush') return Fly.layout();
    const L = G.L, W = V.W, H = V.H, wide = W > H * 1.02, qs = Math.max(1, ...L.cols.map(c => c.in.length)), us = Math.max(0, ...L.cols.map(c => c.upIn.length));
    const many = G.slots.length > 6, sheet = !$('sign').hidden, barH = (L.tune ? 126 : 66) + (sheet ? L.tune ? 50 : 38 : 0);
    let up = 1.35 + queue(L, qs - 1) - (qs > 1 ? 0.12 : 0), down = us ? 1.5 : 1.28; if (L.back) up = down = Math.max(up, down);
    const bw = L.w + (L.hide ? 1.6 : 1.35), bh = L.h + up + down, has = G.slots.length > 0;
    const col = wide && has ? Math.min(310, Math.max(150, W * (many ? 0.24 : 0.2))) : 0, row = wide || !has ? 0 : many ? Math.min(H * 0.36, 330) : Math.min(H * 0.3, 128), gap = wide && has ? 22 : 0;
    const box = { x: 8, y: barH, w: W - 16 - col - gap, h: H - barH - row - (wide ? 6 : 4) }, s = Math.min(box.w / bw, box.h / bh, 132) * 0.97;
    // the tray: as large as the toys on the board, close beside it (or under it, on a tall screen)
    const room = wide ? { w: col, h: Math.min(H - barH - 96, Math.max(150, bh * s * (many ? 1 : 0.86))) } : { w: W - 30, h: row - 26 }; let best = null;
    if (has) {
      const items = G.slots.map(x => Toy.TYPES[Toy.parse(x.s).type].w), n = items.length;
      for (let rows = 1; rows <= n; rows++) { const lines = [[]], full = items.reduce((a, b) => a + b, 0) / rows; for (const w of items) { const l = lines[lines.length - 1]; if (l.length && lines.length < rows && l.reduce((a, b) => a + b, 0) + w / 2 > full) lines.push([w]); else l.push(w); } const ww = Math.max(...lines.map(l => l.reduce((a, b) => a + b + 0.3, 0.2))), hh = lines.length * 1.26 + 0.14, k = Math.min(room.w / ww, room.h / hh, s * 1.02, 112); if (!best || k > best.k + 0.5) best = { k, lines, ww, hh }; }
    }
    const tw = best ? best.ww * best.k : 0, th = best ? best.hh * best.k : 0, left = wide ? Math.max(8, (W - bw * s - gap - tw) / 2) : (W - bw * s) / 2;
    const px = left + bw * s / 2, cx = (W / 2 - px) / s, yc = (up - down) / 2, cy = yc + (box.y + box.h / 2 - H / 2) / s, midY = H / 2 + cy * s;
    V.frame(s, cx, cy); G.fit = { s, up, down };
    const low = -L.h / 2 - down + 0.1, k0 = Look.SKY[L.sky || 'noon']; drop1(scene, G.stand);
    const e = L.w / 2, list = [[-e - 0.25, e + 0.25, -L.h / 2 - 0.25, L.h / 2 + 0.25], [-e - 0.57, -e - 0.37, low, 0], [e + 0.37, e + 0.57, low, 0]];
    L.cols.forEach((q, c) => { if (q.out !== null) list.push([X(L, c) - 0.4, X(L, c) + 0.5, 0, 0, 0, 0.85]); });
    G.stand = Look.stand(L.w, -low, k0.board); G.stand.add(Look.cast(list, low, Look.mix(k0.ground, '#04180c', 0.84)));
    scene.add(G.stand);
    const nx = $('next').style, cl = $('clear').style, at0 = best ? [wide ? left + bw * s + gap + tw / 2 : W / 2, wide ? Math.max(barH + th / 2 + 8, Math.min(H - th / 2 - 74, midY)) : H - row / 2 - 2] : wide ? [Math.min(W - 64, left + bw * s + 62), midY] : [W / 2, H - 62];
    nx.left = at0[0] + 'px'; nx.top = at0[1] + 'px'; cl.left = (wide ? at0[0] : W - 32) + 'px'; cl.top = (wide ? at0[1] + th / 2 + 44 : H - row - 26) + 'px';
    while (trayBox.children.length) drop1(trayBox, trayBox.children[0]);
    $('counts').innerHTML = ''; G.tray = best && { x: at0[0] - tw / 2, y: at0[1] - th / 2, w: tw, h: th };
    if (!best) return;
    const k = best.k, zt = 1.5, x0 = at0[0], y0 = at0[1]; let i0 = 0;
    const unit = V.at(1, 0, zt)[0] - V.at(0, 0, zt)[0], mid = V.at(x0, y0, zt - 0.12);
    const plank = new T.Mesh(Look.slab(tw * unit + 0.1, th * unit + 0.1, 0.22, 0.22, 0.06), Look.mat('#ffdf9f', { roughness: 0.6 })); plank.position.set(mid[0], mid[1], zt - 0.16); plank.receiveShadow = true; trayBox.add(plank);
    const edge = new T.Mesh(Look.slab(tw * unit + 0.28, th * unit + 0.28, 0.16, 0.28, 0.06), Look.mat('#d98a45', { roughness: 0.55 })); edge.position.set(mid[0], mid[1], zt - 0.27); edge.castShadow = true; trayBox.add(edge);
    let i = i0;
    best.lines.forEach((l, r) => {
      let x = x0 - (l.reduce((a, b) => a + b + 0.3, -0.3) * k) / 2; const y = y0 - th / 2 + (r * 1.26 + 0.7) * k;
      for (const w of l) { const q = G.slots[i++]; q.px = x + w * k / 2; q.py = y; q.w = w; q.size = k * unit; const z = Toy.parse(q.s), node = Look.toy(Toy.piece(z.type, 0, 0, z.a, z.d)), at = V.at(q.px, q.py, zt); node.position.set(at[0], at[1], zt - 0.05); node.scale.setScalar(q.size * 0.94); q.node = node; trayBox.add(node); const bed = new T.Mesh(Look.slab((w * 1.02 + 0.06) * q.size, 1.06 * q.size, 0.03, 0.2 * q.size, 0.01), Look.mat('#f2c67c', { roughness: 0.7 })); bed.position.set(at[0], at[1], zt - 0.05); bed.receiveShadow = true; trayBox.add(bed); q.k = Toy.sort(q.s); q.hit = { x: q.px - w * k / 2 - 6, y: y - k * 0.64, w: w * k + 12, h: k * 1.28 }; if (!L.any) { const b = document.createElement('span'); b.style.left = q.px + w * k / 2 - 4 + 'px'; b.style.top = y - k * 0.42 + 'px'; $('counts').append(b); q.badge = b; } x += (w + 0.3) * k; }
    });
    count();
  }
  const used = k => G.placed.filter(p => p.type + p.a === k).length;
  const left = k => G.L.any ? 9 : (G.slots.find(x => x.k === k) || { total: 0 }).total - used(k) - (G.drag && G.drag.k === k ? 1 : 0);
  function count() {
    for (const q of G.slots) { const n = left(q.k); q.node.visible = n > 0; if (q.badge) { q.badge.hidden = n < 2; q.badge.textContent = '×' + n; } }
    $('clear').hidden = !G.placed.length || G.phase !== 'idle';
  }

  /* ---------- toys on the board ---------- */
  const key = p => p.c + ',' + p.r, centre = p => [X(G.L, p.c) + (Toy.TYPES[p.type].w - 1) / 2, Y(G.L, p.r)];
  function addToy(p) { const n = Look.toy(p), [x, y] = centre(p); n.position.set(x, y, 0); root.add(n); G.nodes.set(key(p), n); return n; }
  function put(p, quiet) {
    G.placed.push(p); for (const z of Toy.copies(G.L, p)) { const n = addToy(z); if (!quiet) tween(0.28, k => { n.position.z = (1 - ease.out(k)) * 0.8; n.scale.setScalar(1 + 0.12 * Math.sin(k * 3.14)); }); }
    if (!quiet) { Sound.play('click', { vol: 0.55 }); Sound.play('wood1', { vol: 0.5, wait: 0.05, rate: 0.9 + Math.random() * 0.25 }); }
    changed();
  }
  function lift(p) { for (const z of Toy.copies(G.L, p)) { const n = G.nodes.get(key(z)); drop1(root, n); G.nodes.delete(key(z)); } G.placed = G.placed.filter(q => q !== p); changed(); }
  const live = () => G.phase === 'run' && G.L.any, past = () => Toy.past(G.res, G.tau + 0.05), still = p => Toy.open(G.L, past(), p);
  function relive() {                           // the machine has changed below them: work out the rest of the fall again
    G.verdict = Toy.judge(G.L, G.placed); const res = G.verdict.res; G.who = res.balls.map((b, i) => { const a = G.who[i] || null; if (a) a.ball = b; return a; }); G.res = res; seatAll(res, 'run'); G.tau0 = res.end + 1.15;
  }
  const arm = () => { G.auto = (G.mode === 'play' || G.mode === 'dice') && G.slots.length && G.phase === 'idle' && G.slots.every(q => left(q.k) === 0) ? 0.6 : 0; };   // the last toy is on: off they go
  function changed() { if (live()) { dirty = true; hand(null); count(); relive(); return; } G.rest = 0; trail.clear(); dirty = true; hand(null); idle = 0; count(); if (G.bells) tuneStrip(); }
  function turn(p) {
    if (!Toy.TYPES[p.type].turn) { const n = G.nodes.get(key(p)); tween(0.3, k => { n.rotation.z = Math.sin(k * 12.6) * 0.09 * (1 - k); }); Sound.play('tap', { vol: 0.4 }); return; }
    lift(p); p.d = 1 - p.d; put(p, true); Sound.play('wood2', { vol: 0.5 }); Sound.play('click', { vol: 0.3, wait: 0.06 });
    for (const z of Toy.copies(G.L, p)) { const n = G.nodes.get(key(z)); tween(0.26, k => { const q = ease.out(k); n.scale.set(Math.abs(-1 + 2 * q) * 0.98 + 0.02, 1, 1); }); }
  }
  function cellAt(x, y, p) {                    // the nearest place where p fits
    const L = G.L, seen = live() ? past() : null, w = Toy.TYPES[p.type].w, fc = x + L.w / 2 - w / 2, fr = L.h / 2 - y - 0.5; let best = null;
    for (let c = Math.floor(fc) - 1; c <= Math.floor(fc) + 2; c++) for (let r = Math.floor(fr) - 1; r <= Math.floor(fr) + 2; r++) { const far = Math.hypot(c - fc, r - fr); if (far > 0.95 || (best && far >= best.far)) continue; const q = Object.assign({}, p, { c, r }); if (Toy.canPut(L, G.placed, q) && (!seen || Toy.open(L, seen, q))) best = { far, c, r }; }
    return best && { c: best.c, r: best.r };   // only the place: a toy's own d is the way it faces
  }
  const glow = new T.Group(), glowMat = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.62, depthWrite: false });
  function spot(list) { while (glow.children.length) drop1(glow, glow.children[0]); if (!list) return; for (const z of list) { const w = Toy.TYPES[z.type].w, m = new T.Mesh(Look.slab(w - 0.06, 0.94, 0.02, 0.2, 0.005), glowMat), [x, y] = centre(z); m.position.set(x, y, 0.02); glow.add(m); } if (root && glow.parent !== root) root.add(glow); }

  /* ---------- the pointer ---------- */
  const mouse = { x: 0, y: 0, in: false };
  const pieceAt = (x, y) => { const [wx, wy] = V.at(x, y, 0.25), c = Math.floor(wx + G.L.w / 2), r = Math.floor(G.L.h / 2 - wy); for (const p of G.placed.concat(G.L.nails)) for (const z of Toy.copies(G.L, p)) if (Toy.cellsOf(z).some(q => q[0] === c && q[1] === r)) return { p, z }; return null; };
  const slotAt = (x, y) => G.slots.find(q => x > q.hit.x && x < q.hit.x + q.hit.w && y > q.hit.y && y < q.hit.y + q.hit.h);
  $('view').addEventListener('pointerdown', e => {
    if (G.mode === 'rush') return Fly.down(e); Sound.wake(); if (G.mode === 'shelf' || G.drag) return;
    const x = e.clientX, y = e.clientY, q = slotAt(x, y); idle = 0; hand(null); G.auto = 0; G.rest = 0;
    if (G.phase !== 'idle') {
      if (['win', 'turning'].includes(G.phase)) return;
      const on = pieceAt(x, y), toy = (q && left(q.k) > 0) || (on && !on.p.nailed);
      if (live()) { if (on && !on.p.nailed && !still(on.p)) reset(true); }   // too late for that one
      else if (!toy && G.phase !== 'sad') { G.speed = G.speed > 1 ? 1 : QUICK; return; }                              // a tap anywhere else: hurry up
      else reset(true);
    }
    try { $('view').setPointerCapture(e.pointerId); } catch (err) { /* synthetic event */ }
    if (q && left(q.k) > 0) { const z = Toy.parse(q.s); G.press = { x, y, q, p: Toy.piece(z.type, -9, -9, z.a, z.d), id: e.pointerId, touch: e.pointerType !== 'mouse' }; return; }
    if (G.picked) { const [wx, wy] = V.at(x, y, 0.25), c = cellAt(wx, wy, G.picked.p); if (c && !pieceAt(x, y)) { const p = Object.assign({}, G.picked.p, c); unpick(); put(p); arm(); return; } unpick(); }
    const hit = pieceAt(x, y);
    if (hit) { if (hit.p.nailed) { turnNo(hit.z); return; } G.press = { x, y, p: hit.p, on: true, id: e.pointerId, touch: e.pointerType !== 'mouse' }; return; }
    if (G.phase !== 'idle') return;
    const [wx, wy] = V.at(x, y, ZB), a = G.actors.find(a => Math.hypot(a.node.position.x - wx, a.node.position.y - wy) < 0.55), c = Math.floor(wx + G.L.w / 2), above = wy > G.L.h / 2 && wy < G.L.h / 2 + 1.3 && c >= 0 && c < G.L.w;
    if (G.L.any) { if (above) swapHead(c); } else if (a || (above && G.L.cols[c].in.length)) go();      // tap an animal and they set off
  });
  function turnNo(z) { const n = G.nodes.get(key(z)); tween(0.3, k => { n.position.z = 0.1 * Math.sin(k * 3.14); }); Sound.play('tap2', { vol: 0.5 }); }
  $('view').addEventListener('pointermove', e => {
    if (G.mode === 'rush') return Fly.drag(e);
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = true; const d = G.press; if (!d || d.id !== e.pointerId) return; d.far = Math.max(d.far || 0, Math.hypot(e.clientX - d.x, e.clientY - d.y));
    if (!G.drag && d.far > (d.touch && d.on ? 14 : 7)) { if (d.on) lift(d.p); unpick(); G.drag = { p: d.p, k: d.p.type + d.p.a, node: Look.toy(d.p), touch: d.touch }; V.top.add(G.drag.node); count(); Sound.play('tap', { vol: 0.35 }); }
    if (G.drag) dragTo(e.clientX, e.clientY);
  });
  function dragTo(x, y) {
    const g = G.drag, rise = g.touch ? V.s * 0.55 : 0, z = 1.1, at = V.at(x, y - rise, z); g.node.position.set(at[0], at[1], z); g.node.rotation.z = Math.sin(clock * 7) * 0.025;
    const w = V.at(x, y - rise, 0.2); g.cell = cellAt(w[0], w[1], g.p); spot(g.cell ? Toy.copies(G.L, Object.assign({}, g.p, g.cell)) : null);
  }
  function drop(e) {
    if (G.mode === 'rush') return Fly.up(e);
    const d = G.press; if (!d || (e && d.id !== e.pointerId)) return; G.press = null; spot(null);
    if (!G.drag) { if (e && e.type === 'pointerup') { if (d.on) { if (!live() || still(d.p)) { turn(d.p); arm(); } else turnNo(d.p); } else pick(d.q); } return; }
    const g = G.drag; G.drag = null; drop1(V.top, g.node);
    if (d.on && d.far < V.s * 0.4 && e.type === 'pointerup' && (!live() || still(g.p))) { put(g.p, true); turn(g.p); arm(); return; }      // it hardly moved: a tap by an unsteady finger
    if (g.cell && live() && !still(Object.assign({}, g.p, g.cell))) g.cell = null;
    if (g.cell && e.type === 'pointerup') { put(Object.assign(g.p, { c: g.cell.c, r: g.cell.r })); arm(); } else { Sound.play('tap2', { vol: 0.4 }); count(); }
  }
  $('view').addEventListener('pointerup', drop); $('view').addEventListener('pointercancel', drop); $('view').addEventListener('pointerleave', () => { mouse.in = false; });
  function pick(q) { const z = Toy.parse(q.s); G.picked = { q, p: Toy.piece(z.type, -9, -9, z.a, z.d) }; Sound.play('tap', { vol: 0.4 }); }
  function unpick() { if (G.picked && G.picked.q.node) G.picked.q.node.rotation.z = 0; G.picked = null; }

  /* ---------- go! ---------- */
  function go() {
    if (G.phase === 'win') return; G.auto = 0;
    if (G.phase !== 'idle') { G.speed = G.speed > 1 ? 1 : QUICK; return; }
    hand(null); unpick(); trail.clear(); $('sign').hidden = true;
    for (const p of G.placed.concat(G.L.nails)) for (const z of Toy.copies(G.L, p)) if (z.type === 'flip') Look.setSide(G.nodes.get(key(z)), z.d);
    G.verdict = Toy.judge(G.L, G.placed); play(G.verdict.res, G.start.map((s, i) => G.actors[i]), 'run');
    G.speed = 1; count(); if (G.bells) tuneStrip();
  }
  function play(res, who, phase) {
    G.phase = phase; G.res = res; G.tau = -LEAD; G.who = res.balls.map((b, i) => { const a = who[i]; if (a) { a.ball = b; a.k = -1; a.end = false; a.roll = 0; a.mid = -1; return a; } return null; });
    seatAll(res, phase); G.tau0 = res.end + 1.15;
  }
  function seatAll(res, phase) {                // who lands where
    const seats = {}; G.spotOf = {};
    for (const x of res.landings) {
      const k = (x.up ? 'u' : 'd') + x.c, pot = x.up ? G.perches[x.c] : G.pots[x.c], list = seats[k] = seats[k] || { n: 0, took: new Set() }, all = res.landings.filter(y => y.up === x.up && y.c === x.c).length;
      let to; const base = x.up ? [X(G.L, x.c), roofY()] : [X(G.L, x.c), potY()], want = pot && pot.userData.spots.length && !pot.userData.guess ? pot.userData.spots : null;
      if (phase === 'back') { const s = Look.spots(all)[list.n++]; to = { x: base[0] + s[0], y: roofY() + s[1], s: s[2], ok: x.c === x.from && x.look === x.look0 }; }
      else if (want) { const i = want.findIndex((w, j) => w.look === x.look && !list.took.has(j)); if (i >= 0) { list.took.add(i); to = { x: base[0] + want[i].x, y: base[1] + want[i].y, s: want[i].s, ok: true }; } else { const n = list.n++; to = { x: base[0] + (n % 2 ? -0.3 : 0.3), y: base[1] + 0.5 + Math.floor(n / 2) * 0.3, s: 0.72, ok: false }; } }
      else if (pot) { const s = Look.spots(Math.min(all, 6))[list.n++ % 6]; to = { x: base[0] + s[0], y: base[1] + 0.07 + s[1], s: s[2], ok: true }; }
      else if (x.up) to = { x: base[0], y: base[1] + 0.1, s: 1, ok: false };
      else { const n = list.n++; to = { x: base[0] + n * 0.35, y: -G.L.h / 2 - G.fit.down + 0.42, z: 0.95 + n * 0.1, s: 1, ok: false }; }
      G.spotOf[x.ball] = to;
    }
  }

  const toyOf = st => st.p && G.nodes.get(key(st.p));
  function noise(st) {
    const n = toyOf(st), r = 0.92 + Math.random() * 0.16; if (!st.p) return; const P = n ? n.userData.parts : {};
    switch (st.p.type) {
      case 'ramp': case 'cross': Sound.play('wood1', { vol: 0.3, rate: r * (st.c === st.to ? 1.25 : 1) }); break;
      case 'twin': for (const q of [-1, 1]) if (P['b' + q]) tween(0.55, k => { P['b' + q].position.y = -0.235 + 0.16 * Math.sin(k * 3.14); }, { wait: 0.2 }); Sound.play('wood2', { vol: 0.5, rate: 1.3 }); Sound.play('wood1', { vol: 0.45, rate: 1.7, wait: 0.16 }); if (P.cap) tween(0.5, k => { P.cap.scale.set(1 + 0.2 * Math.sin(k * 9) * (1 - k), 1 - 0.35 * Math.sin(k * 9) * (1 - k), 1); }); break;
      case 'door': Sound.play('click', { vol: 0.3, rate: r }); if (P.badge) tween(0.3, k => P.badge.scale.setScalar(1 + 0.2 * Math.sin(k * 3.14))); break;
      case 'flip': Sound.play('tap', { vol: 0.5, rate: r }); break;
      case 'hole': Sound.play('zip', { vol: 0.35, rate: 1.4 }); break;
      case 'bell': Sound.bell(+st.p.a); if (P.bell) tween(0.9, k => { P.bell.rotation.z = Math.sin(k * 22) * 0.4 * (1 - k); }); ring(+st.p.a); break;
      default: break;
    }
  }
  function middle(a, st) {                      // what happens halfway through a toy
    if (!st.p) return; const n = toyOf(st), P = n ? n.userData.parts : {}, [x, y, z] = a.node.position.toArray();
    if (st.out !== a.look) a.wear(st.out);
    const w = new T.Vector3(x, y, z).applyMatrix4(root.matrixWorld);
    switch (st.p.type) {
      case 'hoop': case 'hat': case 'wand': Sound.play('sparkle', { vol: 0.35, rate: st.p.type === 'wand' ? 1.5 : 1.15 }); burst(w.x, w.y, 0.8, 12, [tint(st.out), '#ffffff', '#ffe45c']); if (P.ring) tween(0.35, k => { P.ring.scale.setScalar(1 + 0.16 * Math.sin(k * 3.14)); }); break;
      case 'wheel': Sound.play('ratchet', { vol: 0.25, rate: 2 }); burst(w.x, w.y, 0.8, 8, [tint(st.out), '#ffffff']); if (P.wheel) { const r0 = P.wheel.rotation.z, d = st.up ? -1 : 1; tween(0.5, k => { P.wheel.rotation.z = r0 + d * ease.out(k) * 2.0944; P.wheel.children.forEach(c => { if (c.userData.keep) c.rotation.z = -P.wheel.rotation.z; }); }, { tag: P.wheel.uuid }); } break;
      case 'twin': if (!st.born) burst(w.x, w.y + 0.1, 0.9, 14, [tint(st.out), '#ffffff', '#ff8f9c']); break;
      case 'cactus': if (Toy.isBubble(st.look) && !st.born) { Sound.play('click', { vol: 0.6, rate: 1.7 }); burst(w.x, w.y, 0.9, 14, ['#ffffff', '#bff0ff', '#ffd6f2']); } if (P.cactus) tween(0.4, k => { P.cactus.rotation.z = Math.sin(k * 14) * 0.14 * (1 - k); }); break;
      case 'flip': if (n) { const d = st.to - st.p.c, pl = P.plank, from = d ? -0.42 : 0.42; tween(0.24, k => { pl.rotation.z = from * (1 - 2 * ease.back(k)); }, { tag: pl.uuid }); } break;
      case 'hole': if (st.jump !== undefined) Sound.play('sparkle', { vol: 0.2, rate: 1.9 }); break;
      default: break;
    }
  }
  const MID = { twin: 0.3, hole: 0.42 };
  function act(a, dt) {                         // put one critter where it should be now
    const b = a.ball, t = G.tau, back = G.phase === 'back', dir = b.up ? 1 : -1, edge = b.up ? -G.L.h / 2 : G.L.h / 2, n = a.node;
    let i = b.steps.length - 1; while (i >= 0 && b.steps[i].t > t) i--;
    let x, y, z, s = 1;
    if (i < 0) {                                // still waiting, or just setting off
      const s0 = b.t0 - LEAD, from = back ? [a.home.x, a.home.y, a.home.z] : seat(a, Math.max(0, Math.min(a.q, a.q - (t + LEAD) / (G.L.beat || 1.1)))), k = Math.max(0, Math.min(1, (t - s0) / (b.steps[0].t - s0)));
      x = from[0] + (X(G.L, b.c0) - from[0]) * Math.min(1, k * 1.6); y = from[1] + (edge - from[1]) * k * k + (k > 0 && k < 1 ? -dir * 0.3 * Math.sin(k * 3.14) * (1 - k) : 0); z = from[2] + (ZB - from[2]) * k; s = back ? a.home.s + (1 - a.home.s) * k : from[3];
    } else {
      const st = b.steps[i], nt = b.steps[i + 1] ? b.steps[i + 1].t : b.end ? b.end.t : st.t + 1, dur = st.jump !== undefined ? nt - st.t : nt - st.t, q = t - st.t, m = MID[st.p && st.p.type] || 0.5;
      let u = q < m ? q : m + (1 - m) * (q - m) / Math.max(0.01, dur - m); if (st.jump !== undefined) u = q / dur; u = Math.min(1, u);
      if (i !== a.k) { if (a.k >= 0 && a.mid !== a.k) middle(a, b.steps[a.k]); a.k = i; if (!st.born) noise(st); if (st.look !== a.look && !st.born) a.wear(st.look); }
      if (u >= m && a.mid !== i) { a.mid = i; middle(a, st); }
      if (b.end && t >= b.end.t) {              // home
        const to = b.end.dizzy ? { x: n.position.x, y: n.position.y, z: 0.9, s: 1, ok: false } : G.spotOf[b.id] || { x: X(G.L, b.end.c), y: -dir * edge, s: 1 }, k = Math.min(1, (t - b.end.t) / 0.62), zz = to.z === undefined ? 0.46 : to.z, ey = b.up ? G.L.h / 2 : -G.L.h / 2;
        if (!a.end) { a.end = true; a.to = to; a.roll = Math.round(a.roll / 6.2832) * 6.2832; landed(a, b, to); }
        x = X(G.L, b.end.c) + (to.x - X(G.L, b.end.c)) * Math.min(1, k * 1.5); y = b.up && !back ? ey + (to.y - ey) * ease.out(k) : ey + (to.y - ey) * (b.up ? ease.out(k) : ease.bounce(k)); if (back) y = ey + (to.y - ey) * ease.bounce(k); z = ZB + (zz - ZB) * k; s = 1 + (to.s - 1) * k; if (b.end.dizzy) { x = to.x; y = to.y; }
        a.home = { x: to.x, y: to.y, z: zz, s: to.s };
      } else {
        const o = Look.along(st, u), cc = st.jump !== undefined && u >= 0.42 ? [X(G.L, st.to), Y(G.L, st.jump)] : st.p ? centre(st.p) : [X(G.L, st.c), Y(G.L, st.r)], nx = cc[0] + o[0], ny = cc[1] + o[1];
        if (st.jump === undefined) a.roll -= (nx - (a.px === undefined ? nx : a.px)) * 6.2832; a.px = nx; x = nx; y = ny; z = o[2]; s = o[3];
        if (st.p && st.p.type === 'cactus' && Toy.isBubble(st.look) && u > 0.5) s *= 0.6 + 0.4 * Math.min(1, (u - 0.5) * 2.5);
        n.visible = !st.born || u >= m;
        if (n.visible && Math.floor(t / 0.1) !== a.tick && s > 0.5) { a.tick = Math.floor(t / 0.1); trail.add(x, y, tint(a.look)); }
      }
    }
    n.position.set(x, y, z); n.scale.setScalar(Math.max(0.001, s));
    n.rotation.z = -root.rotation.z + (a.end && a.to && !a.to.ok ? Math.sin(clock * 9 + a.t0) * 0.16 : 0); a.body.rotation.z = a.up && !back ? 0 : a.roll;
    if (b.end && b.end.dizzy && t > b.end.t) a.body.rotation.z = clock * 9;
  }
  function landed(a, b, to) {
    const pot = b.up ? G.perches[b.end.c] : G.pots[b.end.c];
    if (G.phase === 'back') { to.ok ? Sound.land(b.end.c + 3) : Sound.play('tap2', { vol: 0.6 }); return; }
    if (to.ok) { Sound.land(b.end.c + (b.up ? 5 : 0)); if (pot) tween(0.3, k => { pot.scale.set(1 + 0.1 * Math.sin(k * 6.3) * (1 - k), 1 - 0.14 * Math.sin(k * 6.3) * (1 - k), 1); }); if (pot && pot.userData.spots.length) burst(to.x, to.y + 0.2, 1, 6, [tint(b.end.look), '#fff3b0']); } else { Sound.play('tap2', { vol: 0.7, rate: 0.8 }); if (pot) shake(pot, 'pot' + b.end.c); }
  }

  function finish() {
    const v = G.verdict;
    if (G.phase === 'run' && G.L.back && v.back) {   // everybody is down: turn the toy over and send them home
      G.phase = 'turning'; Sound.play('ratchet', { vol: 0.5 }); for (const a of G.who) if (a) a.node.visible = true;
      const ls = v.res.landings; tween(1.25, k => { root.rotation.z = ease.inout(k) * Math.PI; for (const a of G.who) if (a) a.node.rotation.z = -root.rotation.z; }, { wait: 0.35, done: () => { G.turned = 1; for (const q of G.nodes.values()) if (q.userData.p.type === 'flip') Look.setSide(q, q.userData.p.d); root.updateMatrixWorld(); play(v.back.res, ls.map(x => G.who[x.ball]), 'back'); } });
      return;
    }
    if (G.L.any) { G.phase = 'rest'; tween(0.9, () => {}, { done: () => reset() }); return; }
    if (v.win) return win();
    G.phase = 'sad'; G.tries++; Sound.oops(); say(word('Not yet. Try again!'));
    if (v.cols) for (const c in v.cols) if (!v.cols[c] && G.pots[c]) shake(G.pots[c], 'pot' + c);
    for (const c in v.roof) if (!v.roof[c] && G.perches[c]) shake(G.perches[c], 'perch' + c);
    for (const [a, b] of v.bad || []) for (const q of [a, b]) { const x = G.actors.find(z => z.c === q); if (x && x.to) x.to.ok = false; }
    if (G.L.tune && v.played !== G.L.tune) { $('tune').classList.remove('no'); void $('tune').offsetWidth; $('tune').classList.add('no'); }
    if (G.L.hide) { remember(v.res); for (const x of v.res.landings) if (x.c > 3) { const want = (G.seen[x.c] || '').split(' '); if (!want.includes(x.look) && G.pots[x.c]) shake(G.pots[x.c], 'pot' + x.c); } }
    tween(calm ? 2 : 1.7, () => {}, { tag: 'sad', done: () => reset() });
    if (G.tries >= 2) tween(0.6, k => { $('hint').style.transform = `rotate(${Math.sin(k * 19) * 14 * (1 - k)}deg)`; }, { wait: 1.9, tag: 'bulb' });
  }
  function remember(res) {                      // what came out from behind the curtain becomes the wish on the other side
    const by = {}; for (const x of res.landings) if (x.c < 3) (by[x.c + 4] = by[x.c + 4] || []).push(x.look); G.seen = {};
    for (const c of [4, 5, 6]) { G.seen[c] = Toy.bag(by[c] || []); const pot = G.pots[c]; if (by[c]) { Look.picture(pot, by[c].slice().sort()); pot.userData.guess = true; } }
  }
  function reset(fast) {                        // everybody back to the flowers
    tweens = tweens.filter(t => t.tag !== 'sad'); G.phase = 'idle'; G.extra.forEach(a => drop1(root, a.node)); G.extra = [];
    if (root.rotation.z) { root.rotation.z = 0; G.turned = 0; }
    for (const a of G.actors) { a.wear(G.start[a.i].look); a.ball = null; a.to = null; a.end = false; a.px = undefined; a.roll = 0; a.body.rotation.z = 0; a.node.rotation.z = 0; a.node.visible = true; place(a, seat(a, a.q)); if (!fast) pop(a.node, small(a.q), 'a' + a.i); }
    for (const q of G.nodes.values()) if (q.userData.p.type === 'flip') Look.setSide(q, q.userData.p.d);
    if (!fast) Sound.play('shake', { vol: 0.2 }); if (G.bells) tuneStrip(); count(); idle = 0;
  }
  function win() {
    G.phase = 'win'; Sound.win(); say(word('Hooray! Everybody is home.')); const L = G.L;
    for (let i = 0; i < 5; i++) tween(0.01, () => { burst((Math.random() - 0.5) * L.w, G.turned ? 0 : L.h / 2 - Math.random() * L.h * 0.6, 1.2, 26, PARTY, 4.2); }, { wait: i * 0.22 });
    if (G.curtain) { Sound.play('zip', { vol: 0.4 }); tween(0.9, k => G.curtain.userData.open(ease.inout(k)), { wait: 0.2 }); }
    if (L.key) { store.done[L.key] = 1; save(); pips(); } else { store.dice++; save(); pips(); }
    $('clear').hidden = true; $('next').hidden = false; $('next').focus({ preventScroll: true });
  }

  /* ---------- the tune ---------- */
  function tuneStrip() { const el = $('tune'); G.heard = 0; G.bells = G.L.tune; el.hidden = !G.L.tune; document.body.classList.toggle('tune', !!G.L.tune); el.classList.remove('no'); if (G.L.tune) el.innerHTML = G.L.tune.split('').map(n => `<span style="background:${Look.NOTE[n - 1]}">${n}</span>`).join(''); }
  function ring(n) { const el = $('tune').children[G.heard]; if (G.bells && el) el.className = +G.L.tune[G.heard] === n ? 'lit' : 'bad'; G.heard++; }

  /* ---------- a helping hand ---------- */
  let handJob = null;
  function hand(job) { handJob = job; $('hand').toggleAttribute('hidden', !job); if (!job && !G.drag) spot(null); }
  function moveHand(dt) {
    if (!handJob) return; const j = handJob; j.t += dt; const k = (j.t % 1.7) / 1.7, a = j.from(), b = j.to ? j.to() : a, m = j.to ? ease.inout(Math.max(0, Math.min(1, (k - 0.18) / 0.55))) : 0, press = j.to ? (k > 0.1 && k < 0.8 ? 0.86 : 1) : 1 - 0.18 * Math.max(0, Math.sin(k * 12.5));
    $('hand').style.transform = `translate(${a[0] + (b[0] - a[0]) * m}px,${a[1] + (b[1] - a[1]) * m}px) scale(${press})`; $('hand').style.opacity = k > 0.9 ? (1 - k) * 10 : Math.min(1, k * 10); if (j.t > (j.long || 5.1)) hand(null);
  }
  function hint() {
    if (G.mode === 'rush' || G.phase !== 'idle' || G.L.any) return; idle = 0;
    if (!G.answers) G.answers = Toy.solve(G.L, { max: 80, budget: 60000 }).all;
    const same = (a, b) => a.type === b.type && a.a === b.a && a.c === b.c && a.r === b.r, full = (a, b) => same(a, b) && (!Toy.TYPES[a.type].turn || a.d === b.d);
    const best = G.answers.slice().sort((a, b) => b.filter(p => G.placed.some(q => full(p, q))).length - a.filter(p => G.placed.some(q => full(p, q))).length)[0]; if (!best) return;
    const at = p => () => { const [x, y] = centre(p); return V.screen(x, y, 0.3); }, goAt = () => { const a = G.actors[0].node.position; return V.screen(a.x, a.y, 0.6); };
    const need = best.filter(p => !G.placed.some(q => full(p, q))), wrong = G.placed.filter(p => !best.some(q => full(p, q)));
    if (!need.length && !wrong.length) return hand({ t: 0, from: goAt });
    const spin = wrong.find(p => need.some(q => same(p, q))); if (spin) return hand({ t: 0, from: at(spin) });
    const aim = need.find(p => left(p.type + p.a) > 0 && Toy.canPut(G.L, G.placed, p));
    if (aim) { spot(Toy.copies(G.L, aim)); const q = G.slots.find(s => s.k === aim.type + aim.a); return hand({ t: 0, from: () => [q.px, q.py], to: at(aim) }); }
    if (wrong.length) { const w = wrong[0]; return hand({ t: 0, from: at(w), to: () => G.tray ? [G.tray.x + G.tray.w / 2, G.tray.y + G.tray.h / 2] : [0, 0] }); }
  }

  /* ---------- every frame ---------- */
  function update(dt) {
    clock += dt; runTweens(dt); runBits(dt);
    const blink = (clock * 0.9) % 4;
    if (G.mode === 'shelf') {                   // on the cupboard they take turns to hop
      const turn = Math.floor(clock / 1.3), k = (clock / 1.3) % 1; if (hero) hero.children.forEach((a, i) => { const b = a.userData.body; if (!b) return; const mine = !calm && turn * 2 % 5 === i, j = mine && k < 0.5 ? Math.sin(k / 0.5 * 3.14) : 0, sq = mine && k >= 0.5 && k < 0.64 ? Math.sin((k - 0.5) / 0.14 * 3.14) * 0.14 : 0; b.position.y = j * 0.5; b.scale.set(1 + sq * 0.6, 1 - sq + Math.sin(clock * 2 + i) * 0.012, 1 + sq * 0.6); }); return;
    }
    if (G.mode === 'rush') { Fly.update(dt); moveHand(dt); return; }
    if (G.phase === 'idle' && !G.press && !G.drag) { if (G.auto > 0 && (G.auto -= dt) <= 0) go(); if (G.L.any && G.actors.length && (G.rest += dt) > 1.5) go(); }
    for (const q of G.nodes.values()) { const P = q.userData.parts; if (P.swirl) P.swirl.rotation.z += dt * 2.2 * P.way; if (P.film && q.userData.p.type !== 'wand') P.film.material.opacity = 0.34 + 0.1 * Math.sin(clock * 3); }
    for (const s of G.slots) if (s.node) s.node.rotation.z = G.picked && G.picked.q === s ? Math.sin(clock * 9) * 0.07 : 0;
    if (G.phase === 'run' || G.phase === 'back') {
      G.tau += dt / BEAT * G.speed;
      G.res.balls.forEach((b, i) => { if (G.tau < b.t0 && b.mum >= 0) return; if (!G.who[i]) { const a = actor(b.steps[0].out, { c: b.c0, up: b.up && G.phase === 'run', q: 0, i: 99 + i, ball: b, k: -1, mid: -1, roll: 0, end: false }); a.node.visible = false; G.extra.push(a); G.who[i] = a; } act(G.who[i], dt); });
      if (G.tau > G.tau0) finish();
    } else {
      const sad = G.phase === 'sad' || G.phase === 'rest';
      for (const a of G.actors.concat(G.extra)) {
        const n = a.node;
        if (G.phase === 'idle') { const w = mouse.in ? V.at(mouse.x, mouse.y, 1) : [n.position.x, -1]; a.body.rotation.y = Math.max(-0.5, Math.min(0.5, (w[0] - n.position.x) * 0.09)); a.body.rotation.x = Math.max(-0.25, Math.min(0.35, (n.position.y - w[1]) * 0.05)); const h = a.hop > 0 ? (a.hop -= dt, Math.sin(Math.max(0, a.hop) / 0.45 * 3.14) * 0.35) : 0, s = seat(a, a.q); n.position.y = s[1] + h + (a.up ? Math.sin(clock * 2 + a.t0) * 0.05 : 0); a.body.scale.set(1, 1 + Math.sin(clock * 2.4 + a.t0) * 0.018, 1); }
        else if (G.phase === 'win' && a.to) { const k = Math.abs(Math.sin(clock * 5 + a.t0)); n.position.y = a.to.y + k * 0.34 * a.to.s * (G.turned ? -1 : 1); a.body.rotation.y = Math.sin(clock * 4 + a.t0) * 0.3; }
        else if (sad && a.to && !a.to.ok) n.rotation.z = -root.rotation.z + Math.sin(clock * 9 + a.t0) * 0.16;
      }
    }
    for (const a of G.actors) { const shut = ((blink + a.t0) % 4) < 0.13; for (const [e, h] of a.eyes) e.scale.y = shut ? 0.008 : h; }
    for (const g of G.ribbons || []) { const { a, b, beads } = g.userData, p = a.node.position, q = b.node.position, d = p.distanceTo(q), sag = Math.max(0.1, 0.42 - d * 0.06); beads.forEach((m, i) => { const t = (i + 0.5) / 9, s = Math.sin(t * 3.14); m.position.set(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t - 0.16 - s * sag, Math.max(p.z, q.z) + 0.3); m.visible = d > 0.5; }); }
    if (G.phase === 'idle' && !G.drag) { idle += dt; const fresh = G.L.key && !store.done[G.L.key] && (G.w === 0 || G.L.say) && !G.tries; if (idle > (fresh ? 2.6 : 1e9) && !handJob) hint(); }
    moveHand(dt);
  }

  /* ---------- the cupboard ---------- */
  let pics = null, wooded = false;
  function makePics() {
    const one = s => () => { const z = Toy.parse(s); return Look.toy(Toy.piece(z.type, 0, 0, z.a, z.d)); }, group = f => () => { const g = new T.Group(); f(g); return g; };
    const who = (g, l, x, y, s, z) => { const c = Look.creature(l); c.position.set(x, y, z || 0.4); c.scale.setScalar(s || 1); g.add(c); return c; };
    const special = {
      pals: group(g => { who(g, 'p', -0.42, 0); who(g, 'b', 0.42, 0); for (let i = 0; i < 7; i++) Look.dot(g, Look.shiny(i === 3 ? '#ff3f6e' : '#ffd34d'), -0.36 + i * 0.12, -0.22 - Math.sin((i + 0.5) / 7 * 3.14) * 0.16, 0.78, i === 3 ? 0.09 : 0.05); }),
      balloon: group(g => { who(g, 'y', 0, 0, 1, 0); g.add(Look.balloon()); }),
      box: group(g => { for (const s of [-1, 1]) { const f = new T.Group(); Look.add(f, Look.slab(1.9, 1.05, 0.06, 0.2, 0.02), Look.mat('#ff8ade'), 0, 0, -0.05, 1); const t = Look.toy(Toy.piece('ramp', 0, 0, '', 1)); f.add(t); f.position.set(s * 0.3, s * 0.58, 0); f.scale.setScalar(0.9); g.add(f); } }),
      curtain: group(g => { const c = Look.curtains(1.5, 1.35); c.userData.open(0.34); g.add(c); who(g, 'g', 0, -0.25, 1.05, 0.3); }),
      dice: group(g => { const a = Look.add(g, Look.slab(1, 1, 1, 0.2, 0.1), Look.mat('#ff5f93', { roughness: 0.3 }), 0, 0, 0, 1); a.rotation.set(0.45, 0.6, 0); for (const [x, y] of [[-0.25, 0.25], [0.25, -0.25], [0, 0], [-0.25, -0.25], [0.25, 0.25]]) Look.dot(a, Look.soft('#ffffff'), x, y, 0.49, 0.09, 0.09, 0.03); for (const [y, z] of [[0.2, 0.2], [-0.2, -0.2]]) { Look.dot(a, Look.soft('#ffffff'), -0.49, y, z, 0.03, 0.09, 0.09); Look.dot(a, Look.soft('#ffffff'), z, 0.49, y, 0.09, 0.03, 0.09); } Look.dot(a, Look.soft('#ffffff'), 0.49, 0, 0, 0.03, 0.1, 0.1); }),
      chest: group(g => { Look.add(g, Look.slab(1.7, 0.8, 0.9, 0.12, 0.06), Look.mat('#4fa8ff'), 0, -0.4, 0, 1); for (const x of [-0.5, 0.5]) Look.add(g, Look.slab(0.16, 0.84, 0.94, 0.04, 0.03), Look.mat('#ffd34d'), x, -0.4, 0, 1); const m = Look.toy(Toy.piece('twin', 0, 0, '', 1)); m.position.set(0.05, 0.42, -0.35); g.add(m); who(g, 'y', -0.5, 0.25, 0.9, 0); who(g, 'pc', 0.55, 0.22, 0.85, 0); }),
      star: group(g => { who(g, 'b', 0, 0, 1, 0); const u = Look.umbrella('#ff5f93'); g.add(u); for (const [x, y, s] of [[-0.62, 0.75, 0.1], [0.62, 0.35, 0.13], [-0.55, -0.1, 0.07]]) Look.add(g, Look.star(), Look.shiny('#ffd84d'), x, y, -0.1, s); }),
    };
    const list = WORLDS.map(w => special[w.toy] || one(w.toy)).concat(special.dice, special.star, special.chest);
    pics = V.snap(list, 320); setTimeout(() => G.mode === 'shelf' && Fly.warm(), 900);
  }
  function shelf() {
    clearStage(); G.mode = 'shelf'; G.L = null; document.body.className = 'shelf' + (store.sound ? '' : ' mute'); $('play').hidden = true;
    V.sky('morning'); if (!pics) makePics();
    const firstOpen = WORLDS.findIndex(w => w.levels.some(l => !store.done[l.key]));
    $('cubbies').innerHTML = WORLDS.map((w, i) => `<li class="${i === firstOpen ? 'here' : ''}"><button data-w="${i}"><img alt="" src="${pics[i]}"><b class="${word(w.name).length > 16 ? 'long' : ''}">${word(w.name)}</b><i aria-label="${word('{k} of {n} done', { k: w.levels.filter(l => store.done[l.key]).length, n: w.levels.length })}">${w.levels.map(l => `<u class="${store.done[l.key] ? 'done' : ''}"></u>`).join('')}</i></button></li>`).join('')
      + `<li><button data-w="dice"><img alt="" src="${pics[WORLDS.length]}"><b dir="auto">${word('Surprise!')}</b><i>${store.dice ? '<u class="done"></u>' : ''}</i></button></li><li><button data-w="rush"><img alt="" src="${pics[WORLDS.length + 1]}"><b>${word('Starfall')}</b><i>${Fly.best() ? `<em>${Fly.best()}</em>` : ''}</i></button></li><li><button data-w="box"><img alt="" src="${pics[WORLDS.length + 2]}"><b>${word('Toy Box')}</b><i></i></button></li><li><button id="grown" class="hold"><svg viewBox="0 0 64 56" aria-hidden="true"><path d="M32 12C25 6 15 6 6 9v38c9-3 19-3 26 3 7-6 17-6 26-3V9c-9-3-19-3-26 3Z" fill="#fff3d8" stroke="#8a4b1f" stroke-width="4" stroke-linejoin="round"/><path d="M32 12v38M13 19q7-1.500 12 1.500M13 28q7-1.500 12 1.500M51 19q-7-1.500-12 1.500M51 28q-7-1.500-12 1.500" fill="none" stroke="#8a4b1f" stroke-width="3.500" stroke-linecap="round"/></svg><b dir="auto">${word('Grown-ups: hold')}</b><i></i></button></li>`; holdBook($('grown'));
    hero = new T.Group(); scene.add(hero); scene.add(bits);
    ['gt', 'p', 'yc', 'b', '(p)'].forEach((l, i) => { const a = new T.Group(), b = new T.Group(); b.add(Look.creature(l)); a.add(b); a.userData.body = b; a.position.set((i - 2) * 1.18, 0.35, i % 2 ? 0.5 : 0); a.scale.setScalar(1.25); hero.add(a); });
    hero.add(Look.cast([-2, -1, 0, 1, 2].map(i => [i * 1.18 - 0.42, i * 1.18 + 0.56, 0, 0, (i + 2) % 2 ? 0.1 : -0.4, (i + 2) % 2 ? 0.85 : 0.35]), -0.06, Look.mix(Look.SKY.morning.ground, '#04180c', 0.84)));
    if (!wooded) { wooded = true; const w = V.wood(640, 640, '#eeb26a').toDataURL('image/jpeg', 0.86), d = V.wood(320, 320, '#a5622c').toDataURL('image/jpeg', 0.86), y = document.documentElement.style; y.setProperty('--plank', `url(${w})`); y.setProperty('--inside', `url(${d})`); }
    Sound.music('glitter-blast'); layout();
  }
  // Eighteen cubbies fill 3, 6 or 9 columns exactly. Take whichever gives the largest ones, and the animals get the room that is left.
  function heroLayout() {
    const w = V.W, h = V.H, cs = $('shelf').style, pad = Math.max(10, Math.min(26, w * 0.02)), gap = Math.max(7, Math.min(16, w * 0.012)), cw = Math.min(w, 1240) - pad * 2; let best = null;
    for (const n of [3, 6, 9]) { const rows = 18 / n, tw = (cw - gap * (n - 1)) / n, room = h - Math.max(h * (w < 560 ? 0.2 : 0.27), Math.min(150, h * 0.34)) - pad * 2 - gap * (rows - 1), th = Math.min(room / rows, tw * 1.28), size = Math.min(tw, th * 1.02); if (!best || size > best.size) best = { n, rows, tw, th, size }; }
    const f = Math.max(10.5, Math.min(19, best.tw * 0.118, best.th * 0.13)), line = best.tw > f * 9.4; $('shelf').classList.toggle('line', line);
    const body = best.th * best.rows + gap * (best.rows - 1) + pad * 2, head = h - body; cs.setProperty('--n', best.n); cs.setProperty('--th', best.th + 'px'); cs.setProperty('--gap', gap + 'px'); cs.setProperty('--pad', pad + 'px'); cs.setProperty('--head', head + 'px'); cs.setProperty('--f', f + 'px');
    const title = Math.min(w * 0.115, head * 0.34, 104); cs.setProperty('--title', title + 'px'); const low = head < 190 && w > head * 4.2, s = low ? Math.min(head / 1.75, (w - title * 6) / 12) : Math.min(w / 6.9, (head - title * 1.25) / 1.75, 120), py = head - 6; $('shelf').classList.toggle('low', low); V.frame(s, 0, (py - h / 2) / s); if (hero) hero.children.forEach((a, i) => { if (a.userData.body) a.position.x = (i - 2) * 1.18 + (low ? (i < 2 ? -1 : 1) * title * 2.6 / s : 0); });
  }
  $('cubbies').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !b.dataset.w) return; Sound.wake(); Sound.play('wood1', { vol: 0.5 }); const w = b.dataset.w; if (w === 'dice') surprise(); else if (w === 'rush') starfall(); else if (w === 'box') toyBox(); else { const ls = WORLDS[w].levels, n = ls.findIndex(l => !store.done[l.key]); open(+w, n < 0 ? 0 : n); } });

  function enter(mode, L, tune, keep) {
    G.mode = mode; document.body.className = store.sound ? '' : 'mute'; $('play').hidden = false; $('next').hidden = true; document.body.classList.toggle('rush', mode === 'rush');
    $('sign').hidden = !L.say; $('sign').textContent = word(L.say || ''); G.L = L; tuneStrip(); stageLevel(L, keep); pips(); Sound.music(tune);
  }
  function open(w, n, keep) { const W = WORLDS[w], L = W.levels[n]; G.w = w; G.n = n; L.sky = W.sky; store.at = [w, n]; save(); enter('play', L, W.tune, keep); say(word('{shelf}, puzzle {n}. {sign}', { shelf: word(W.name), n: n + 1, sign: word(L.say || '') })); }
  function pips() {
    const el = $('pips');
    if (G.mode === 'play') { el.innerHTML = WORLDS[G.w].levels.map((l, i) => `<button data-n="${i}" class="${store.done[l.key] ? 'done ' : ''}${i === G.n ? 'here' : ''}" aria-label="${word(store.done[l.key] ? 'Puzzle {n}, done' : 'Puzzle {n}', { n: i + 1 })}">${i + 1}</button>`).join(''); }
    else if (G.mode === 'rush') return;
    else el.innerHTML = G.mode === 'dice' ? `<span dir="auto">${word('Surprises solved: {n}', { n: store.dice })}</span>` : `<span>${word('Toy Box')}</span>`;
  }
  $('pips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) open(G.w, +b.dataset.n); });
  $('next').onclick = () => { if (G.mode === 'dice') return surprise(); if (G.mode === 'rush') return starfall(); const W = WORLDS[G.w]; if (G.n + 1 < W.levels.length) open(G.w, G.n + 1); else if (G.w + 1 < WORLDS.length) open(G.w + 1, 0); else { $('home').click(); } };

  /* ---------- endless surprises, and free play ---------- */
  const SKIES = Object.keys(Look.SKY);
  function surprise() {
    const hard = Math.min(900, 14 + store.dice * 22), t0 = performance.now(); let L = null, tries = 0;
    while (!L && performance.now() - t0 < 900) { const p = Maker.make(null, (Math.random() * 1e9) | 0, { low: tries > 60 ? 14 : hard, high: 2600, ways: 6 }); tries++; if (p) L = p.L; }
    if (!L) L = Maker.tidy(WORLDS[5 % WORLDS.length].levels[2]);
    L.sky = SKIES[(Math.random() * SKIES.length) | 0]; enter('dice', L, L.tune ? null : ['daily-beetle', 'whimsy-groove', 'rainbows'][(Math.random() * 3) | 0]);
  }

  /* ---------- Starfall ---------- */
  function starfall(zone) {
    clearStage(); G.mode = 'rush'; G.L = null; G.phase = 'idle'; document.body.className = 'rush' + (store.sound ? '' : ' mute'); $('play').hidden = false; for (const id of ['next', 'clear', 'tune', 'sign']) $(id).hidden = true; $('pips').innerHTML = ''; scene.add(bits); Fly.start(zone || 0);
  }
  $('zones').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { Sound.wake(); starfall(+b.dataset.z); } });

  let heads = { 0: 'p', 2: 'y', 4: 'b' };
  function toyBox(keep) {
    const L = { w: 5, h: 5, any: true, sky: 'candy', top: Object.assign({}, heads), home: { 0: '?', 1: '?', 2: '?', 3: '?', 4: '?' }, tray: ['\\', 'x', 't', '?p>', '%>', '@p', '@y', '@b', '@g', 'o', '^c', '^t', 'w', '*', '#1', '#3', '#5', 'i', 'u'], say: keep ? '' : 'Tap a flower to change who sits there' };
    enter('box', L, 'whimsy-groove', keep);
  }
  function swapHead(c) { const o = ['p', 'y', 'b', 'g', '(p,y)', '']; heads[c] = o[(o.indexOf(heads[c] || '') + 1) % o.length]; if (!heads[c]) delete heads[c]; Sound.play('tap', { vol: 0.5 }); toyBox(G.placed.map(p => [Toy.code(p), p.c, p.r])); }

  /* ---------- buttons and keys ---------- */
  const say = t => { $('say').textContent = t; };
  function status() { dirty = false; }
  $('go').onclick = () => { Sound.wake(); if (G.phase !== 'win') go(); };
  $('home').onclick = () => { Sound.play('wood2', { vol: 0.4 }); shelf(); };
  $('hint').onclick = () => { Sound.wake(); hint(); };
  $('clear').onclick = () => { for (const p of G.placed.slice()) lift(p); Sound.play('shake', { vol: 0.35 }); };
  $('sound').onclick = () => { store.sound = !store.sound; Sound.on = store.sound; document.body.classList.toggle('mute', !store.sound); save(); };
  function holdBook(b) {                        // held, not tapped, so that children do not wander in
    let t = 0; const openBook = () => { b.classList.remove('held'); const f = G.mode === 'rush' && Fly.level(); Book.open({ mode: G.mode, L: f ? f.L : G.L, w: G.w, n: G.n, placed: f ? f.placed : G.placed.slice(), visit: (w, n) => open(w, n) }); };
    const down = () => { if (t) return; b.classList.add('held'); t = setTimeout(() => { t = 0; openBook(); }, 700); }, upp = () => { clearTimeout(t); t = 0; b.classList.remove('held'); };
    b.addEventListener('pointerdown', down); for (const k of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(k, upp); b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openBook(); } });
  }
  holdBook($('book'));
  $('lang').onclick = () => { Sound.wake(); Sound.play('wood1', { vol: 0.5 }); LANG.flip(); shelf(); };
  // Keys: 1-9 take a toy, arrows move it, Enter puts it down, T turns, Backspace takes it off, Space or G goes, H hints.
  addEventListener('keydown', e => {
    if (G.mode === 'shelf' || $('notebook').open || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key;
    if (k === 'Escape') return $('home').click(); if (G.mode === 'rush') { if (Fly.key(k, e.shiftKey)) e.preventDefault(); else if ((k === ' ' || k === 'Enter') && e.target === document.body && !$('next').hidden) { e.preventDefault(); starfall(); } return; } if (k === 'h' || k === 'H') return hint();
    if (k === 'g' || k === 'G' || (k === ' ' && e.target === document.body)) { e.preventDefault(); return G.phase === 'win' ? $('next').click() : $('go').click(); }
    if (G.phase !== 'idle' && !live()) return; const L = G.L, cur = G.cursor || (G.cursor = { c: 0, r: 0, p: null });
    if (/^[1-9]$/.test(k)) { const q = G.slots[+k - 1]; if (q && left(q.k) > 0) { const z = Toy.parse(q.s); cur.p = Toy.piece(z.type, 0, 0, z.a, z.d); } } else if (k.startsWith('Arrow')) { e.preventDefault(); cur.c += k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0; cur.r += k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : 0; cur.c = Math.max(0, Math.min(L.w - 1, cur.c)); cur.r = Math.max(0, Math.min(L.h - 1, cur.r)); }
    else if (k === 'Enter' && cur.p && e.target.tagName !== 'BUTTON') { const p = Object.assign({}, cur.p, { c: cur.c, r: cur.r }); if (Toy.canPut(L, G.placed, p) && (!live() || still(p))) { cur.p = null; put(p); arm(); } else Sound.play('tap2', { vol: 0.4 }); }
    else { const on = G.placed.find(p => Toy.cellsOf(p).some(q => q[0] === cur.c && q[1] === cur.r)); if (on && live() && !still(on)) return; if (on && (k === 't' || k === 'T')) { turn(on); arm(); } else if (on && (k === 'Backspace' || k === 'Delete')) lift(on); else return; }
    hand(null); spot([Object.assign({ type: 'hoop', a: '' }, cur.p || {}, { c: Math.min(cur.c, L.w - (cur.p ? Toy.TYPES[cur.p.type].w : 1)), r: cur.r })]);
  });
  let sized = 0; addEventListener('resize', () => { clearTimeout(sized); sized = setTimeout(layout, 60); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => layout());

  /* ---------- begin ---------- */
  Sound.on = store.sound; let last = performance.now();
  let slow = 0, seen = 0;                        // if frames come too slowly, draw a little less
  function loop(now) {
    const ms = now - last, dt = Math.min(0.05, ms / 1000); last = now;
    if (!document.hidden && !$('notebook').open) { const busy = V.back.left > 0; update(dt); V.draw(); if (!busy && ms < 400) { seen++; if (ms > 27) slow++; if (seen >= 90) { if (slow > 45 && V.quality < 2) { V.ease(); layout(); } seen = slow = 0; } } }
    requestAnimationFrame(loop);
  }
  Fly = Flying({ V, $, store, save, tween, burst, tint, say, hand, scene });
  const start = d => { const s = d && d.state; shelf(); if (s && s.mode === 'play' && WORLDS[s.w] && WORLDS[s.w].levels[s.n]) open(s.w, s.n, s.placed); requestAnimationFrame(loop); };
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ state: { mode: G.mode, w: G.w, n: G.n, placed: G.placed.map(p => [Toy.code(p), p.c, p.r]) } }));
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
  window.Tumble = { G, V, open, put, lift, go, hint, shelf, toyBox, surprise, starfall, get Fly() { return Fly; }, update, store, left, past };   // for the tests
})();
