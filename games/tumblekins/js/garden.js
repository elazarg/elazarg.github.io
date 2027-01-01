// The view behind the board. It never moves, so it is photographed once: many passes, each from a slightly different
// point on a wide lens and with the sun slightly elsewhere, add up to real depth of field and soft shadows.
(function (root) {
  'use strict';
  const T = root.THREE, { SKY, SPHERE, mat, mix, canvas, texture } = root.Look, PI = Math.PI, TAU = PI * 2;
  const FOV = 24, TAN = Math.tan(FOV * PI / 360), TILT = 0.085, TALL = 9, DIST = TALL / 2 / TAN, GROUND = -3.9;
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), C = new T.Color();

  function dice(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  // many copies of one shape: put(x, y, z, rx, ry, rz, sx, sy, sz, colour)
  function many(geo, m, max) {
    const o = new T.InstancedMesh(geo, m, max); o.count = 0; o.frustumCulled = false; o.receiveShadow = true; o.setColorAt(0, C);
    o.put = (x, y, z, a, b, c, sx, sy, sz, col) => { if (o.count >= max) return; M.compose(P.set(x, y, z), Q.setFromEuler(E.set(a, b, c, 'YXZ')), S.set(sx, sy, sz)); o.setMatrixAt(o.count, M); o.setColorAt(o.count++, col); }; return o;
  }
  const leafy = () => new T.MeshStandardMaterial({ roughness: 0.75, side: T.DoubleSide, vertexColors: true, envMapIntensity: 0.45 });
  function shape(pos, idx, shade, nor) { const g = new T.BufferGeometry(), n = pos.length / 3; g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); if (nor) g.setAttribute('normal', new T.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => nor[i % 3]), 3)); else g.computeVertexNormals(); g.setAttribute('color', new T.Float32BufferAttribute(shade.flatMap(s => [s, s, s]), 3)); return g; }
  const blade = () => shape([-0.5, 0, 0, 0.5, 0, 0, -0.38, 0.5, 0.1, 0.38, 0.5, 0.1, 0, 1, 0.42], [0, 1, 2, 1, 3, 2, 2, 3, 4], [0.5, 0.5, 0.85, 0.85, 1.18], [0, 0.94, 0.34]);
  const leaf = () => shape([0, 0, 0, -0.34, 0.42, 0.1, 0.34, 0.42, 0.1, 0, 0.5, 0, 0, 1, 0.06], [0, 3, 1, 0, 2, 3, 1, 3, 4, 3, 2, 4], [0.8, 1, 1, 0.9, 1.08]);
  const petal = () => shape([0, 0, 0, -0.3, 0.55, 0.1, 0.3, 0.55, 0.1, 0, 0.6, 0.02, -0.18, 0.95, 0.06, 0.18, 0.95, 0.06], [0, 3, 1, 0, 2, 3, 1, 3, 4, 3, 2, 5, 4, 3, 5], [0.8, 1, 1, 0.92, 1.05, 1.05]);

  function sky(k, name, aspect, rnd) {
    const H = 1024, W = Math.round(Math.min(2048, H * Math.max(0.5, aspect)));
    return texture(canvas(W, H, x => {
      const q = x.createLinearGradient(0, 0, 0, H * 0.34); q.addColorStop(0, k.sky[0]); q.addColorStop(0.66, k.sky[1]); q.addColorStop(1, k.sky[2]); x.fillStyle = name === 'space' ? k.sky[0] : q; x.fillRect(0, 0, W, H);
      if (name === 'space') {
        const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0d1138'); g.addColorStop(0.45, '#2b2468'); g.addColorStop(0.75, '#7a4a9c'); g.addColorStop(1, '#f2a0b8'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 46; i++) { const u = rnd(), a = u * W * 1.1 - W * 0.05, b = H * (0.5 - 0.42 * u + (rnd() - 0.5) * 0.24), r = H * (0.05 + rnd() * 0.15), n = x.createRadialGradient(a, b, 0, a, b, r), c = ['120,70,190', '60,90,200', '190,70,150', '50,130,170'][i % 4]; n.addColorStop(0, `rgba(${c},.17)`); n.addColorStop(1, `rgba(${c},0)`); x.fillStyle = n; x.fillRect(a - r, b - r, r * 2, r * 2); }
      }
      if (name === 'space' || name === 'night') for (let i = 0; i < (name === 'space' ? 620 : 260); i++) { const a = rnd() * W, b = rnd() * H * (name === 'space' ? 0.8 : 0.3), r = 0.5 + rnd() ** 5 * 2.6; x.fillStyle = ['#ffffff', '#ffe9c4', '#cfe0ff'][i % 3]; x.globalAlpha = 0.35 + rnd() * 0.65; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); if (r > 1.9) { const n = x.createRadialGradient(a, b, 0, a, b, r * 7); n.addColorStop(0, 'rgba(200,215,255,.45)'); n.addColorStop(1, 'rgba(200,215,255,0)'); x.fillStyle = n; x.fillRect(a - r * 7, b - r * 7, r * 14, r * 14); } }
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      const a = W * (name === 'space' ? 0.13 : 0.16), b = H * (name === 'space' ? 0.17 : 0.1), r = H * 0.42, n = x.createRadialGradient(a, b, 0, a, b, r), c = name === 'night' || name === 'space' ? '255,240,200' : '255,252,225'; n.addColorStop(0, `rgba(${c},${name === 'night' || name === 'space' ? 0.34 : 0.85})`); n.addColorStop(0.25, `rgba(${c},.2)`); n.addColorStop(1, `rgba(${c},0)`); x.fillStyle = n; x.fillRect(0, 0, W, H);
    }));
  }

  // Clouds are heaps of soft painted puffs, each bright above and shaded below, laid from the top of the heap down.
  let puffArt = null;
  function puffs(g, rnd, light, shade, x, y, z, w, tall, n) {
    if (!puffArt) puffArt = texture(canvas(256, 256, c => { const q = dice(99); for (let i = 0; i < 70; i++) { const a = q() * TAU, d = Math.sqrt(q()) * 70, r = 22 + q() * 34, X = 128 + Math.cos(a) * d, Y = 128 + Math.sin(a) * d * 0.86, n = c.createRadialGradient(X, Y, r * 0.15, X, Y, r); n.addColorStop(0, 'rgba(255,255,255,.5)'); n.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = n; c.fillRect(0, 0, 256, 256); } }));
    const m = new T.MeshBasicMaterial({ map: puffArt, transparent: true, depthWrite: false, vertexColors: true, fog: false }), lo = new T.Color(shade), hi = new T.Color(light);
    const q = new T.PlaneGeometry(1, 1, 1, 4), col = []; for (let i = 0; i < q.attributes.position.count; i++) { const t = q.attributes.position.getY(i) + 0.5, e = t * t * (3 - 2 * t); C.copy(lo).lerp(hi, Math.min(1, e * 1.35)); col.push(C.r, C.g, C.b); } q.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    const o = many(q, m, n), L = []; for (let i = 0; i < n; i++) { const u = (rnd() * 2 - 1), dome = Math.sqrt(1 - u * u) * (0.55 + 0.45 * Math.sin(u * 5 + x) ** 2), v = rnd(); L.push([u * w, v * tall * dome, (0.55 + rnd() * 0.5) * tall * (0.75 + 0.4 * (1 - v))]); }
    L.sort((a, b) => b[1] - a[1]); L.forEach(([a, b, r], i) => o.put(x + a, y + b, z + i * 0.002, 0, 0, (rnd() - 0.5) * 0.7, r * 1.35, r * 1.15, 1, C.setScalar(0.94 + rnd() * 0.08))); o.receiveShadow = false; g.add(o); return o;
  }

  function build(name, aspect) {
    const k = SKY[name], g = new T.Scene(), rnd = dice(41 + name.length * 977), dark = name === 'night' || name === 'space';
    const half = z => (DIST - z) * TAN * aspect;   // half the width of what you can see at depth z
    g.background = sky(k, name, aspect, rnd); g.fog = new T.Fog(mix(k.sky[1], k.sky[2], 0.4), 42, dark ? 230 : 210);
    const sun = new T.DirectionalLight(k.sun, k.power * 1.25); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04;
    const reach = Math.max(16, half(-20) + 3); Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: 20, bottom: -20, near: 1, far: 90 }); sun.target.position.set(0, GROUND, -9); g.add(sun, sun.target, new T.HemisphereLight(mix(k.sky[1], '#ffffff', 0.4), k.ground, dark ? 0.3 : 0.38));
    const ball = (c, x, y, z, r, e) => { const o = new T.Mesh(SPHERE, e ? new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(e), fog: false }) : new T.MeshStandardMaterial({ color: c, roughness: 1, fog: false })); o.position.set(x, y, z); o.scale.setScalar(r); g.add(o); return o; };

    if (name === 'space') {                        // the top of the clouds, under the stars
      const u = half(-46), mx = -u * 0.7, my = 5.4; ball('#fff1cf', mx, my, -46, 2.7, 1.02); for (const [x, y, r] of [[-0.3, 0.3, 0.24], [0.35, 0.1, 0.17], [-0.05, -0.42, 0.19], [0.25, 0.52, 0.11], [-0.55, -0.1, 0.12]]) ball('#efd8ab', mx + x * 2.7, my + y * 2.7, -43.2, r * 2.7, 1).scale.z = 0.1;
      const pl = ball('#ff9fb4', u * 0.76, 5.6, -48, 1.5), ring = new T.Mesh(new T.TorusGeometry(2.45, 0.26, 2, 90), new T.MeshStandardMaterial({ color: '#ffe0a0', roughness: 0.8, fog: false })); ring.position.copy(pl.position); ring.rotation.set(1.25, 0.35, 0); g.add(ring); ball('#7fd6d0', u * 0.42, 9, -50, 0.5);
      for (let i = 0; i < 17; i++) { const z = -52 + i * 3.1, t = i / 16, n = 2 + Math.round(aspect), c = mix('#ffc9dc', '#fff4fb', t), d = mix('#b06cb4', '#9d86dc', t); for (let j = 0; j <= n; j++) puffs(g, rnd, c, d, ((j + (i % 2) * 0.5) / n * 2 - 1) * (half(z) + 1), GROUND - 2.4 + (1 - t) * 1.2, z + j * 0.1, half(z) / n * 1.7 + 1, 2.1 + rnd() * 1.1, 26); }
      return { scene: g, sun };
    }

    const base = new T.Color(k.ground), ground = new T.Mesh(new T.PlaneGeometry(240, 170), new T.MeshStandardMaterial({ color: mix(k.ground, '#1e4a28', dark ? 0.25 : 0.2), roughness: 1, envMapIntensity: 0.25 })); ground.rotation.x = -PI / 2; ground.position.set(0, GROUND, -35); ground.receiveShadow = true; g.add(ground);
    const wave = (x, z) => Math.sin(x * 0.55 + z * 0.3) + Math.sin(x * 0.21 - z * 0.47 + 2) + 0.6 * Math.sin(x * 1.3 + z * 1.1);
    const grass = many(blade(), leafy(), 52000), hot = new T.Color(mix(k.ground, '#fff6a0', dark ? 0.08 : 0.34)), cool = new T.Color(mix(k.ground, '#135a3a', 0.26));
    for (let i = 0; i < 52000; i++) { const z = 6.5 - 40 * rnd() ** 1.7, x = (rnd() * 2 - 1) * (half(z) + 0.6), t = Math.max(0, Math.min(1, 0.5 + wave(x, z) * 0.19 + (rnd() - 0.5) * 0.45)), far = 1 + Math.max(0, -z) * 0.045, h = (0.15 + rnd() * 0.17) * (1 + 0.16 * wave(x, z)); grass.put(x, GROUND, z, (rnd() - 0.5) * 0.5, rnd() * TAU, (rnd() - 0.5) * 0.5, 0.034 * far, Math.max(0.07, h) * (1 + (far - 1) * 0.3), 0.3, C.copy(cool).lerp(hot, t)); }
    g.add(grass);

    // flowers in drifts
    const pet = many(petal(), leafy(), 9000), hearts = many(SPHERE, mat('#ffffff', { roughness: 0.8 }), 1100), stems = many(blade(), leafy(), 2400), green = new T.Color(mix(k.tree, '#ffffff', 0.05)), tints = (dark ? ['#dfe6ff', '#b9a8ff', '#ffe9a8', '#a8d8ff'] : ['#ffffff', '#ffd23e', '#ff86b4', '#b898ff', '#ff6f5e']).map(c => new T.Color(c)), yolk = new T.Color('#ffb21f'), cream = new T.Color('#fff3c8');
    for (let d = 0; d < 46; d++) {
      const z0 = 3.6 - 19 * rnd(), x0 = (rnd() * 2 - 1) * half(z0), c = tints[d % tints.length], n = 5 + Math.floor(rnd() * 14), sort = d % 3;
      for (let i = 0; i < n; i++) {
        const a = rnd() * TAU, r = Math.sqrt(rnd()) * 1.5, x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r * 0.8, mid = z > -4.5 && Math.abs(x) < Math.max(2.4, half(z) * 0.42) && rnd() < 0.72, h = 0.24 + rnd() * 0.2, s = 0.09 + rnd() * 0.045, m = sort === 2 ? 5 : 8, face = 0.75 + rnd() * 0.4; if (mid) continue;     // fewer where the pots stand
        stems.put(x, GROUND, z, 0, rnd() * TAU, 0, 0.03, h, 0.05, green); stems.put(x, GROUND, z, 0.7, rnd() * TAU, 0, 0.07, 0.17, 0.3, green);
        const o = new T.Object3D(); o.rotation.set(face - PI / 2 + 0.55, (rnd() - 0.5) * 0.9, 0, 'YXZ'); o.position.set(x, GROUND + h, z); o.updateMatrix();
        for (let j = 0; j < m; j++) { const e = new T.Object3D(); e.rotation.set(sort === 1 ? -0.5 : 0.16, 0, 0); const b = new T.Object3D(); b.rotation.z = j / m * TAU; b.updateMatrix(); e.scale.set(s * (m === 5 ? 1.5 : 0.95), s * 1.25, s); e.updateMatrix(); M.multiplyMatrices(o.matrix, b.matrix).multiply(e.matrix); if (pet.count < 9000) { pet.setMatrixAt(pet.count, M); pet.setColorAt(pet.count++, c); } }
        if (hearts.count < 1100) { M.copy(o.matrix).scale(S.set(s * 0.42, s * 0.42, s * 0.26)); hearts.setMatrixAt(hearts.count, M); hearts.setColorAt(hearts.count++, sort === 1 ? cream : yolk); }
      }
    }
    pet.castShadow = true; g.add(pet, hearts, stems);

    // trees and bushes: a dark heart with a coat of leaves
    const LEAVES = 46000, coat = many(leaf(), leafy(), LEAVES), heart = many(SPHERE, mat('#ffffff', { roughness: 1, envMapIntensity: 0.2 }), 260), bark = many(new T.CylinderGeometry(0.6, 1, 1, 12), mat('#ffffff', { roughness: 0.9 }), 120), wood = new T.Color(dark ? '#5c4a66' : '#94643f'); coat.castShadow = true; heart.castShadow = bark.castShadow = true;
    const light = new T.Color(mix(k.tree, name === 'candy' ? '#ffffff' : '#fff27a', dark ? 0.12 : 0.36)), deep = new T.Color(mix(k.tree, name === 'candy' ? '#b03a78' : '#0d3f30', 0.38)), D = new T.Vector3();
    const clump = (x, y, z, r, n) => {
      heart.put(x, y, z, 0, 0, 0, r * 0.84, r * 0.8, r * 0.84, C.copy(deep).lerp(light, 0.16));
      for (let i = 0; i < n; i++) { const a = rnd() * TAU, b = 1 - 2 * rnd(), q = Math.sqrt(1 - b * b), u = r * (0.84 + rnd() * 0.24); D.set(Math.cos(a) * q, b, Math.sin(a) * q); if (D.z < -0.45) continue; const s = (0.2 + rnd() * 0.12) * (0.62 + r * 0.42); coat.put(x + D.x * u, y + D.y * u * 0.94, z + D.z * u, Math.acos(Math.max(-1, Math.min(1, D.y))) * 0.8 + (rnd() - 0.5), Math.atan2(D.x, D.z) + (rnd() - 0.5) * 0.9, (rnd() - 0.5) * 1.2, s, s * 1.25, s, C.copy(deep).lerp(light, Math.max(0, Math.min(1, 0.42 + D.y * 0.36 - D.x * 0.16 + (rnd() - 0.5) * 0.5)))); }
    };
    const tree = (x, z, h, r) => { bark.put(x, GROUND + h / 2, z, 0, rnd() * 6, (rnd() - 0.5) * 0.07, 0.17 * r, h * 1.15, 0.17 * r, wood); for (const s of [-1, 1]) bark.put(x + s * 0.3 * r, GROUND + h * 0.95, z, 0, 0, -s * 0.7, 0.07 * r, h * 0.5, 0.07 * r, wood); const y = GROUND + h; clump(x, y + r * 0.85, z, r, 620); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + rnd(), q = r * (0.5 + rnd() * 0.16); clump(x + Math.cos(a) * r * 0.78, y + r * (0.45 + rnd() * 0.5), z + Math.sin(a) * r * 0.55, q, 330); } };
    for (let i = 0; i < 11; i++) { const z = -5.5 - i * 1.55 - rnd() * 1.2, side = i % 2 ? 1 : -1, x = side * (half(z) * (0.62 + rnd() * 0.42) + 0.4); tree(x, z, 1.25 + rnd() * 1, 0.95 + rnd() * 0.55); }
    for (let i = 0; i < 9; i++) { const z = -4.2 - rnd() * 14, x = (i % 2 ? 1 : -1) * half(z) * (0.45 + rnd() * 0.6); clump(x, GROUND + 0.28, z, 0.5 + rnd() * 0.3, 420); clump(x + 0.55, GROUND + 0.18, z + 0.1, 0.36 + rnd() * 0.15, 260); }
    g.add(coat, heart, bark);

    // hills, with woods on them
    const far = many(new T.SphereGeometry(1, 12, 9), mat('#ffffff', { roughness: 1, envMapIntensity: 0.25 }), 2600); far.castShadow = true;
    [[-66, 1.15, 10.6, 0], [-50, 0.9, 7.9, 1], [-36, 0.72, 5.3, 2]].forEach(([z, w, h, c]) => {
      const n = 4, u = half(z); for (let j = 0; j <= n; j++) {
        const geo = new T.SphereGeometry(1, 64, 32, 0, TAU, 0, PI / 2), q = geo.attributes.position, col = [], x0 = (j / n * 2 - 1) * u * 1.05 + (rnd() - 0.5) * u * 0.3, W = u * w * (0.5 + rnd() * 0.3) + 3, H = h * (0.72 + rnd() * 0.36), a = new T.Color(k.hills[c]), b = new T.Color(mix(k.hills[c], '#ffffff', 0.2)), ph = rnd() * 9;
        for (let i = 0; i < q.count; i++) { const X = q.getX(i), Y = q.getY(i), Z = q.getZ(i), t = 0.5 + 0.5 * Math.sin(X * 9 + ph + Math.sin(Z * 7 + Y * 8) * 1.3); q.setY(i, Y * (1 + 0.05 * Math.sin(X * 6 + ph) + 0.03 * Math.sin(X * 13 + Z * 5))); C.copy(a).lerp(b, t); col.push(C.r, C.g, C.b); }
        geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.computeVertexNormals(); const m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.25 })); m.position.set(x0, GROUND - 0.4, z); m.scale.set(W, H, 7); m.receiveShadow = true; g.add(m);
        for (let w = 0; w < 5; w++) { const e0 = (rnd() * 2 - 1) * 0.75, f0 = 0.1 + rnd() * 0.5; for (let i = 0; i < 24; i++) { const e = e0 + (rnd() - 0.5) * 0.24, f = f0 + (rnd() - 0.5) * 0.24, y = Math.sqrt(Math.max(0, 1 - e * e - f * f)), r = (0.24 + rnd() * 0.26) * (1.5 - c * 0.24); if (f < 0 || y < 0.2) continue; far.put(x0 + e * W, GROUND - 0.4 + y * H * (1 + 0.05 * Math.sin(e * 6 + ph)) + r * 0.3, z + f * 7, 0, 0, 0, r, r * 1.15, r, C.set(k.hills[c]).lerp(deep, 0.3 + 0.12 * c + rnd() * 0.16)); } }
      }
    }); g.add(far);

    const pale = dark ? '#8d90d6' : mix('#ffffff', k.sky[2], 0.12), under = dark ? '#3a3f86' : mix(k.sky[1], '#8f9fd0', name === 'morning' || name === 'noon' || name === 'meadow' ? 0.3 : 0.45);
    for (let i = 0; i < 5; i++) { const z = -78 + i * 1.5, a = (i * 0.37 + 0.33) % 1; puffs(g, rnd, pale, under, (a * 2 - 1) * half(z) * 1.05, 6.6 + (i * 5 % 6) * 0.72, z, 3.2 + rnd() * 3, 1.5 + rnd() * 0.9, 34); }
    if (dark) { ball('#fff3cf', -half(-62) * 0.68, 8.2, -62, 1.5, 1); for (let i = 0; i < 34; i++) { const z = 2 - rnd() * 22; ball('#fff2a0', (rnd() * 2 - 1) * half(z), GROUND + 0.4 + rnd() * 2.6, z, 0.022 + rnd() * 0.02, 2.4); } }
    else ball('#fffdf0', -half(-90) * 0.68, 10.2, -90, 2.1, 1.5);
    return { scene: g, sun };
  }

  /* ---------- the camera with a lens ---------- */
  function backdrop(ren, env) {
    const N = 56, cam = new T.PerspectiveCamera(FOV, 1, 1, 180), half = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: true };
    const one = new T.WebGLRenderTarget(4, 4, half), sum = new T.WebGLRenderTarget(4, 4, Object.assign({}, half, { depthBuffer: false })), flat = new T.PlaneGeometry(2, 2), oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}';
    const plus = new T.Mesh(flat, new T.ShaderMaterial({ uniforms: { a: { value: one.texture } }, vertexShader: vs, fragmentShader: 'uniform sampler2D a;varying vec2 v;void main(){gl_FragColor=vec4(min(texture2D(a,v).rgb,vec3(6.)),1.);}', blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, depthTest: false, depthWrite: false })), add = new T.Scene(); plus.frustumCulled = false; add.add(plus);
    const show = new T.Mesh(flat, new T.ShaderMaterial({ uniforms: { a: { value: sum.texture }, n: { value: 1 }, hue: { value: 0 } }, vertexShader: vs, depthTest: false, depthWrite: false,
      fragmentShader: 'uniform sampler2D a;uniform float n,hue;varying vec2 v;float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}void main(){vec3 c=texture2D(a,v).rgb/n;vec2 q=v-.5;c*=1.-.34*dot(q,q);c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));if(hue!=0.){vec3 k=vec3(.57735);float s=sin(hue),o=cos(hue);float l=dot(c,vec3(.3,.59,.11));c=c*o+cross(k,c)*s+k*dot(k,c)*(1.-o);c+=(l-dot(c,vec3(.3,.59,.11)))*.8;c=clamp(c,0.,1.);}gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)/200.,1.);}' }));
    show.frustumCulled = false; show.renderOrder = -1000;
    let yard = null, key = '', n = 0, W = 4, H = 4, s0 = null;
    const api = { mesh: show, get left() { return yard ? N - n : 0; }, hue: h => { show.material.uniforms.hue.value = h; } };   // turning all its colours round costs nothing
    api.set = (name, w, h) => {
      const k = [name, w, h].join(); if (k === key) return; key = k; const q = Math.min(1, Math.sqrt(1900000 / (w * h))) * Math.min(1.5, root.devicePixelRatio || 1); W = Math.max(4, Math.round(w * Math.min(q, 1.5))); H = Math.max(4, Math.round(h * Math.min(q, 1.5)));
      if (yard) { yard.scene.background.dispose(); yard.sun.shadow.map && yard.sun.shadow.map.dispose(); yard.scene.traverse(o => { if (o.geometry && o.geometry !== SPHERE) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); }
      const t0 = performance.now(); yard = build(name, w / h); api.ms = Math.round(performance.now() - t0); yard.scene.environment = env; s0 = new T.Vector3(-9, 15, 9).normalize();
      one.setSize(W, H); sum.setSize(W, H); cam.aspect = w / h; cam.updateProjectionMatrix(); n = 0; ren.setRenderTarget(sum); ren.setClearColor(0, 0); ren.clear(); ren.setRenderTarget(null); api.more(5);
    };
    const A = 0.14;                                 // the lens: sharp at the board, soft in the distance
    api.more = count => {                           // a few more exposures
      if (!yard) return; const auto = ren.autoClear, p0 = cam.projectionMatrix.elements; ren.autoClear = true;
      for (; count > 0 && n < N; count--) {
        const a = n * 2.39996, u = (n * 21 % N + 0.5) / N, r = A * Math.sqrt(-Math.log(1 - u * 0.96)), ox = Math.cos(a) * r, oy = Math.sin(a) * r, jx = (n * 0.7549) % 1 - 0.5, jy = (n * 0.5698) % 1 - 0.5;
        cam.updateProjectionMatrix(); cam.position.set(ox, DIST * Math.sin(TILT) + oy, DIST * Math.cos(TILT)); cam.rotation.set(-TILT, 0, 0); cam.updateMatrixWorld();
        p0[8] = -p0[0] * ox / DIST - jx * 2 / W; p0[9] = -p0[5] * oy / DIST - jy * 2 / H; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
        yard.sun.position.copy(yard.sun.target.position).addScaledVector(s0, 42).add(P.set(Math.cos(a * 1.7) * r * 5, 0, Math.sin(a * 1.7) * r * 5));
        ren.setRenderTarget(one); ren.render(yard.scene, cam); ren.autoClear = false; ren.setRenderTarget(sum); ren.render(add, oc); ren.autoClear = true; n++;
      }
      ren.setRenderTarget(null); ren.autoClear = auto; show.material.uniforms.n.value = Math.max(1, n);
    };
    return api;
  }
  root.Garden = { backdrop, build };
})(window);
