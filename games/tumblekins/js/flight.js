// Starfall on the screen: the tower scrolling past, the critters falling through it, and the finger that builds it.
// What happens is decided in fall.js. To keep it smooth, nothing is built while you can see it: shapes are copied from
// ready-made ones, used again and again, and the boards below are put together a little in every frame.
(function (root) {
  'use strict';
  const T = root.THREE, { ZB, ease, KIND } = root.Look, W = Fall.W, MIDROW = 2, PARTY = ['#ff5f93', '#ffc92e', '#4fa8ff', '#5ccf63', '#b07cff', '#ff9d3c'];
  const INK = { p: '#f2568f', y: '#f0a800', b: '#3f7df0', g: '#37a63f' };   // the dots, a little stronger than the animals
  const X = c => c - MIDROW, MID = { twin: 0.3, hole: 0.42 };
  // every zone has its own colours: how far the sky is turned, the wood, the frame
  const LOOKS = [[0, '#ffffff', '#5b4bb0'], [-0.75, '#e6f2ff', '#2f7fc4'], [0.62, '#ffe9dc', '#d4567a'], [-1.55, '#e4fbee', '#1f8f86'], [0.3, '#fff3d2', '#c9762e'], [-0.4, '#efe6ff', '#7a48b8'], [1.05, '#ffe2e2', '#b5423f'], [-1.15, '#e0f7ff', '#1c7f9f'], [0.85, '#fff0e0', '#a8552f'], [-1.9, '#eaffdf', '#4a8f3a']];
  const word = LANG.word, TELL = { cross: 'A bridge! Two friends trade places.', hoop: 'A hoop! Jump through it and change.', twin: 'A mushroom! One goes in, two come out.', wheel: 'A wheel! Bunny, chick, koala, and round again.', door: 'A gate! It sends one animal its own way.', hat: 'Hats! Look at the pictures closely.', cactus: 'Cactus pops bubbles. The star blows them.', hole: 'Swirls! In at one, out at the other.' };

  root.Flying = function (g) {                   // g: what the game lends us
    const { V, $, store, save, tween, burst, tint, say, hand } = g, Sound = root.Sound;
    let F = null, tower = null, tray = null, phase = 'off', sky = 0, skyTo = 0, clock = 0, todo = [], fit = null, slots = [], actors = new Map(), views = new Map(), press = null, picked = null, streak = 0, shownStars = 0, flying = [], cursor = null, still = 0, rise = 0, doneAt = 0, lastTools = '';
    const my = store.fall = Object.assign({ best: 0, zone: 1, pace: 1.7, knows: {} }, store.fall);

    /* ---------- ready-made shapes, copied and used again ---------- */
    const moulds = new Map(), shelf = new Map(), isNode = x => x && x.isObject3D;
    function mould(key, make) {
      let m = moulds.get(key); if (m) return m; const o = make(), all = []; o.traverse(q => all.push(q)); const at = new Map(all.map((q, i) => [q, i])), notes = [];
      const pack = v => isNode(v) ? { i: at.get(v) } : Array.isArray(v) ? { l: v.map(pack) } : v && typeof v === 'object' && v.constructor === Object ? { o: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pack(x)])) } : { v };
      all.forEach((q, i) => { if (Object.keys(q.userData).length) { notes.push([i, pack(q.userData)]); q.userData = {}; } }); m = { o, notes }; moulds.set(key, m); return m;
    }
    function take(key, make) {
      const s = shelf.get(key); if (s && s.length) { const o = s.pop(); o.visible = true; o.scale.setScalar(1); o.rotation.set(0, 0, 0); return o; }
      const m = mould(key, make), o = m.o.clone(), all = []; o.traverse(q => all.push(q)); const open = v => 'i' in v ? all[v.i] : v.l ? v.l.map(open) : v.o ? Object.fromEntries(Object.entries(v.o).map(([k, x]) => [k, open(x)])) : v.v; for (const [i, n] of m.notes) all[i].userData = open(n); o.userData.key = key; return o;
    }
    function give(o) { if (!o) return; if (o.parent) o.parent.remove(o); const k = o.userData.key; if (!k) return; if (!shelf.has(k)) shelf.set(k, []); shelf.get(k).push(o); }
    const toyOf = p => { const o = take('toy' + p.type + p.a, () => Look.toy(Toy.piece(p.type, 0, 0, p.a, 1))); if (Toy.TYPES[p.type].turn) Look.setSide(o, p.d); return o; };
    const skinOf = look => take('who' + look, () => Look.creature(look));
    function card(want) {                        // the picture of who should come through here
      const big = want.length > 2, q = V.shot('card' + want.join(' '), () => { const o = new T.Group(); Look.picture(o, want); return o; }, -0.56, -0.5, 1.12, 1.24); return take('card' + want.join(' '), () => { const o = new T.Mesh(q.geo, q.mat); o.renderOrder = 1; o.userData.big = big; return o; });
    }
    const halo = () => take('halo', () => { const o = new T.Mesh(Look.geo('halo', () => new T.PlaneGeometry(1.8, 1.8)), new T.MeshBasicMaterial({ map: Look.texture(Look.canvas(128, 128, x => { const q = x.createRadialGradient(64, 64, 8, 64, 64, 64); q.addColorStop(0, 'rgba(255,200,70,.9)'); q.addColorStop(0.5, 'rgba(255,186,40,.42)'); q.addColorStop(1, 'rgba(255,170,20,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); })), transparent: true, depthWrite: false })); o.renderOrder = 0; return o; });
    const ringOf = col => take('ring' + col, () => { const o = new T.Group(); Look.add(o, Look.geo('gatering', () => new T.TorusGeometry(0.47, 0.055, 14, 48)), Look.gloss(col, { roughness: 0.3 }), 0, 0, 0, 1).rotation.x = Math.PI / 2 - 0.34; o.children[0].castShadow = false; for (const s of [-1, 1]) Look.add(o, Look.geo('gatearm', () => Look.slab(0.07, 0.07, 0.4, 0.03, 0.015)), Look.gold(), s * 0.45, 0, -0.2, 1); return o; });
    const bowlOf = col => take('bowl' + col, () => { const o = Look.pot(col === '#9fd8e6' ? 'p y' : Object.keys(KIND).find(k => KIND[k] === col)); o.remove(o.userData.pic); o.userData = {}; return o; });
    function boardOf(h, flip, zone) {
      const look = LOOKS[zone % LOOKS.length], o = take('board' + h + '/' + zone % LOOKS.length, () => { const b = mould('wood' + h, () => Look.board({ w: W, h, shut: new Set() }, ['#f3e4cf', '#8877cc'])).o.clone(), paint = Look.gloss(look[2], { roughness: 0.5, clearcoat: 0.45 }); b.traverse(q => { if (!q.material || q.isInstancedMesh) return; if (q.material.map) { q.material = q.material.clone(); q.material.color.set(look[1]); } else q.material = paint; }); return b; });
      o.scale.x = flip ? -1 : 1; return o;
    }
    const umbrella = i => take('brolly' + i % 6, () => Look.umbrella(PARTY[i % 6])), bubble = () => take('bubble', () => { const o = new T.Mesh(Look.SPHERE, Look.SKIN); o.renderOrder = 3; return o; });

    /* ---------- many small things at once ---------- */
    const M4 = new T.Matrix4(), Q = new T.Quaternion(), E3 = new T.Euler(), P3 = new T.Vector3(), S3 = new T.Vector3(), COL = new T.Color();
    const lots = (geo, mat, n, sh) => { const o = new T.InstancedMesh(geo, mat, n); o.frustumCulled = false; o.castShadow = !!sh; o.count = 0; o.setColorAt(0, COL.set('#ffffff')); o.instanceColor.array.fill(1); o.userData.max = n; return o; };
    const dots = lots(new T.SphereGeometry(0.064, 12, 8), new T.MeshStandardMaterial({ roughness: 0.5 }), 620), stars = lots(Look.geo('star', Look.star), Look.gloss('#ffcf33', { roughness: 0.25, emissive: '#ff9d00', emissiveIntensity: 0.28 }), 48, true), fly = lots(Look.geo('star', Look.star), Look.gloss('#ffcf33', { roughness: 0.25, emissive: '#ffa800', emissiveIntensity: 0.4 }), 40);
    const addTo = (o, x, y, z, sx, sy, sz, rx, ry, rz, col) => { if (o.count >= o.userData.max) return; M4.compose(P3.set(x, y, z), Q.setFromEuler(E3.set(rx || 0, ry || 0, rz || 0)), S3.set(sx, sy, sz)); o.setMatrixAt(o.count, M4); if (col) o.setColorAt(o.count, COL.set(col)); o.count++; };
    const sent = o => { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; };
    const glowMat = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false }), glow = [1, 2].map(w => { const m = new T.Mesh(Look.slab(w - 0.06, 0.94, 0.02, 0.2, 0.005), glowMat); m.visible = false; return m; });
    const spot = (S, p) => { glow.forEach((m, i) => { m.visible = !!p && Toy.TYPES[p.type].w === i + 1; if (m.visible) m.position.set(X(p.c) + i / 2, -(S.d0 + p.r + 0.5), 0.03); }); };

    /* ---------- one section of the tower ---------- */
    const yOf = (S, r) => -(S.d0 + r + 0.5), gateY = S => -(S.d0 + S.h + Fall.GATE / 2) - 0.04;
    function build(S) {
      const v = { S, all: [], toys: new Map(), rings: [], guests: new Map(), made: false }; views.set(S, v); const put = (o, x, y, z) => { o.position.set(x, y, z || 0); tower.add(o); v.all.push(o); return o; };
      const jobs = [() => put(boardOf(S.h, S.n % 2, S.zone), 0, -(S.d0 + S.h / 2), 0)];
      jobs.push(() => { for (const p of S.nails) { const o = put(toyOf(p), X(p.c) + (Toy.TYPES[p.type].w - 1) / 2, yOf(S, p.r)); v.toys.set(p, o); } for (const k of S.shut) { const [c, r] = k.split(',').map(Number); const o = put(take('rock', Look.rock), X(c), yOf(S, r)); o.userData.at = k; v['rock' + k] = o; } });
      S.want.forEach((l, c) => { if (l.length) jobs.push(() => {
        const kinds = new Set(l.map(q => q[0])), col = kinds.size === 1 && l[0][0] !== '(' ? KIND[l[0][0]] : S.pot.has(c) ? '#9fd8e6' : '#ffc53d', y = gateY(S), pot = S.pot.has(c), h = put(halo(), X(c), y + 0.1, 0.02), a = put(card(l), X(c), y + 0.06, 0.1), b = put(pot ? bowlOf(col) : ringOf(col), X(c), pot ? y + 0.02 : y - 0.36, pot ? 0 : ZB + 0.06); h.visible = false; v.rings[c] = { halo: h, card: a, ring: b, pot, y, lit: 0 };
      }); });
      S.seats.forEach((s, i) => { if (s.join) jobs.push(() => { const o = skinOf(s.look), q = put(take('cloud', () => Look.cloud(0.95)), X(s.c), -(S.d0 - 0.45), 0.28); tower.add(o); o.position.set(X(s.c), -(S.d0 - 0.82), ZB + 0.1); o.scale.setScalar(0.94); v.guests.set(i, { node: o, seat: s, cloud: q, t0: i }); }); });
      jobs.push(() => { v.made = true; }); todo.push(...jobs.map(f => () => { if (views.get(S) === v) f(); }));
    }
    function strike(S) { const v = views.get(S); if (!v) return; views.delete(S); v.all.forEach(give); for (const [p, o] of v.toys) if (!S.nails.includes(p)) give(o); for (const q of v.guests.values()) if (q.node) give(q.node); }

    /* ---------- the critters ---------- */
    function actor(b) {
      const a = { b, node: new T.Group(), body: new T.Group(), look: null, skin: null, eyes: [], roll: 0, px: null, t0: b.id * 1.7, step: null, mid: false }; a.node.add(a.body); tower.add(a.node); actors.set(b.id, a); return a;
    }
    function wear(a, look) { if (look === a.look) return; if (a.skin) give(a.skin); a.look = look; a.skin = skinOf(look); a.skin.position.set(0, 0, 0); a.body.add(a.skin); a.eyes = []; a.skin.traverse(q => { if (q.userData.eyes) for (const e of q.userData.eyes) { if (e.userData.h === undefined) e.userData.h = e.scale.y; a.eyes.push(e); } }); }
    function retire(a) { if (a.skin) give(a.skin); if (a.brolly) give(a.brolly); if (a.bub) give(a.bub); tower.remove(a.node); actors.delete(a.b.id); }
    const need = (a, k, make) => { if (!a[k]) { a[k] = make(); a.node.add(a[k]); } a[k].visible = true; return a[k]; }, lack = (a, k) => { if (a[k]) { give(a[k]); a[k] = null; } };
    const world = a => [a.node.position.x, a.node.position.y + F.t, a.node.position.z + 0.3];

    function move(a) {
      const b = a.b, s = b.step, t = F.t, n = a.node; let x, d, z = ZB, size = 1, lean = 0, float = false;
      if (s !== a.step) { if (a.step && a.step.type === 'cell' && !a.mid) middle(a, a.step); a.step = s; a.mid = false; a.from = { x: n.position.x, d: -n.position.y, z: n.position.z, t }; if (s.type === 'cell') { if (!s.born) wear(a, s.look); } else if (s.type !== 'ride') wear(a, b.look); }
      n.visible = true;
      switch (s.type) {
        case 'drop': {
          const left = s.t1 - t; if (s.hop) { const k = Math.max(0, Math.min(1, (t - s.t0) / (s.t1 - s.t0))), y0 = s.S.d0 - 0.82; x = X(s.c); d = k < 0.45 ? y0 - 0.42 * Math.sin(k / 0.45 * Math.PI) : y0 + (s.S.d0 - y0) * (k - 0.45) / 0.55; z = ZB + 0.1 * (1 - k); size = 0.94 + 0.06 * k; }
          else { x = X(s.c) + 0.09 * Math.sin(left * 1.9 + a.t0) * Math.min(1, left); d = s.S.d0 - left * 1.72; const u = need(a, 'brolly', () => umbrella(b.id)), k = Math.max(0.001, Math.min(1, left / 0.5)); u.scale.set(k, 0.4 + 0.6 * k, k); u.visible = k > 0.02; lean = 0.08 * Math.sin(left * 1.9 + a.t0 + 1); }
          break;
        }
        case 'cell': {
          const S = s.S, dur = s.t1 - s.t0, q = t - s.t0, m = MID[s.p && s.p.type] || 0.5; let u = s.jump !== undefined ? q / dur : q < m ? q : m + (1 - m) * (q - m) / Math.max(0.01, dur - m); u = Math.max(0, Math.min(1, u));
          if (u >= m && !a.mid) { a.mid = true; middle(a, s); }
          const o = Look.along(s, u), far = s.jump !== undefined && u >= 0.42, cx = far ? X(s.to) : s.p ? X(s.p.c) + (Toy.TYPES[s.p.type].w - 1) / 2 : X(s.c), r = far ? s.jump : s.r;
          x = cx + o[0]; d = S.d0 + r + 0.5 - o[1]; z = o[2]; size = o[3]; if (s.jump === undefined && a.px !== null) a.roll -= (x - a.px) * 6.2832; n.visible = !s.born || u >= m; lack(a, 'brolly'); break;
        }
        case 'gate': { const k = (t - s.t0) / (s.t1 - s.t0), a0 = s.S.d0 + s.S.h; x = X(s.c); d = a0 + (s.N.d0 - a0) * k; z = ZB + 0.06; a.roll = Math.round(a.roll / 6.2832) * 6.2832 + (a.roll - Math.round(a.roll / 6.2832) * 6.2832) * Math.max(0, 1 - k * 3); size = 1 + 0.14 * Math.sin(Math.min(1, k * 1.4) * Math.PI); break; }
        case 'pot': { const k = Math.min(1, (t - s.t0) / 0.62), g0 = -gateY(s.S), f = a.from, hop = phase === 'on' && k >= 1 ? Math.abs(Math.sin(clock * 4.4 + a.t0)) * 0.22 : 0; if (a.seat === undefined) a.seat = F.balls.filter(q => q !== b && q.step.type === 'pot' && q.step.S === s.S && q.step.c === s.c).length; const m = s.S.want[s.c].length, q = Look.spots(Math.max(m, 1))[Math.min(a.seat, m - 1)] || [0, 0, 0.7]; x = f.x + (X(s.c) + q[0] * 0.95 - f.x) * Math.min(1, k * 1.5); d = f.d + (g0 - 0.12 - q[1] - f.d) * ease.bounce(k) - hop; z = f.z + (0.5 - f.z) * k; size = 1 + (q[2] - 1) * k; a.roll = Math.round(a.roll / 6.2832) * 6.2832; break; }
        case 'bubble': { const f = a.from, k = t - s.t0, home = s.S.d0 + s.S.h + 0.1; x = (s.c < 0 ? 3.2 : f.x) + 0.1 * Math.sin(clock * 3 + a.t0); d = s.c < 0 ? home - 2 + Math.min(2, k) : Math.min(Math.max(home, f.d), f.d + k * 0.94) - 0.12 * Math.sin(Math.min(1, k * 2) * Math.PI); z = 0.95; float = true; break; }
        case 'ride': { const f = a.from, k = ease.inout(Math.max(0, Math.min(1, (t - f.t) / Math.max(0.01, s.t1 - f.t)))), d1 = s.pot ? s.S.d0 + s.S.h : s.N.d0; x = f.x + (X(s.c) - f.x) * k; d = f.d + (d1 - f.d) * k; z = f.z + (ZB - f.z) * k + 0.5 * Math.sin(k * Math.PI); float = true; if (k > 0.5) wear(a, b.look); break; }
        default: { const f = a.from, k = t - s.t0; x = f.x + Math.sign(f.x || 1) * k * 0.5; d = f.d - k * 0.3; z = 1.1; float = true; }
      }
      if (float) { const u = need(a, 'bub', bubble), k = Math.min(1, (t - (a.up || (a.up = t))) * 4); u.scale.setScalar(0.52 * (0.4 + 0.6 * ease.back(k))); size *= 0.82; lean = 0.14 * Math.sin(clock * 2.6 + a.t0); lack(a, 'brolly'); } else if (a.bub) { lack(a, 'bub'); a.up = 0; burst(x, t - d, 1, 10, ['#ffffff', '#bff0ff', '#ffd6f2']); Sound.play('click', { vol: 0.35, rate: 1.7 }); }
      a.px = x; n.position.set(x, -d, z); n.scale.setScalar(Math.max(0.001, size)); n.rotation.z = lean; a.body.rotation.z = float ? 0 : a.roll;
      const shut = ((clock * 0.9 + a.t0) % 4) < 0.13; for (const e of a.eyes) e.scale.y = shut ? 0.008 : e.userData.h;
    }
    const nodeOf = s => s.p && views.get(s.S) && views.get(s.S).toys.get(s.p);
    function enterToy(s) {                       // sounds and wobbles as somebody goes in
      const n = nodeOf(s), P = n ? n.userData.parts : {}; if (!s.p) return; const r = 0.92 + Math.random() * 0.16;
      switch (s.p.type) {
        case 'ramp': case 'cross': Sound.play('wood1', { vol: 0.2, rate: r * 1.1 }); break;
        case 'twin': for (const q of [-1, 1]) if (P['b' + q]) tween(0.5, k => { P['b' + q].position.y = -0.235 + 0.16 * Math.sin(k * 3.14); }, { wait: 0.15 }); Sound.play('wood2', { vol: 0.45, rate: 1.3 }); if (P.cap) tween(0.45, k => { P.cap.scale.set(1 + 0.2 * Math.sin(k * 9) * (1 - k), 1 - 0.35 * Math.sin(k * 9) * (1 - k), 1); }); break;
        case 'door': Sound.play('click', { vol: 0.25, rate: r }); if (P.badge) tween(0.3, k => P.badge.scale.setScalar(1 + 0.2 * Math.sin(k * 3.14))); break;
        case 'hole': Sound.play('zip', { vol: 0.3, rate: 1.4 }); break;
        default: break;
      }
    }
    function middle(a, s) {                      // half way through a toy is where things change
      wear(a, s.out); if (!s.p) return; const n = nodeOf(s), P = n ? n.userData.parts : {}, [x, y, z] = world(a);
      switch (s.p.type) {
        case 'hoop': case 'hat': case 'wand': Sound.play('sparkle', { vol: 0.28, rate: s.p.type === 'wand' ? 1.5 : 1.15 }); burst(x, y, z + 0.2, 11, [tint(s.out), '#ffffff', '#ffe45c'], 1.6, F.v); if (P.ring) tween(0.35, k => { P.ring.scale.setScalar(1 + 0.16 * Math.sin(k * 3.14)); }); break;
        case 'wheel': Sound.play('ratchet', { vol: 0.2, rate: 2 }); burst(x, y, z + 0.2, 8, [tint(s.out), '#ffffff'], 1.6, F.v); if (P.wheel) { const r0 = P.wheel.rotation.z; tween(0.4, k => { P.wheel.rotation.z = r0 + ease.out(k) * 2.0944; P.wheel.children.forEach(c => { if (c.userData.keep) c.rotation.z = -P.wheel.rotation.z; }); }, { tag: P.wheel.uuid }); } break;
        case 'twin': if (!s.born) burst(x, y, z + 0.2, 12, [tint(s.out), '#ffffff', '#ff8f9c'], 1.6, F.v); break;
        case 'cactus': if (Toy.isBubble(s.look) && !s.born) { Sound.play('click', { vol: 0.6, rate: 1.7 }); burst(x, y, z + 0.2, 14, ['#ffffff', '#bff0ff', '#ffd6f2'], 1.6, F.v); } if (P.cactus) tween(0.4, k => { P.cactus.rotation.z = Math.sin(k * 14) * 0.14 * (1 - k); }); break;
        default: break;
      }
    }

    /* ---------- what fall.js reports ---------- */
    function hear(e) {
      switch (e.type) {
        case 'section': build(e.S); break;
        case 'gone': strike(e.S); break;
        case 'step': enterToy(e.b.step); break;
        case 'put': { const v = views.get(e.S), p = e.p, o = toyOf(p); o.position.set(X(p.c) + (Toy.TYPES[p.type].w - 1) / 2, yOf(e.S, p.r), 0); tower.add(o); v.toys.set(p, o); if (e.turned) { my.knows.turn = 1; tween(0.24, k => { if (v.toys.get(p) === o) o.scale.set(Math.abs(-1 + 2 * ease.out(k)) * 0.98 + 0.02, 1, 1); }); Sound.play('wood2', { vol: 0.5 }); Sound.play('click', { vol: 0.3, wait: 0.05 }); break; } tween(0.2, k => { o.position.z = (1 - ease.out(k)) * 0.5; const q = 1 + 0.16 * Math.sin(k * 3.14); o.scale.set(q, q, 1); }); rise = Math.min(9, rise + 1); Sound.play('wood1', { vol: 0.42, rate: 0.86 + rise * 0.06 }); break; }
        case 'take': { const v = views.get(e.S), o = v.toys.get(e.p); v.toys.delete(e.p); if (e.quiet) { give(o); break; } Sound.play('tap', { vol: 0.35 }); tween(0.16, k => { o.scale.setScalar(1 - k * 0.9); }, { done: () => give(o) }); break; }
        case 'solved': { const v = views.get(e.S); Sound.play('sparkle', { vol: 0.22, rate: 1.5 }); v.rings.forEach((r, c) => { if (!r) return; r.born = clock; tween(0.4, k => r.card.scale.setScalar(1 + 0.16 * Math.sin(k * 3.14)), { wait: c * 0.03 }); }); if (e.S === (tip && tip.S)) { tip = null; hand(null); } for (const p of e.S.placed) my.knows[p.type] = 1; break; }
        case 'star': { const a = actors.get(e.b.id), p = a ? world(a) : [X(e.c), F.t + yOf(e.S, e.r), 0.6]; burst(p[0], F.t + yOf(e.S, e.r), 0.7, 5, ['#ffe45c', '#ffffff'], 1.4, F.v); Sound.note('g', Sound.step(4 + (shownStars + flying.length) % 6), { vol: 0.35 }); send(X(e.c), F.t + yOf(e.S, e.r), 1, 0); break; }
        case 'right': { const v = views.get(e.S), r = v && v.rings[e.c]; if (!r) break; const n = e.S.got.right = (e.S.got.right || 0) + 1; Sound.land((streak % 5) + (n - 1) * 2); burst(X(e.c), F.t + r.y, 1, 9 + e.plus * 2, [tint(e.b.look), '#fff3b0', '#ffffff'], 2, F.v * 0.8); tween(0.34, k => { r.ring.scale.set(1 + 0.24 * Math.sin(k * 3.14), 1 + 0.1 * Math.sin(k * 3.14), 1 + 0.24 * Math.sin(k * 3.14)); }); send(X(e.c), F.t + r.y, e.plus, 0.06); break; }
        case 'bonk': { const v = views.get(e.S), o = v && v['rock' + e.c + ',' + e.r], y = F.t + yOf(e.S, e.r); burst(X(e.c), y + 0.3, 0.9, 12, ['#8f86b5', '#ffffff', '#ffe45c'], 2.2, F.v); if (o) tween(0.4, k => { o.position.x = X(e.c) + Math.sin(k * 26) * 0.07 * (1 - k); }); Sound.play('tap2', { vol: 0.8, rate: 0.7 }); break; }
        case 'wrong': { const v = views.get(e.S), r = v && v.rings[e.c]; if (r) tween(0.4, k => { r.ring.position.x = X(e.c) + Math.sin(k * 24) * 0.08 * (1 - k); }); Sound.play('tap2', { vol: 0.7, rate: 0.8 }); break; }
        case 'miss': Sound.oops(); streak = 0; hud(true); say(word('Missed one.')); break;
        case 'gate': if (e.clean) { streak++; if (streak % 5 === 0) for (const a of actors.values()) burst(...world(a), 9, PARTY, 2.6, F.v); } break;
        case 'join': { for (const v of views.values()) for (const [i, q] of v.guests) if (v.S === e.S && q.seat.c === e.b.step.c && q.node) { const a = actor(e.b); wear(a, e.b.look); give(q.node); q.node = null; burst(X(q.seat.c), F.t - (v.S.d0 - 0.5), 0.8, 7, ['#ffffff', '#ffe45c'], 1.4, F.v); Sound.play('tap', { vol: 0.4, rate: 1.4 }); v.guests.delete(i); return; } break; }
        case 'heart': hud(false, true); break;
        case 'zone': {
          Sound.win(); for (let i = 0; i < 3; i++) tween(0.01, () => burst((Math.random() - 0.5) * 5, F.t + gateY(e.S) + 0.8, 1.2, 20, PARTY, 3.4, F.v * 0.7), { wait: i * 0.14 }); my.zone = Math.max(my.zone, e.zone + 1); save(); skyTo = LOOKS[e.zone % LOOKS.length][0]; Sound.pace(Math.min(1.22, 1 + e.zone * 0.025)); break;
        }
        case 'over': phase = 'ending'; doneAt = clock; unhand(); $('sign').hidden = true; break;
        default: break;
      }
    }
    let trayZone = 0, drawn = -1;
    function newZone(z) {                        // the tray follows the board you are working on, which may be well ahead of the critters
      const S = F.secs.find(s => s.zone === z); trayZone = z; if (S) setTray(S.tools);
      const tell = S && S.tools.map(s => Toy.parse(s).type).filter(k => TELL[k]).pop(), first = z < Fall.ZONES.length; sign(z === 0 ? my.best ? '' : 'Swipe under the animal to lay a slide.' : first && Fall.ZONES[z].is ? TELL[Fall.ZONES[z].is] : z === 6 ? TELL.hole : tell ? 'Mixed toys! Faster and faster.' : '', 4.2);
      say(word('Zone {n}.', { n: z + 1 }));
    }
    let signOff = 0; function sign(t, secs) { $('sign').hidden = !t; $('sign').textContent = word(t || ''); signOff = t ? clock + secs : 0; }

    /* ---------- stars fly to the counter ---------- */
    function send(x, y, n, gap) { const s = V.screen(x, y, 0.6), p = V.at(s[0], s[1], 1.4); for (let i = 0; i < n; i++) flying.push({ t: -i * (gap || 0), x: p[0], y: p[1], a: Math.random() * 6.28 }); }
    function runStars(dt) {
      const el = $('pips').querySelector('.star'), r = fit.star || (fit.star = el ? (q => [q.left + q.width / 2, q.top + q.height / 2])(el.getBoundingClientRect()) : [V.W / 2, 30]), to = V.at(r[0], r[1], 1.4), u = 1 / V.s; fly.count = 0; let in1 = 0;
      for (const f of flying) { f.t += dt * 1.9; if (f.t < 0) continue; const k = Math.min(1, f.t), e = k * k * (3 - 2 * k), bow = Math.sin(k * 3.14); if (k >= 1) { f.end = true; in1++; continue; } addTo(fly, f.x + (to[0] - f.x) * e + Math.cos(f.a) * bow * 0.7, f.y + (to[1] - f.y) * e + Math.sin(f.a) * bow * 0.4, 1.4, 0.16 * (1 - 0.35 * k), 0.16 * (1 - 0.35 * k), 0.1, 0, f.a + clock * 5, 0); }
      if (in1) { flying = flying.filter(f => !f.end); shownStars += in1; const c = $('pips').querySelector('b'); if (c) { c.textContent = shownStars; el.style.transform = 'scale(1.28)'; tween(0.14, () => {}, { tag: 'hud', done: () => { el.style.transform = ''; } }); } } sent(fly); void u;
    }
    const STAR = '<svg class="star" viewBox="0 0 24 24"><path d="m12 2.500 2.900 6.200 6.800.800-5 4.600 1.300 6.700-6-3.300-6 3.300 1.300-6.700-5-4.600 6.800-.800Z" fill="#ffc21a" stroke="#e59400" stroke-width="1.500" stroke-linejoin="round"/></svg>', HEART = '<svg viewBox="0 0 24 24"><path d="M12 20C3 13 3 9 3 8.500a4.700 4.700 0 0 1 9-2 4.700 4.700 0 0 1 9 2C21 9 21 13 12 20Z" fill="#ff5f93"/></svg>';
    function hud(hurt, heal) {
      const el = $('pips'); if (!el.querySelector('.score')) { el.innerHTML = `<span class="score">${STAR}<b>0</b><i>${HEART.repeat(3)}</i></span>`; fit && (fit.star = null); }
      el.querySelector('b').textContent = shownStars; el.firstChild.setAttribute('aria-label', word('{n} stars, {h} hearts left', { n: F.stars, h: F.hearts })); [...el.querySelectorAll('i svg')].forEach((h, i) => { const on = i < F.hearts; h.classList.toggle('gone', !on); if ((hurt && i === F.hearts) || (heal && i === F.hearts - 1)) { h.classList.remove('jolt'); void h.getBoundingClientRect(); h.classList.add('jolt'); } });
    }

    /* ---------- fitting it on the screen ---------- */
    function layout() {
      if (!F || !tower) return; const wd = V.W, ht = V.H, side = wd > ht * 1.02, bar = 58, row = side ? 0 : Math.min(ht * 0.17, 118);
      const s = side ? Math.min(ht / 10.4, (wd - 30) / 8.4, 104) : Math.min(wd / (W + 0.72), (ht - bar - row) / 9.2, 112), gap = 26, tw = side ? Math.min(2.3 * s, 230) : 0, left = side ? (wd - (W + 0.6) * s - gap - tw) / 2 : (wd - (W + 0.6) * s) / 2, px = left + (W + 0.6) * s / 2, top = bar + s * (side ? 1.75 : 1.9);
      V.frame(s, (wd / 2 - px) / s, (top - ht / 2) / s); fit = { s, side, left, top, tw, gap, row, px, star: null }; F.view = (ht - row - top) / s; setTray(null);
      const nx = $('next').style; nx.left = (side ? left + (W + 0.6) * s + gap + tw / 2 : wd / 2) + 'px'; nx.top = (side ? ht / 2 : ht - row / 2 - 4) + 'px';
    }
    function setTray(tools) {
      if (tools) { const k = tools.join(' '); if (k === lastTools && drawn === trayZone && slots.length) return; lastTools = k; } else tools = lastTools.split(' ').filter(Boolean); if (!fit || !tools.length) return; unhand();
      for (const q of slots) give(q.node); while (tray.children.length) { const o = tray.children[0]; tray.remove(o); if (o.userData.own) o.geometry.dispose(); }
      const { s, side } = fit, items = tools.map(t => ({ t, z: Toy.parse(t), w: Toy.TYPES[Toy.parse(t).type].w })), lines = []; if (side) for (const q of items) { const l = lines[lines.length - 1]; if (q.w === 1 && l && l.every(x => x.w === 1) && l.length < 2) l.push(q); else lines.push([q]); } else lines.push(items);
      const wide = l => l.reduce((a, q) => a + q.w + 0.28, 0.24), ww = Math.max(...lines.map(wide)), hh = lines.length * 1.22 + 0.2, k = side ? Math.min(fit.tw / ww, (V.H - 130) / hh, s) : Math.min((V.W - 26) / ww, (fit.row - 18) / hh, s * 1.1), cx = side ? fit.left + (W + 0.6) * s + fit.gap + ww * k / 2 : V.W / 2, cy = side ? V.H / 2 : V.H - fit.row / 2 - 2, zt = 1.5;
      const u = V.at(1, 0, zt)[0] - V.at(0, 0, zt)[0], mid = V.at(cx, cy, zt - 0.12), slab = (a, b, c, r, col, z, sh) => { const o = new T.Mesh(Look.slab(a, b, c, r, 0.05), Look.mat(col, { roughness: 0.58 })); o.position.set(mid[0], mid[1], z); o.castShadow = sh; o.receiveShadow = true; o.userData.own = true; tray.add(o); return o; };
      slab(ww * k * u + 0.1, hh * k * u + 0.1, 0.22, 0.22, '#ffdf9f', zt - 0.16); slab(ww * k * u + 0.28, hh * k * u + 0.28, 0.16, 0.28, LOOKS[trayZone % LOOKS.length][2], zt - 0.27, true); slots = []; drawn = trayZone;
      lines.forEach((l, i) => { let x = cx - (wide(l) * k) / 2 + 0.26 * k; const y = cy - hh * k / 2 + (i * 1.22 + 0.71) * k; for (const q of l) { const px = x + q.w * k / 2, p = V.at(px, y, zt), node = toyOf(Toy.piece(q.z.type, 0, 0, q.z.a, 1)), size = k * u * 0.94; node.position.set(p[0], p[1], zt - 0.05); node.scale.setScalar(size); tray.add(node); const bed = new T.Mesh(Look.slab((q.w + 0.1) * k * u, 1.04 * k * u, 0.03, 0.2 * k * u, 0.01), Look.mat('#f2c67c', { roughness: 0.7 })); bed.position.set(p[0], p[1], zt - 0.05); bed.receiveShadow = true; bed.userData.own = true; tray.add(bed); const slot = { t: q.t, z: q.z, node, size, px, py: y, hit: [px - q.w * k / 2 - 6, y - k * 0.62, px + q.w * k / 2 + 6, y + k * 0.62] }; slots.push(slot); tween(0.36, e => node.scale.setScalar(size * (0.5 + 0.5 * ease.back(e))), { wait: slots.length * 0.05 }); x += (q.w + 0.28) * k; } });
    }

    /* ---------- the finger ---------- */
    // What you touch first decides. On one of your toys it is about that toy: a tap turns it, a swipe across it points it
    // that way, and dragging it away moves it, or takes it off. On the empty board you draw: a slide from each column into the
    // next. The other toys are dragged from the tray, or tapped and then tapped into place.
    // The boards scroll under the finger, so a touch is always measured on the board as it was when it began.
    const placeOf = (x, y, t) => { const [wx, wy] = V.at(x, y, 0.22); return [wx + W / 2, (t === undefined ? F.t : t) - wy]; }, secAt = d => F.secs.find(S => d >= S.d0 - 0.6 && d < S.d0 + S.h + 0.9 && !S.done), active = () => phase === 'on';
    function lay(from, dir, d) {                 // a slide from this column to the next, in this row or the first free one below
      const S = secAt(d); if (!S || from < 0 || from >= W || from + dir < 0 || from + dir >= W) return false; const c = Math.min(from, from + dir); let r = Math.max(0, F.firstRow(S), Math.min(S.h - 1, Math.floor(d - S.d0))); if (press && press.S === S && press.last >= r) r = press.last + 1;
      for (; r < S.h; r++) {
        const own = S.toys.get(c + ',' + r), same = own && own.c === c && own === S.toys.get(c + 1 + ',' + r); if (same && own.type === 'ramp' && own.d === (dir > 0 ? 1 : 0)) { if (press) { press.S = S; press.last = r; } return true; }
        const p = same && own.type !== 'ramp' && Toy.TYPES[own.type].turn ? Object.assign({}, own, { d: dir > 0 ? 1 : 0 }) : Toy.piece('ramp', c, r, '', dir > 0 ? 1 : 0); if (F.put(S, p)) { if (press) { press.S = S; press.last = r; } return true; }
      }
      Sound.play('tap2', { vol: 0.35 }); return false;
    }
    function near(z, x, d) {                     // where this toy would go
      const S = secAt(d); if (!S) return null; const w = Toy.TYPES[z.type].w, fc = x - w / 2, fr = d - S.d0 - 0.5; let best = null;
      for (let c = Math.floor(fc) - 1; c <= Math.floor(fc) + 2; c++) for (let r = Math.max(F.firstRow(S), Math.floor(fr) - 1); r <= Math.floor(fr) + 2; r++) { const far = Math.hypot(c - fc, r - fr), p = Toy.piece(z.type, c, r, z.a, z.d === 0 ? 0 : 1); if (far > 1.1 || (best && far >= best.far) || !F.put(S, p, true)) continue; best = { far, S, p }; } return best;
    }
    function drop(q) { const p = Toy.TYPES[q.p.type].turn && q.p.type !== 'ramp' ? F.aim(q.S, q.p) : q.p; F.put(q.S, p); }
    const turns = p => Toy.TYPES[p.type].turn, refuse = (S, p) => { const v = views.get(S), o = v && v.toys.get(p); if (o) tween(0.25, q => { o.position.z = 0.08 * Math.sin(q * 3.14); }); Sound.play('tap2', { vol: 0.4 }); };
    function touched(S, c, d) {                  // the toy under the finger. A near miss counts if that square is empty
      if (!S) return null; const r = d - S.d0, hit = (x, y) => S.toys.get(Math.floor(x) + ',' + Math.floor(y)), all = S.toys.get(Math.floor(c) + ',' + Math.floor(r)) || S.nail.get(Math.floor(c) + ',' + Math.floor(r)); if (all) return { p: all, sure: true };
      for (const [x, y] of [[0, 0.3], [0, -0.3], [0.25, 0], [-0.25, 0]]) { const p = hit(c + x, r + y); if (p) return { p, sure: false }; } return null;
    }
    function swipe(S, p, from, go) {             // across one of your toys
      const d = go > 0 ? 1 : 0; if (p.d !== d) return F.turn(S, p) || refuse(S, p); if (p.type !== 'ramp') return;
      const a = Math.floor(from), b = a + (d ? 1 : -1); if (b >= 0 && b < W && (b < p.c || b > p.c + 1) && !F.put(S, Toy.piece('ramp', Math.min(a, b), p.r, '', d))) refuse(S, p);     // it points there already: the next one along
    }
    const overTray = (x, y) => fit.side ? x > fit.left + (W + 0.6) * fit.s + fit.gap * 0.5 : y > V.H - fit.row;
    function unhand() { if (press && press.node) give(press.node); press = null; picked = null; spot(null); }
    function down(e) {
      Sound.wake(); if (!active() || press) return; const x = e.clientX, y = e.clientY, q = slots.find(s => x > s.hit[0] && x < s.hit[2] && y > s.hit[1] && y < s.hit[3]); still = 0; rise = 0; try { $('view').setPointerCapture(e.pointerId); } catch (err) { /* synthetic event */ }
      const [c, d] = placeOf(x, y); press = { id: e.pointerId, x, y, touch: e.pointerType !== 'mouse', slot: q, col: c, lane: Math.floor(c), t: F.t, S: null, last: -1, moved: false, hit: q ? null : touched(secAt(d), c, d), on: q ? null : secAt(d), d };
      if (!q && picked && !(press.hit && press.hit.sure)) { const n = near(picked.z, c, d); if (n) { drop(n); press.spent = true; } } if (!q) picked = null;
    }
    function drag(e) {
      const p = press; if (!p || p.id !== e.pointerId || !active()) return; const all = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const q of all.length ? all : [e]) {
        if (!p.moved && Math.hypot(q.clientX - p.x, q.clientY - p.y) > (p.touch && !p.slot ? 12 : 7)) { p.moved = true; if (p.slot) { p.z = p.slot.z; p.node = toyOf(Toy.piece(p.slot.z.type, 0, 0, p.slot.z.a, 1)); V.top.add(p.node); picked = null; Sound.play('tap', { vol: 0.35 }); } }
        if (p.slot || p.node || p.spent || !p.moved) continue;
        if (p.hit && p.hit.sure && !p.hit.p.nailed) {  // holding one of your toys. Far enough away from where it stood, it comes along
          const own = p.hit.p, [c, d] = placeOf(q.clientX, q.clientY, p.t), r = d - p.on.d0; if (p.on.toys.get(own.c + ',' + own.r) !== own) continue;
          if (turns(own) ? !(c < own.c - 1 || c > own.c + 3 || (Math.abs(d - p.d) > 0.55 && Math.abs(d - p.d) > Math.abs(c - p.col) * 0.8)) : Math.hypot(c - p.col, d - p.d) < 0.35) continue;
          if (!F.take(p.on, own, 'held')) { refuse(p.on, own); p.spent = true; continue; } p.z = own; p.own = own; p.node = toyOf(own); V.top.add(p.node); Sound.play('tap', { vol: 0.35 }); continue;
        }
        const [c, d] = placeOf(q.clientX, q.clientY, Math.max(p.t, F.t - 0.5));
        for (let i = 0; i < W && !p.spent; i++) {
          const dir = c > p.lane + 1.1 ? 1 : c < p.lane - 0.1 ? -1 : 0; if (!dir) break; const w = p.wait, lane = p.lane; p.lane += dir; if (lane < 0 || lane >= W) continue;
          if (w) { p.wait = null; if (w.dir === dir) { swipe(w.S, w.p, lane, dir); p.spent = true; } continue; }
          const S = p.S ? null : secAt(d), k = S && Math.floor(d - S.d0), at = S && S.toys.get(lane + dir + ',' + k); if (at && turns(at) && at !== S.toys.get(lane + ',' + k) && at.d !== (dir > 0 ? 1 : 0)) { p.wait = { S, p: at, lane, dir, d }; continue; }     // running into a toy that points the other way: turn it, if the finger goes on across
          lay(lane, dir, d);
        }
      }
      if (p.node) { const up = p.touch ? V.s * 0.55 : 0, at = V.at(e.clientX, e.clientY - up, 1.1); p.at = [e.clientX, e.clientY - up]; p.node.position.set(at[0], at[1], 1.1); }
    }
    function up(e) {
      const p = press; if (!p || p.id !== e.pointerId) return; press = null; spot(null); if (p.node) { give(p.node); if (!active()) return; if (e.type !== 'pointerup') { if (p.own) F.put(p.on, p.own); return; } const n = p.at && !overTray(e.clientX, e.clientY) && near(p.z, ...placeOf(p.at[0], p.at[1])); if (!n) Sound.play('tap2', { vol: 0.4 }); else if (p.own) F.put(n.S, n.p); else drop(n); return; }
      if (p.spent || e.type !== 'pointerup' || !active()) return; if (p.wait) return lay(p.wait.lane, p.wait.dir, p.wait.d); if (p.slot) { picked = picked === p.slot ? null : p.slot; Sound.play('tap', { vol: 0.4 }); return; }
      const S = p.on, own = p.hit && p.hit.p; if (!own || S.done || p.S) return; const go = placeOf(e.clientX, e.clientY, p.t)[0] - p.col;
      if (own.nailed || S.toys.get(own.c + ',' + own.r) !== own) return refuse(S, own); if (!turns(own)) { const o = views.get(S).toys.get(own); tween(0.3, k => { if (o) o.rotation.z = Math.sin(k * 12.6) * 0.09 * (1 - k); }); Sound.play('tap', { vol: 0.4 }); return; }
      if (Math.abs(go) > 0.45) { if (p.hit.sure) swipe(S, own, p.col, go); } else if (!F.turn(S, own)) refuse(S, own);
    }
    // Keys: arrows move the marker, Shift with left or right lays a slide that way, 1 to 9 put that toy down, T turns one, Backspace takes one off.
    function key(k, shift) {
      if (!active()) return false; if (!cursor || !F.secs.includes(cursor.S) || cursor.S.done) { const S = F.secs.find(s => !s.done && !s.solved) || F.secs.find(s => !s.done); cursor = { S, c: S.start[0].c, r: F.firstRow(S) }; } const q = cursor; q.r = Math.max(q.r, F.firstRow(q.S));
      const dir = k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0, step = n => { q.r += n; const i = F.secs.indexOf(q.S); if (q.r >= q.S.h && F.secs[i + 1]) { q.S = F.secs[i + 1]; q.r = 0; } else if (q.r < 0 && i > 0 && !F.secs[i - 1].done) { q.S = F.secs[i - 1]; q.r = q.S.h - 1; } q.r = Math.max(0, Math.min(q.S.h - 1, q.r)); };
      if (dir && shift) { if (lay(q.c, dir, q.S.d0 + q.r + 0.5)) { q.c += dir; if (q.r < q.S.h - 1) q.r++; } } else if (dir) q.c = Math.max(0, Math.min(W - 1, q.c + dir)); else if (k === 'ArrowDown') step(1); else if (k === 'ArrowUp') step(-1);
      else if (/^[1-9]$/.test(k) && slots[+k - 1]) { const z = slots[+k - 1].z, w = Toy.TYPES[z.type].w, p = Toy.piece(z.type, Math.min(q.c, W - w), q.r, z.a, 1); if (F.put(q.S, p, true)) drop({ S: q.S, p }); else Sound.play('tap2', { vol: 0.35 }); }
      else if (k === 'Backspace' || k === 'Delete') { const own = q.S.toys.get(q.c + ',' + q.r); if (own) F.take(q.S, own); } else if (k === 't' || k === 'T') { const own = q.S.toys.get(q.c + ',' + q.r); if (own && (!turns(own) || !F.turn(q.S, own))) refuse(q.S, own); } else return false;
      q.seen = clock; still = 0; return true;
    }

    /* ---------- a helping hand, the first time each toy is needed ---------- */
    let tip = null;
    function help(dt) {
      still += press ? 0 : dt; const S = F.cur; F.calm = !!S && S.sol.some(p => !my.knows[p.type]);
      if (tip && (S !== tip.S || press)) { tip = null; hand(null); } if (tip && !F.fits(tip.S, tip.p)) { tip = null; hand(null); }
      if (S && !tip && !press && !my.knows.turn && still >= 1.5 && !S.solved) { const p = S.placed.find(q => F.turnSolves(S, q)); if (p) { still = 0; tip = { S, p }; sign('Tap a slide to turn it round.', 4); return hand({ t: 0, long: 9, from: () => V.screen(X(p.c) + 0.5, F.t + yOf(S, p.r), 0.3) }); } }
      if (!S || tip || press || still < 1.5 || F.since === null || !F.calm) return; const a = F.rescue(S); still = 0; if (!a || !a.toys.length) return; const p = a.toys.find(q => !my.knows[q.type]) || a.toys[0], y = () => F.t + yOf(S, p.r), cell = c => () => V.screen(X(c), y(), 0.3);
      tip = { S, p }; if (p.type === 'ramp') return hand({ t: 0, long: 9, from: cell(p.d ? p.c : p.c + 1), to: cell(p.d ? p.c + 1 : p.c) }); const q = slots.find(s => s.z.type === p.type && s.z.a === p.a); if (q) hand({ t: 0, long: 9, from: () => [q.px, q.py], to: cell(p.c + (Toy.TYPES[p.type].w - 1) / 2) });
    }

    /* ---------- every frame ---------- */
    function dotsAndStars() {
      dots.count = stars.count = 0; const t = F.t, low = t + F.view + 1.2;
      for (const S of F.secs) {
        if (S.d0 > low || S.done) { if (!S.done) continue; } const v = views.get(S); if (!v) continue;
        for (const k of S.stars) if (!S.got.has(k)) { const [c, r] = k.split(',').map(Number); addTo(stars, X(c), yOf(S, r) + 0.03 * Math.sin(clock * 2.4 + c), 0.24, 0.17, 0.17, 0.11, 0, Math.sin(clock * 1.8 + r + c) * 0.9, 0); }
        if (S.done) continue; if (S.foresee !== v.drawn) { v.drawn = S.foresee; v.drawnAt = clock; }
        for (const w of S.foresee.ways) {
          if (w.end || w.t1 !== undefined && w.t1 < t) continue; const n = w.jump !== undefined ? 1 : 3;
          if (w.bonk) { if (w.t > t) for (const s of [-1, 1]) for (let i = -1; i < 2; i++) addTo(dots, X(w.c) + i * 0.13, yOf(S, w.r) + 0.46 + i * s * 0.11, 0.66, 1.15, 1.15, 0.8, 0, 0, 0, '#ff3b4e'); continue; }
          for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, tt = w.t + (w.t1 - w.t) * u - t; if (tt < 0.16) continue; const o = Look.along(w, n === 1 ? 0.1 : u), cx = w.p ? X(w.p.c) + (Toy.TYPES[w.p.type].w - 1) / 2 : X(w.c), e = Math.min(1, (tt - 0.16) * 3, Math.max(0, (clock - v.drawnAt) * 9 - (w.r + u) * 0.5)); if (e <= 0) continue; const q = e * (w.p ? 1.05 : 0.9); addTo(dots, cx + o[0], yOf(S, w.r) + o[1], w.p ? 0.5 : 0.1, q, q, q * 0.6, 0, 0, 0, INK[(u < 0.5 ? w.look : w.out)[0]] || '#ffffff'); }
        }
      }
      sent(dots); sent(stars);
    }
    function update(dt) {
      clock += dt; if (!F || !tower) return; if (sky !== skyTo) { sky += (skyTo - sky) * Math.min(1, dt * 0.9); if (Math.abs(sky - skyTo) < 0.002) sky = skyTo; V.back.hue(sky); }
      if (phase !== 'over') { F.ahead(1.6); F.run(dt); } for (const e of F.news.splice(0)) hear(e);
      for (let n = 0, t0 = performance.now(); todo.length && (n < 1 || performance.now() - t0 < 1.2); n++) todo.shift()();
      tower.position.y = F.t; for (const b of F.balls) move(actors.get(b.id) || actor(b)); if (actors.size > F.balls.length) { const on = new Set(F.balls.map(b => b.id)); for (const a of [...actors.values()]) if (!on.has(a.b.id)) retire(a); }
      for (const v of views.values()) {
        for (const q of v.guests.values()) if (q.node) { q.node.position.y = -(v.S.d0 - 0.82) + Math.abs(Math.sin(clock * 2.6 + q.t0)) * 0.09; }
        for (const r of v.rings) if (r) { const on = v.S.solved && !v.S.missed ? 1 : 0; r.lit += (on - r.lit) * Math.min(1, dt * 8); r.halo.visible = r.lit > 0.03; r.halo.scale.setScalar(r.lit * (0.9 + 0.06 * Math.sin(clock * 4))); }
        for (const o of v.toys.values()) { const P = o.userData.parts; if (P.swirl) P.swirl.rotation.z += dt * 2.2 * P.way; }
      }
      if (streak >= 5 && phase === 'on' && Math.random() < dt * 14) { const l = [...actors.values()].filter(a => a.b.step.type === 'cell'); if (l.length) { const a = l[Math.floor(Math.random() * l.length)]; burst(...world(a), 1, [PARTY[Math.floor(clock * 6) % 6]], 0.5, F.v); } }
      for (const s of slots) if (s.node) s.node.rotation.z = picked === s ? Math.sin(clock * 9) * 0.07 : 0;
      if (press && press.node && press.at) { const n = !overTray(press.at[0], press.at[1]) && near(press.z, ...placeOf(press.at[0], press.at[1])); press.node.rotation.z = Math.sin(clock * 7) * 0.025; n ? spot(n.S, n.p) : spot(null); }
      else if (cursor && cursor.seen > clock - 6 && F.secs.includes(cursor.S) && !cursor.S.done) spot(cursor.S, Toy.piece('hoop', cursor.c, Math.max(cursor.r, F.firstRow(cursor.S)), 'g', 1)); else if (!press) spot(null);
      dotsAndStars(); runStars(dt); if (signOff && clock > signOff && phase === 'on') { $('sign').hidden = true; signOff = 0; $('zones').hidden = true; } if (phase === 'on') { if (F.cur && F.cur.zone !== trayZone && !press) newZone(F.cur.zone); help(dt); }
      if (phase === 'ending' && clock - doneAt > 2.1) finish();
    }

    /* ---------- beginning and end ---------- */
    function warm() {                            // make everything once, before it is needed
      if (warm.done) return; warm.done = true; const o = new T.Group(); for (const h of [4, 5, 6]) mould('wood' + h, () => Look.board({ w: W, h, shut: new Set() }, ['#f3e4cf', '#8877cc']));
      const keep = []; for (const s of ['\\', 'x', 't', '@g', 'o', '?p>', '^c', 'w', '*', 'i', 'u']) { const z = Toy.parse(s); keep.push(toyOf(Toy.piece(z.type, 0, 0, z.a, 1))); } for (const l of ['p', 'y', 'b', 'g', 'pc', 'yt', '(b,p)']) keep.push(skinOf(l)); keep.push(take('rock', Look.rock), boardOf(4, 0, 0), halo(), ringOf('#ffc53d'), bowlOf('#9fd8e6'), umbrella(0), bubble(), take('cloud', () => Look.cloud(0.95)), card(['p'])); keep.forEach(q => o.add(q)); o.add(dots, stars, fly); V.ready(o); keep.forEach(give);
    }
    function start(zone) {
      stop(); warm(); zone = Math.max(0, zone || 0); V.sky('space'); tower = new T.Group(); tray = new T.Group(); g.scene.add(tower); V.top.add(tray, fly); tower.add(dots, stars, ...glow);
      ropes = new T.Group(); for (const s of [-1, 1]) Look.add(ropes, new T.CylinderGeometry(0.035, 0.035, 44, 8), Look.gold(), s * 2.15, 0, -0.34, 1); g.scene.add(ropes);
      F = Fall.Flight({ seed: (Math.random() * 1e9) | 0, zone, pace: Math.min(4, my.pace * 1.12) }); phase = 'on'; streak = 0; shownStars = 0; flying = []; todo = []; still = 0; cursor = null; lastTools = F.secs[0].tools.join(' '); trayZone = zone; tray.visible = true; document.body.classList.remove('over'); hud(); layout(); sky = skyTo = LOOKS[zone % LOOKS.length][0]; V.back.hue(sky); for (const e of F.news.splice(0)) hear(e); newZone(zone); chips(); while (todo.length) todo.shift()(); Sound.music('daily-beetle');
    }
    let ropes = null;
    function chips() { const el = $('zones'), n = Math.min(my.zone, 99); el.hidden = n < 2; if (n < 2) return; const from = Math.max(1, n - 7); el.innerHTML = Array.from({ length: n - from + 1 }, (_, i) => from + i).map(i => `<button data-z="${i - 1}" style="--c:${LOOKS[(i - 1) % LOOKS.length][2]}" class="${i - 1 === F.secs[0].zone && phase === 'on' ? 'here' : ''}" aria-label="${word('Start in zone {n}', { n: i })}">${i}</button>`).join(''); if (phase === 'on' && !signOff) signOff = clock + 3.6; }
    function finish() {
      phase = 'over'; tray.visible = false; document.body.classList.add('over'); my.pace = F.pace; const was = my.best; my.best = Math.max(my.best, F.stars); save(); shownStars = F.stars; flying = []; hud(); hand(null); tip = null; $('sign').hidden = false; $('sign').textContent = word(F.stars > was && was ? '{n} stars. Your best yet!' : F.stars > was ? '{n} stars!' : '{n} stars. Your best is {best}.', { n: F.stars, best: my.best }); say($('sign').textContent); if (F.stars > was) { Sound.win(); for (let i = 0; i < 4; i++) tween(0.01, () => burst((Math.random() - 0.5) * 5, 1 - Math.random() * 4, 1.2, 24, PARTY, 4), { wait: i * 0.2 }); }
      $('next').hidden = false; chips();
    }
    function stop() {
      document.body.classList.remove('over'); if (!tower) return; if (F && phase === 'on' && F.gates > 5) { my.pace = F.pace; my.best = Math.max(my.best, F.stars); save(); } unhand(); for (const a of [...actors.values()]) retire(a); for (const S of [...views.keys()]) strike(S); for (const q of slots) give(q.node); slots = []; for (const o of tray.children.slice()) if (o.userData.own) o.geometry.dispose(); V.top.remove(tray, fly); tower.remove(dots, stars, ...glow); g.scene.remove(tower, ropes); ropes.children.forEach(o => o.geometry.dispose()); tower = tray = F = null; todo = []; phase = 'off'; tip = null; sky = skyTo = 0; V.back.hue(0); $('zones').hidden = true; Sound.pace(1);
    }
    function level() {                           // the section in play, in the form the notebook reads
      const S = F && (F.cur || F.secs.find(s => !s.done)); if (!S) return null; const top = {}, home = {}; for (const s of S.start) top[s.c] = (top[s.c] ? top[s.c] + ' ' : '') + s.look; S.want.forEach((l, c) => { if (l.length) home[c] = l.join(' '); });
      return { L: { w: W, h: S.h, top, home, nail: S.nails.map(p => [Toy.code(p), p.c, p.r]), block: [...S.shut].map(k => k.split(',').map(Number)), tray: S.tools.slice() }, placed: S.placed.slice() };
    }
    return { start, stop, update, layout, down, drag, up, key, level, warm, get F() { return F; }, get phase() { return phase; }, get tray() { return tray; }, actorOf: b => actors.get(b.id), get slots() { return slots; }, placeOf, yOf, X, pool: () => [moulds.size, [...shelf.values()].reduce((a, l) => a + l.length, 0)], best: () => my.best };
  };
})(window);
