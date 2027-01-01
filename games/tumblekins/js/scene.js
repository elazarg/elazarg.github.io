// Everything you can see: critters, toys, boards and the garden, built from simple shapes with three.js.
// Board units: one cell is 1 x 1. A toy's own origin is the middle of the cells it covers; the board's face is z = 0.
(function (root) {
  'use strict';
  const T = root.THREE, Toy = root.Toy;
  T.ColorManagement.legacyMode = false; T.ColorManagement.enabled = true;
  const PI = Math.PI, TAU = PI * 2, R = 0.33, ZB = 0.4;
  const KIND = { p: '#ff7fab', y: '#ffc921', b: '#5b97ff', g: '#55c257' };
  const NOTE = ['#ff5d5d', '#ff9f2e', '#ffd92e', '#4fc75c', '#3fa4ff', '#a56bff'];
  const BELLY = { p: '#ffd3e2', y: '#fff0b8', b: '#cfe2ff', g: '#cff3c2' }, FOOT = { p: '#ee5f92', y: '#ff9421', b: '#3f78de', g: '#3a9c42' };

  /* ---------- small helpers ---------- */
  const mats = new Map();
  function mat(color, o) {
    o = o || {}; const k = color + JSON.stringify(o);
    if (!mats.has(k)) mats.set(k, new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.5, metalness: 0, envMapIntensity: 0.42 }, o)));
    return mats.get(k);
  }
  function gloss(color, o) {                    // plastic or glaze under a clear coat
    const k = 'g' + color + JSON.stringify(o || {});
    if (!mats.has(k)) mats.set(k, new T.MeshPhysicalMaterial(Object.assign({ color, roughness: 0.42, metalness: 0, envMapIntensity: 0.5, clearcoat: 0.75, clearcoatRoughness: 0.16 }, o)));
    return mats.get(k);
  }
  const soft = c => mat(c, { roughness: 0.72 }), shiny = c => gloss(c), gold = () => mat('#ffc53d', { roughness: 0.25, metalness: 0.75, envMapIntensity: 1.1 });
  const mix = (a, b, t) => '#' + new T.Color(a).convertLinearToSRGB().lerp(new T.Color(b).convertLinearToSRGB(), t).convertSRGBToLinear().getHexString();
  const SPHERE = new T.SphereGeometry(1, 36, 26), SMALL = new T.SphereGeometry(1, 14, 10), DISC = new T.CylinderGeometry(1, 1, 1, 40);
  function add(g, geo, m, x, y, z, sx, sy, sz, rz, rx) {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z); o.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz);
    if (rz) o.rotation.z = rz; if (rx) o.rotation.x = rx;
    o.castShadow = true; o.receiveShadow = true; g.add(o); return o;
  }
  const blob = (g, m, ...a) => add(g, SPHERE, m, ...a), dot = (g, m, ...a) => { const o = add(g, SMALL, m, ...a); o.castShadow = false; return o; };
  function rounded(w, h, r) {                   // corner points only once each: doubled points spoil the bevel
    r = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3); const pts = [], n = 8;
    [[w / 2 - r, h / 2 - r, 0], [r - w / 2, h / 2 - r, 1], [r - w / 2, r - h / 2, 2], [w / 2 - r, r - h / 2, 3]].forEach(([x, y, q]) => { for (let i = 0; i <= n; i++) { const a = (q + i / n) * PI / 2; pts.push(new T.Vector2(x + Math.cos(a) * r, y + Math.sin(a) * r)); } });
    return new T.Shape(pts);
  }
  function slab(w, h, d, r, bevel) {            // a rounded plank, its front at z = d/2
    bevel = bevel === undefined ? 0.04 : bevel;
    const g = new T.ExtrudeGeometry(rounded(w - bevel * 2, h - bevel * 2, r), { depth: Math.max(0.001, d - bevel * 2), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 10 });
    g.translate(0, 0, -d / 2 + bevel); return g;
  }
  function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
  function texture(c) { const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; }
  const ease = { out: t => 1 - (1 - t) ** 3, inout: t => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, bounce: t => { const n = 7.5625, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + 0.75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + 0.9375 : n * (t -= 2.625 / d) * t + 0.984375; } };

  const geos = {};
  const geo = (k, f) => geos[k] || (geos[k] = f());
  // Give back what was made for one thing only. Shapes shared by many things stay.
  const spare = new Set([SPHERE, SMALL, DISC]);
  function free(o) { const kept = new Set(Object.values(geos)); if (o) o.traverse(m => { if (m.geometry && !spare.has(m.geometry) && !kept.has(m.geometry)) m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); const q = m.material; if (q && q.map && !q.userData.keep) { q.map.dispose(); q.dispose(); } }); }

  /* ---------- critters ---------- */
  // Fur is a stack of thin shells, each showing only the cut through the hairs that reach it. Bellies and cheeks are painted in the same step.
  const SHELLS = 13, FUR = (() => {
    const b = new T.SphereGeometry(1, 34, 24), g = new T.InstancedBufferGeometry(); g.index = b.index; g.attributes = Object.assign({}, b.attributes);
    g.setAttribute('shell', new T.InstancedBufferAttribute(new Float32Array(Array.from({ length: SHELLS }, (_, i) => (i + 1) / SHELLS)), 1)); g.instanceCount = SHELLS; g.boundingSphere = new T.Sphere(new T.Vector3(), 1.3); return g;
  })();
  SPHERE.setAttribute('shell', new T.Float32BufferAttribute(new Float32Array(SPHERE.attributes.position.count), 1));
  function painted(sh) {
    const d = this.userData; Object.assign(sh.uniforms, d.u);
    sh.vertexShader = 'attribute float shell;uniform float len,face;varying float vH;varying vec3 vO;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
      vec3 transformed = position; vO = position; vH = shell; float bare = face * smoothstep(1., .5, length((position.xy - vec2(0., .04)) / vec2(.66, .46))) * step(0., position.z);
      transformed *= 1. + shell * len * (1. - .86 * bare); transformed.y -= shell * shell * len * .42; vH *= 1. - .5 * bare;`);
    sh.fragmentShader = `uniform vec3 belly,cheek;uniform float paint,hair;varying float vH;varying vec3 vO;
      float rnd1(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);}\n` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 q = vO; float front = step(0., q.z);
      diffuseColor.rgb = mix(diffuseColor.rgb, belly, paint * front * smoothstep(1.12, .84, length((q.xy - vec2(0., -.44)) / vec2(.6, .56))));
      diffuseColor.rgb = mix(diffuseColor.rgb, cheek, .8 * paint * front * smoothstep(1.25, .3, length((vec2(abs(q.x), q.y) - vec2(.63, -.1)) / vec2(.19, .14))));
      if (hair > 0.) { if (vH > .001) {
        vec3 a = abs(q), id; vec2 g; if (a.z >= a.x && a.z >= a.y) { g = q.xy / a.z; id.z = sign(q.z); } else if (a.x >= a.y) { g = q.zy / a.x; id.z = 2. * sign(q.x); } else { g = q.xz / a.y; id.z = 3. * sign(q.y); }
        g = atan(g) * hair; id.xy = floor(g); float r1 = rnd1(id), r2 = rnd1(id + 7.); vec2 f = fract(g) - .5 - (vec2(r1, r2) - .5) * .5; float tall = .5 + .5 * rnd1(id + 3.), w = .62 * (1. - vH / tall), e = length(f), aa = fwidth(e) * .7;
        float al = smoothstep(w + aa, w - aa, e); if (vH > tall || al < .2) discard; diffuseColor.a = al; diffuseColor.rgb *= mix(.76, 1.14, vH) * (.93 + .14 * r1);
      } else diffuseColor.rgb *= .7; }`);
  }
  spare.add(FUR);
  function fur(n) { const a = FUR.attributes.shell; for (let i = 0; i < n; i++) a.setX(i, (i + 1) / n); a.needsUpdate = true; FUR.instanceCount = n; }
  const hides = new Map();
  function hide(color, o) {                     // o: belly, cheek, hair (how fine, 0 for none), len, face, rough
    o = Object.assign({ hair: 0, len: 0, face: 0, rough: 0.85 }, o); const k = color + JSON.stringify(o);
    if (!hides.has(k)) {
      const m = new (o.coat ? T.MeshPhysicalMaterial : T.MeshStandardMaterial)({ color, roughness: o.rough, envMapIntensity: 0.42 }); if (o.coat) { m.clearcoat = o.coat; m.clearcoatRoughness = 0.2; }
      m.userData.u = { belly: { value: new T.Color(o.belly || color) }, cheek: { value: new T.Color(o.cheek || color) }, paint: { value: o.belly ? 1 : 0 }, hair: { value: o.hair }, len: { value: o.len }, face: { value: o.face } };
      m.onBeforeCompile = painted; if (o.hair) m.alphaToCoverage = true; hides.set(k, m);
    }
    return hides.get(k);
  }
  function fuzzy(g, color, o, x, y, z, sx, sy, sz, rz) { const m = hide(color, o), b = blob(g, m, x, y, z, sx, sy, sz, rz); if (o.hair) { const f = new T.Mesh(FUR, m); f.position.copy(b.position); f.scale.copy(b.scale); f.rotation.copy(b.rotation); f.receiveShadow = true; g.add(f); } return b; }

  function critter(kind, pale) {                // pale: a painted wooden picture of the critter, used for wishes and signs
    const g = new T.Group(), tone = pale ? c => mix(c, '#fff4de', pale === true ? 0.4 : pale) : c => c, k = c => pale ? soft(tone(c)) : mat(c, { roughness: 0.62 });
    const eyes = g.userData.eyes = [], eye = o => { if (!pale) eyes.push(o); };
    const furry = kind !== 'g' && !pale, coat = { p: [21, 0.17], y: [17, 0.23], b: [20, 0.19], g: [0, 0] }[kind], body = { belly: tone(BELLY[kind]), cheek: tone(mix(KIND[kind], '#ff5a7a', kind === 'y' ? 0.5 : 0.62)), rough: pale ? 0.72 : kind === 'g' ? 0.34 : 0.9 }, limb = { rough: body.rough };
    if (furry) { Object.assign(body, { hair: coat[0], len: coat[1], face: 1 }); Object.assign(limb, { hair: coat[0] * 0.62, len: coat[1] * 1.15 }); } else if (!pale) body.coat = limb.coat = 0.55;
    const c = tone(KIND[kind]), light = k(BELLY[kind]), foot = pale ? k(FOOT[kind]) : mat(FOOT[kind], { roughness: kind === 'g' ? 0.35 : 0.7 }), dark = pale ? soft(mix('#3a2b3f', '#fff4de', 0.25)) : gloss('#20161f', { roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.8 }), white = mat('#ffffff', { roughness: 0.25, emissive: '#ffffff', emissiveIntensity: pale ? 0 : 0.35 });
    const r0 = furry ? R * (1 - coat[1] * 0.42) : R; fuzzy(g, c, body, 0, 0, 0, r0, r0 * 0.97, r0);
    for (const s of [-1, 1]) {
      blob(g, foot, s * 0.13, -0.3, 0.1, 0.095, 0.06, 0.135);
      if (kind !== 'g') {
        eye(dot(g, dark, s * 0.118, 0.062, 0.29, 0.056, 0.072, 0.038));
        if (!pale) { eye(dot(g, white, s * 0.118 - 0.016, 0.092, 0.322, 0.0185)); eye(dot(g, white, s * 0.118 + 0.018, 0.036, 0.322, 0.009)); }
      }
      if (kind === 'p') {
        fuzzy(g, c, limb, s * 0.125, 0.42, -0.02, 0.074, 0.2, 0.05, -s * 0.16);
        blob(g, light, s * 0.127, 0.425, 0.03, 0.042, 0.15, 0.026, -s * 0.16);
      }
      if (kind === 'y') fuzzy(g, tone('#ffb300'), limb, s * 0.315, -0.05, 0.03, 0.05, 0.13, 0.11, s * 0.35);
      if (kind === 'b') { fuzzy(g, c, Object.assign({}, limb, furry ? { len: 0.34, hair: 9 } : {}), s * 0.285, 0.235, -0.04, 0.142, 0.142, 0.07); blob(g, light, s * 0.29, 0.235, 0.028, 0.096, 0.096, 0.04); }
      if ((kind === 'p' || kind === 'b') && !pale) fuzzy(g, c, limb, s * 0.262, -0.12, 0.16, 0.062, 0.085, 0.07, s * 0.5);
      if (kind === 'g') {
        fuzzy(g, c, limb, s * 0.165, 0.275, 0.08, 0.125, 0.125, 0.125);
        dot(g, white, s * 0.165, 0.29, 0.165, 0.084, 0.087, 0.052);
        eye(dot(g, dark, s * 0.16, 0.285, 0.198, 0.05, 0.058, 0.032)); if (!pale) { eye(dot(g, white, s * 0.16 - 0.014, 0.308, 0.226, 0.015)); fuzzy(g, c, limb, s * 0.285, -0.14, 0.14, 0.055, 0.09, 0.06, s * 0.6); }
      }
    }
    if (kind === 'p') { dot(g, k('#ee4f86'), 0, 0.01, 0.327, 0.034, 0.025, 0.022); add(g, geo('tooth', () => slab(0.05, 0.055, 0.02, 0.012, 0.005)), white, 0, -0.085, 0.322, 1).castShadow = false; }
    if (kind === 'y') {
      for (const [x, y, r] of [[0, 0.37, 0], [-0.05, 0.35, 0.5], [0.05, 0.35, -0.5]]) fuzzy(g, tone('#ffb300'), Object.assign({}, limb, furry ? { len: 0.5, hair: 6 } : {}), x, y, 0, 0.024, 0.085, 0.024, r);
      const beak = pale ? k('#ff8a1f') : gloss('#ff8a1f'); blob(g, beak, 0, 0.005, 0.335, 0.085, 0.036, 0.08); blob(g, pale ? k('#ee7410') : gloss('#e86a0a'), 0, -0.03, 0.322, 0.062, 0.027, 0.057);
    }
    if (kind === 'b') blob(g, dark, 0, 0.015, 0.325, 0.056, 0.08, 0.042);
    if (kind === 'p' || kind === 'b') smile(g, dark, 0, kind === 'p' ? -0.03 : -0.075, 0.322, 0.045);
    if (kind === 'g') smile(g, dark, 0, 0.02, 0.326, 0.12);
    return g;
  }
  const ARC = new T.TorusGeometry(1, 0.16, 8, 20, PI * 0.8);
  function smile(g, m, x, y, z, r) { const o = add(g, ARC, m, x, y, z, r, r * 0.8, r); o.rotation.z = PI + PI * 0.1; o.castShadow = false; }
  function hat(a) {
    const g = new T.Group();
    if (a === 'c') {
      const s = new T.Shape(); for (let i = 0; i <= 5; i++) { const x = -0.5 + i / 5; i ? s.lineTo(x, 0.3) : s.moveTo(x, 0.3); if (i < 5) s.lineTo(x + 0.1, 0.13); }
      const geo = new T.CylinderGeometry(0.17, 0.14, 0.13, 30, 1, true), m = mat('#ffc53d', { roughness: 0.25, metalness: 0.7, envMapIntensity: 1.1, side: T.DoubleSide });
      add(g, geo, m, 0, 0, 0, 1); add(g, new T.TorusGeometry(0.142, 0.022, 8, 30), gold(), 0, -0.065, 0, 1, 1, 1, 0, PI / 2);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + PI / 2; add(g, new T.ConeGeometry(0.06, 0.13, 10), gold(), Math.cos(a) * 0.168, 0.11, Math.sin(a) * 0.168, 1); dot(g, shiny(i % 2 ? '#ff4f7b' : '#45c4ff'), Math.cos(a) * 0.168, 0.185, Math.sin(a) * 0.168, 0.027); }
    } else {
      add(g, new T.ConeGeometry(0.15, 0.36, 28), shiny('#8b5cf6'), 0, 0.1, 0, 1);
      for (const [y, r] of [[-0.03, 0.128], [0.07, 0.088], [0.16, 0.05]]) add(g, new T.TorusGeometry(r, 0.017, 8, 26), shiny('#ffe45c'), 0, y, 0, 1, 1, 1, 0, PI / 2);
      blob(g, soft('#ff6fa5'), 0, 0.295, 0, 0.055);
    }
    return g;
  }
  const SKIN = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 n,v,p;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);p=position;gl_Position=projectionMatrix*m;}',
    fragmentShader: 'varying vec3 n,v,p;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.2);vec3 c=.62+.38*cos(6.28*(f*.9+p.y*.35+vec3(0.,.33,.67)));float s=smoothstep(.975,.992,dot(normalize(n),normalize(vec3(-.45,.6,.66))));gl_FragColor=vec4(mix(mix(vec3(.86,.97,1.),c,.55),vec3(1.),s),.13+.72*f+.85*s);}',
  });
  const spots = n => n === 1 ? [[0, 0, 1]] : n === 2 ? [[-0.27, 0, 0.72], [0.27, 0, 0.72]] : n === 3 ? [[-0.25, -0.1, 0.64], [0.25, -0.1, 0.64], [0, 0.28, 0.64]] : n === 4 ? [[-0.24, -0.13, 0.58], [0.24, -0.13, 0.58], [-0.24, 0.27, 0.58], [0.24, 0.27, 0.58]]
    : Array.from({ length: n }, (_, i) => [-0.29 + 0.29 * (i % 3), -0.14 + 0.32 * Math.floor(i / 3), 0.46]);
  function creature(look, pale) {               // a critter with its hat, or a bubble with everybody in it
    const g = new T.Group();
    if (Toy.isBubble(look)) {
      const ls = Toy.inside(look);
      spots(ls.length).forEach(([x, y, s], i) => { const c = creature(ls[i], pale); c.position.set(x * 0.86, y * 0.86, 0); c.scale.setScalar(s * 0.72); g.add(c); });
      const b = new T.Mesh(SPHERE, SKIN); b.scale.setScalar(0.44); b.renderOrder = 3; g.add(b);
      return g;
    }
    g.add(critter(look[0], pale));
    if (look[1]) { const h = hat(look[1]); h.position.set(0, look[0] === 'g' ? 0.36 : 0.37, 0.01); h.scale.setScalar(look[0] === 'b' || look[0] === 'y' ? 1.1 : 0.95); g.add(h); }
    return g;
  }
  function balloon(c) {
    const g = new T.Group();
    blob(g, mat(c || '#ff5964', { roughness: 0.18 }), 0, 1.02, -0.02, 0.27, 0.32, 0.27); dot(g, shiny(c || '#ff5964'), 0, 0.69, -0.02, 0.05, 0.035, 0.05);
    dot(g, mat('#ffffff', { roughness: 0.2 }), -0.1, 1.15, 0.2, 0.045, 0.06, 0.02, 0.5);
    add(g, new T.CylinderGeometry(0.008, 0.008, 0.4, 6), soft('#ffffff'), 0, 0.5, -0.02, 1); return g;
  }

  function umbrella(c) {                        // for falling slowly
    const g = new T.Group(), pts = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * PI * 0.46; pts.push(new T.Vector2(Math.max(0.001, Math.sin(a) * 0.5), Math.cos(a) * 0.38)); }
    const gore = k => geo('gore' + k, () => { const q = new T.LatheGeometry(pts, 48), a = q.attributes.position, idx = []; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), r = Math.hypot(x, z), f = Math.abs(Math.sin(Math.atan2(z, x) * 4)); a.setY(i, a.getY(i) + f * r * r * 0.16); } q.computeVertexNormals(); const per = q.index.count / 48; for (let j = 0; j < 48; j++) if (Math.floor(j / 6) % 2 === k) for (let i = 0; i < per; i++) idx.push(q.index.array[j * per + i]); q.setIndex(idx); return q; });
    add(g, gore(0), gloss(c || '#ff5f93', { side: T.DoubleSide, clearcoat: 0.4 }), 0, 0.6, 0, 1).rotation.y = 0.3; add(g, gore(1), gloss('#fff6ea', { side: T.DoubleSide, clearcoat: 0.4 }), 0, 0.6, 0, 1).rotation.y = 0.3; dot(g, gold(), 0, 0.99, 0, 0.03, 0.05, 0.03);
    add(g, geo('pole', () => new T.CylinderGeometry(0.014, 0.014, 0.72, 8)), gold(), 0, 0.62, 0, 1); return g;
  }

  /* ---------- tracks: an open half-pipe swept along a curve, its mouth towards you ---------- */
  const PROFILE = (() => { const p = [[-0.37, 0], [-0.37, 0.24], [-0.35, 0.285], [-0.315, 0.285], [-0.295, 0.24]]; for (let i = 1; i < 10; i++) { const a = PI + i / 10 * PI; p.push([Math.cos(a) * 0.295, 0.24 + Math.sin(a) * 0.185]); } return p.concat([[0.295, 0.24], [0.315, 0.285], [0.35, 0.285], [0.37, 0.24], [0.37, 0]]); })();
  function sweep(at, o) {
    o = Object.assign({ n: 30, wide: 1, tall: () => 1 }, o);
    const pos = [], idx = [], m = PROFILE.length;
    for (let i = 0; i <= o.n; i++) {
      const t = i / o.n, a = at(Math.max(0, t - 0.01)), b = at(Math.min(1, t + 0.01)), p = at(t), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, h = o.tall(t);
      for (const [u, z] of PROFILE) pos.push(p[0] + nx * u * o.wide, p[1] + ny * u * o.wide, (p[2] || 0) + (z > 0.06 ? 0.06 + (z - 0.06) * h : z));
    }
    for (let i = 0; i < o.n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + 1, c = a + m, d = c + 1; idx.push(a, b, c, b, d, c); }
    const face = T.ShapeUtils.triangulateShape(PROFILE.map(p => new T.Vector2(p[0], p[1])), []), end = o.n * m;
    for (const [a, b, c] of face) { idx.push(a, c, b); idx.push(end + a, end + b, end + c); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function road(at, wide, n) {                  // a flat painted strip
    const pos = [], idx = []; n = n || 18;
    for (let i = 0; i <= n; i++) { const t = i / n, a = at(Math.max(0, t - 0.01)), b = at(Math.min(1, t + 0.01)), p = at(t), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * wide, ny = (b[0] - a[0]) / l * wide; const on = v => Math.max(-0.472, Math.min(0.472, v)); pos.push(p[0] + nx, on(p[1] + ny), 0, p[0] - nx, on(p[1] - ny), 0); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k, k - 2, k, k - 1, k - 1, k, k + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => i % 3 === 2 ? 1 : 0), 3)); g.setIndex(idx); return g;
  }
  const bez = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
  const S = (x0, y0, x1, y1, t) => [bez(x0, x0, x1, x1, t), bez(y0, y0 + (y1 - y0) * 0.56, y0 + (y1 - y0) * 0.44, y1, t)];
  const track = (g, k, at, m, o) => { const q = new T.Mesh(geo(k, () => sweep(at, o)), m); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
  const plastic = c => gloss(c, { side: T.DoubleSide, roughness: 0.4 });
  const screw = (g, x, y, z) => { const o = add(g, DISC, gold(), x, y, z, 0.05, 0.03, 0.05, 0, PI / 2); const q = add(g, geo('slot', () => slab(0.07, 0.014, 0.012, 0.005, 0.002)), mat('#8a5a12'), x, y, z + 0.018, 1); q.rotation.z = 0.7; q.castShadow = false; return o; };
  function head(g, kind, x, y, z, s) { const c = critter(kind); c.position.set(x, y, z); c.scale.set(s, s, s * 0.7); g.add(c); return c; }
  function digit(n, c) { return texture(canvas(96, 96, (x) => { x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(48, 48, 46, 0, 7); x.fill(); x.fillStyle = c; x.font = '800 66px Grandstander, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 48, 53); })); }
  function swirlTexture(a, b, turn) {
    return texture(canvas(256, 256, (x) => {
      const r = x.createRadialGradient(128, 128, 8, 128, 128, 128); r.addColorStop(0, turn > 0 ? '#20113f' : '#ffffff'); r.addColorStop(0.55, a); r.addColorStop(1, b); x.fillStyle = r; x.fillRect(0, 0, 256, 256);
      x.strokeStyle = turn > 0 ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.95)'; x.lineCap = 'round';
      for (let k = 0; k < 3; k++) { x.beginPath(); for (let i = 0; i < 60; i++) { const q = i / 59, an = k / 3 * TAU + turn * q * 5, rr = 18 + q * 104; x.lineWidth = 3 + q * 11; const X = 128 + Math.cos(an) * rr, Y = 128 + Math.sin(an) * rr; i ? x.lineTo(X, Y) : x.moveTo(X, Y); if (i % 4 === 3) { x.stroke(); x.beginPath(); x.moveTo(X, Y); } } x.stroke(); }
    }));
  }

  const shades = {};
  function shade(w) {                           // the darkening under something that sits on a surface
    if (!shades[w]) { const t = texture(canvas(128 * w, 128, (x, W, H) => { x.filter = 'blur(13px)'; x.fillStyle = 'rgba(70,30,10,.55)'; rr(x, 24, 24, W - 48, H - 48, 34); x.fill(); })); shades[w] = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }); shades[w].userData.keep = true; }
    return shades[w];
  }

  /* ---------- the toys ---------- */
  function toy(p) {
    const g = new T.Group(), u = g.userData = { p, parts: {} };
    const side = s => s ? 0.5 : -0.5;
    const lay = (to, k, at, c, z) => { const m = new T.Mesh(geo(k, () => road(at, 0.27)), mat(c, { roughness: 0.6 })); m.position.z = z; m.receiveShadow = true; to.add(m); };
    switch (p.type) {
      case 'ramp': {
        const k = new T.Group(); track(k, 'ramp', t => S(-0.5, 0.5, 0.5, -0.5, t), plastic('#ff6b4a')); screw(k, -0.5, 0.36, 0.075); screw(k, 0.5, -0.36, 0.075);
        for (const t of [0.34, 0.5, 0.66]) { const a = S(-0.5, 0.5, 0.5, -0.5, t), c = add(k, geo('chev', chevron), mat('#ffd9a8', { roughness: 0.5 }), a[0], a[1], 0.075, 1); c.rotation.z = -PI / 2 + Math.atan2(-1.1, 1.05) + PI / 2; c.castShadow = false; u.parts['c' + t] = c; }
        k.scale.x = p.d ? 1 : -1; u.parts.turn = k; g.add(k); break;
      }
      case 'cross':
        track(g, 'under', t => S(-0.5, 0.5, 0.5, -0.5, t), plastic('#22b8a7'));
        track(g, 'over', t => { const a = S(0.5, 0.5, -0.5, -0.5, t); return [a[0], a[1], 0.5 * Math.sin(PI * t) ** 1.5]; }, plastic('#ffb02e'), { n: 36 });
        for (const s of [-1, 1]) add(g, slab(0.1, 0.1, 0.42, 0.04, 0.02), mat('#f08c12'), s * 0.3, s * 0.3 * 0.55, 0.2, 1);
        break;
      case 'twin': {                            // one in, two out: unlike the gate, BOTH ways down are painted
        add(g, geo('panel', () => slab(1.93, 0.95, 0.13, 0.24, 0.035)), mat('#ffeef0', { roughness: 0.45 }), 0, 0, 0.065, 1);
        for (const s of [0, 1]) { lay(g, 'in' + s, t => S(side(s), 0.475, 0, 0, t), '#fbdde0', 0.134); lay(g, 'out' + s, t => S(0, 0, side(s), -0.475, t), '#ef4056', 0.137 + s * 0.001); }
        for (const s of [-1, 1]) {
          for (let i = 0; i < 5; i++) { const t = i / 4, r = 0.03 + 0.008 * i; dot(g, mat('#ef4056', { roughness: 0.4 }), s * (0.3 + 0.46 * t), 0.27 + 0.12 * Math.sin(t * PI * 0.8) - 0.2 * t * t, 0.15, r, r, 0.02); }
          const a = add(g, geo('down', down), mat('#ef4056', { roughness: 0.4 }), s * 0.79, 0.045, 0.14, 0.72); a.rotation.z = s * 0.12; a.castShadow = false;
          const b = new T.Group(); b.position.set(s * 0.6, -0.235, 0.2); anybody(b, 0, 0, 0, 0.66); g.add(b); u.parts['b' + s] = b;
        }
        const cap = new T.Group(); blob(cap, gloss('#f0394b'), 0, 0, 0, 0.36, 0.26, 0.3);
        for (const [x, y, r] of [[0, 0.05, 0.085], [-0.2, 0.01, 0.058], [0.21, 0.04, 0.054], [-0.09, 0.17, 0.042], [0.12, 0.175, 0.038]]) { const z = 0.3 * Math.sqrt(Math.max(0, 1 - (x / 0.36) ** 2 - (y / 0.26) ** 2)); blob(cap, soft('#fff7ea'), x, y, z - 0.01, r, r * 0.9, 0.026); }
        cap.position.set(0, 0.03, 0.36); g.add(cap); u.parts.cap = cap;
        blob(g, soft('#ffe9c9'), 0, -0.2, 0.3, 0.15, 0.19, 0.16); for (const s of [-1, 1]) dot(g, mat('#2b2030', { roughness: 0.2 }), s * 0.055, -0.2, 0.45, 0.018, 0.026, 0.013);
        smile(g, mat('#2b2030'), 0, -0.225, 0.455, 0.026);
        break;
      }
      case 'hoop': case 'hat': case 'wand': {
        const col = p.type === 'hoop' ? KIND[p.a] : p.type === 'hat' ? '#b07cff' : '#8fe3ff';
        const ring = new T.Group(); ring.position.set(0, -0.16, ZB); ring.rotation.x = PI / 2 - 0.42;
        add(ring, geo('ring', () => new T.TorusGeometry(0.4, 0.055, 14, 48)), gloss(p.type === 'wand' ? '#f4fbff' : col), 0, 0, 0, 1);
        const film = new T.Mesh(geo('film', () => new T.CircleGeometry(0.38, 40)), p.type === 'wand' ? SKIN : new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.38, side: T.DoubleSide, depthWrite: false })); film.renderOrder = 2; ring.add(film);
        g.add(ring); u.parts.ring = ring; u.parts.film = film;
        for (const s of [-1, 1]) add(g, slab(0.07, 0.07, 0.34, 0.03, 0.015), mat(mix(col, '#ffffff', 0.25)), s * 0.38, -0.1, 0.17, 1);
        if (p.type === 'hoop') u.parts.badge = head(g, p.a, 0, 0.16, 0.06, 0.74);
        if (p.type === 'hat') { add(g, DISC, soft('#efe2ff'), 0, 0.2, 0.03, 0.27, 0.05, 0.27, 0, PI / 2); const h = hat(p.a); h.position.set(0, p.a === 'c' ? 0.16 : 0.13, 0.16); h.scale.setScalar(1.15); g.add(h); u.parts.badge = h; }
        if (p.type === 'wand') { const st = add(g, geo('star', star), shiny('#ffd84d'), 0.02, 0.24, 0.08, 0.2); u.parts.badge = st; const b = new T.Mesh(SPHERE, SKIN); b.scale.setScalar(0.11); b.position.set(-0.27, 0.27, 0.2); g.add(b); const b2 = b.clone(); b2.scale.setScalar(0.075); b2.position.set(0.3, 0.33, 0.2); g.add(b2); }
        break;
      }
      case 'wheel': {
        const w = new T.Group(); w.position.z = 0.05;
        'pyb'.split('').forEach((k, i) => {
          const a0 = PI / 2 - i * TAU / 3 + TAU / 6, sh = new T.Shape(); sh.moveTo(0, 0); sh.absarc(0, 0, 0.43, a0 - TAU / 3, a0, false); sh.lineTo(0, 0);
          const m = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false, curveSegments: 24 }), mat(mix(KIND[k], '#ffffff', 0.35))); m.receiveShadow = true; w.add(m);
          const a = PI / 2 - i * TAU / 3, c = head(w, k, Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0.08, 0.42); c.userData.keep = true;
          const b = a - TAU / 6, ch = add(w, geo('chev', chevron), soft('#ffffff'), Math.cos(b) * 0.34, Math.sin(b) * 0.34, 0.06, 0.85); ch.rotation.z = b - PI; ch.castShadow = false;
        });
        add(w, new T.TorusGeometry(0.44, 0.045, 12, 48), gloss('#ffffff'), 0, 0, 0.03, 1); g.add(w); u.parts.wheel = w; break;
      }
      case 'door': case 'flip': {
        const cream = p.type === 'door' ? '#fff3d8' : '#ffdf9e', lane = p.type === 'door' ? '#ead2a4' : '#ffc062';
        add(g, geo('panel', () => slab(1.93, 0.95, 0.13, 0.24, 0.035)), mat(cream, { roughness: 0.45 }), 0, 0, 0.065, 1);
        for (const s of [0, 1]) lay(g, 'in' + s, t => S(side(s), 0.475, 0, 0, t), lane, 0.134);
        const k = new T.Group(); u.parts.turn = k; g.add(k);
        if (p.type === 'door') {
          const hatty = p.a[0] === '^', col = hatty ? '#b07cff' : KIND[p.a];
          lay(k, 'out0', t => S(0, 0, -0.5, -0.475, t), '#c3ae8d', 0.136); lay(k, 'out1', t => S(0, 0, 0.5, -0.475, t), col, 0.138);
          add(g, DISC, mat(mix(col, '#3a1040', 0.12)), 0, 0, 0.14, 0.3, 0.05, 0.3, 0, PI / 2);
          add(k, geo('arrow', arrow), mat('#ffffff', { roughness: 0.35 }), 0.02, -0.02, 0.165, 1).castShadow = false;
          const b = new T.Group(); b.position.set(0.68, 0.02, 0.1); add(b, DISC, mat(mix(col, '#ffffff', 0.72)), 0, 0, 0.05, 0.25, 0.07, 0.27, 0, PI / 2);
          if (hatty) { const h = hat(p.a[1]); h.position.set(0, -0.03, 0.2); h.scale.setScalar(1.05); b.add(h); } else head(b, p.a, 0, -0.03, 0.14, 0.64);
          k.add(b); u.parts.badge = b;
        } else {
          lay(k, 'out0', t => S(0, 0, -0.5, -0.475, t), lane, 0.136); lay(k, 'out1', t => S(0, 0, 0.5, -0.475, t), lane, 0.138);
          const pl = new T.Group(); pl.position.set(0, 0.02, 0.22); add(pl, geo('plank', () => slab(1.05, 0.15, 0.13, 0.07, 0.03)), mat('#ff8a1f', { roughness: 0.35 }), 0, 0, 0, 1);
          for (const x of [-0.4, -0.2, 0.2, 0.4]) add(pl, slab(0.06, 0.155, 0.135, 0.01, 0.005), mat('#fff3d6'), x, 0, 0.002, 1);
          add(pl, DISC, mat('#d9500b'), 0, 0, 0.07, 0.085, 0.08, 0.085, 0, PI / 2); g.add(pl); u.parts.plank = pl;
        }
        break;
      }
      case 'cactus': {
        const m = mat('#35a85a', { roughness: 0.6 }), c = new T.Group(); blob(c, m, 0, 0.02, 0.16, 0.16, 0.37, 0.14);
        for (const s of [-1, 1]) { blob(c, m, s * 0.22, -0.02 + s * 0.06, 0.16, 0.12, 0.055, 0.06); blob(c, m, s * 0.3, 0.09 + s * 0.06, 0.16, 0.06, 0.15, 0.06); }
        for (let i = 0; i < 26; i++) { const a = i * 2.4, y = -0.28 + i * 0.024, r = 0.155 * Math.sqrt(Math.max(0, 1 - (y / 0.37) ** 2)), x = Math.sin(a) * r, z = Math.abs(Math.cos(a)) * r * 0.9; const q = add(c, geo('spike', () => new T.ConeGeometry(0.012, 0.09, 5)), soft('#fffbe6'), x * 1.1, y + 0.02, 0.17 + z, 1); q.lookAt(x * 6, y * 1.5, 0.17 + z * 6); q.rotateX(PI / 2); q.castShadow = false; }
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; blob(c, soft('#ff6fb1'), Math.cos(a) * 0.07, 0.4 + Math.sin(a) * 0.055, 0.19, 0.05, 0.05, 0.03); } dot(c, soft('#ffe45c'), 0, 0.4, 0.22, 0.04);
        add(g, new T.CylinderGeometry(0.2, 0.15, 0.18, 24), mat('#d9743a'), 0, -0.38, 0.17, 1); g.add(c); u.parts.cactus = c; break;
      }
      case 'bell': {
        const n = +p.a, col = NOTE[n - 1], b = new T.Group(), s = 1.5 - n * 0.07;
        const pts = [[0.001, 0.2], [0.07, 0.19], [0.12, 0.13], [0.14, 0.02], [0.17, -0.09], [0.25, -0.17], [0.255, -0.2], [0.22, -0.2], [0.13, -0.08]].map(a => new T.Vector2(a[0], a[1]));
        add(b, geo('bell', () => new T.LatheGeometry(pts, 36)), gloss(col, { roughness: 0.3, metalness: 0.35, side: T.DoubleSide, envMapIntensity: 0.9 }), 0, -0.22, 0, 1); dot(b, gold(), 0, -0.44, 0, 0.055); add(b, new T.TorusGeometry(0.045, 0.016, 8, 20), gold(), 0, 0, 0, 1);
        const q = new T.Mesh(new T.CircleGeometry(0.118, 28), new T.MeshBasicMaterial({ map: digit(p.a, mix(col, '#3a1d33', 0.45)), transparent: true })); q.position.set(0, -0.265, 0.205); b.add(q);
        b.position.set(0, 0.33, 0.2); b.scale.setScalar(s); g.add(b); u.parts.bell = b; add(g, slab(0.34, 0.08, 0.3, 0.03, 0.02), mat('#c98a4b'), 0, 0.4, 0.15, 1); break;
      }
      case 'hole': case 'exit': {
        const inn = p.type === 'hole', [a, b] = p.a ? ['#ff9d3c', '#f0541e'] : ['#8d6bff', '#4b2fd0'];
        const d = new T.Mesh(geo('disc', () => new T.CircleGeometry(0.4, 48)), new T.MeshBasicMaterial({ map: swirlTexture(inn ? a : mix(a, '#ffffff', 0.45), inn ? b : a, inn ? 1 : -1) })); d.position.z = 0.04; g.add(d); u.parts.swirl = d; u.parts.way = inn ? -1 : 1;
        add(g, new T.TorusGeometry(0.42, 0.055, 12, 48), gloss(inn ? b : mix(a, '#ffffff', 0.35)), 0, 0, 0.05, 1);
        if (!inn) for (let i = 0; i < 3; i++) { const q = i / 3 * TAU - PI / 2, c = add(g, geo('chev', chevron), soft('#ffffff'), Math.cos(q) * 0.42, Math.sin(q) * 0.42, 0.11, 0.7); c.rotation.z = q; c.castShadow = false; }
        break;
      }
    }
    const wd = Toy.TYPES[p.type].w, sh = new T.Mesh(geo('pl' + wd, () => new T.PlaneGeometry(wd * 1.06 + 0.1, 1.2)), shade(wd)); sh.position.z = 0.004; sh.renderOrder = -1; sh.name = 'shade'; g.add(sh);
    if (p.type === 'flip') u.parts.plank.rotation.z = p.d ? -0.42 : 0.42;
    if (p.type === 'door') setSide(g, p.d);
    return g;
  }
  function setSide(g, d) { const k = g.userData.parts.turn; if (k) k.scale.x = d ? 1 : -1; if (g.userData.parts.plank) g.userData.parts.plank.rotation.z = d ? -0.42 : 0.42; }
  function down() { const s = new T.Shape(); s.moveTo(-0.05, 0.13); s.lineTo(0.05, 0.13); s.lineTo(0.05, 0); s.lineTo(0.12, 0); s.lineTo(0, -0.13); s.lineTo(-0.12, 0); s.lineTo(-0.05, 0); return new T.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }); }
  function anybody(g, x, y, z, k) {             // a plain wooden somebody: whoever comes, two of them leave
    const b = new T.Group(); blob(b, gloss('#fff9ee', { clearcoat: 0.5 }), 0, 0, 0, 0.33); for (const s of [-1, 1]) { dot(b, mat('#3a2b3f', { roughness: 0.2 }), s * 0.11, 0.05, 0.29, 0.045, 0.06, 0.03); dot(b, mat('#ffb3bd'), s * 0.2, -0.05, 0.25, 0.045, 0.03, 0.02); blob(b, soft('#f0d9bb'), s * 0.12, -0.3, 0.09, 0.09, 0.06, 0.12); }
    smile(b, mat('#3a2b3f'), 0, -0.02, 0.315, 0.06); b.position.set(x, y, z); b.scale.set(k, k, k * 0.7); g.add(b); return b;
  }
  function rock() {                              // in the way, and not pleased about it
    const g = new T.Group(), q = geo('rock', () => { const b = new T.IcosahedronGeometry(1, 12), a = b.attributes.position, v = new T.Vector3(), pits = [[0.75, 0.5, 0.45, 0.3], [-0.72, 0.55, 0.42, 0.24], [0.62, -0.66, 0.4, 0.26], [-0.66, -0.55, 0.5, 0.2], [0.05, 0.95, 0.3, 0.22]].map(p => [new T.Vector3(p[0], p[1], p[2]).normalize(), p[3]]); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).normalize(); let r = 1 + 0.07 * Math.sin(v.x * 4 + 1) * Math.sin(v.y * 5 + 2) + 0.045 * Math.sin(v.y * 9 + v.z * 7) * Math.sin(v.x * 8); for (const [p, w] of pits) { const d = v.distanceTo(p) / w; r += d < 1 ? -0.12 * (1 - d * d) : 0.045 * Math.exp(-((d - 1.08) ** 2) * 30); } a.setXYZ(i, v.x * r, v.y * r, v.z * r); } b.deleteAttribute('uv'); b.computeVertexNormals(); return b; });
    add(g, q, mat('#8f86b5', { roughness: 0.95, envMapIntensity: 0.3 }), 0, 0, 0.26, 0.41, 0.38, 0.3); const dark = mat('#2c2344', { roughness: 0.4 });
    for (const s of [-1, 1]) { dot(g, soft('#fff8ee'), s * 0.125, 0.02, 0.525, 0.072, 0.07, 0.04); dot(g, dark, s * 0.11, 0.01, 0.56, 0.034, 0.038, 0.02); const b = add(g, geo('brow', () => slab(0.19, 0.055, 0.05, 0.02, 0.012)), dark, s * 0.13, 0.095, 0.565, 1); b.rotation.z = s * 0.42; b.castShadow = false; }
    const m = add(g, ARC, dark, 0, -0.17, 0.545, 0.075, 0.05, 0.06); m.rotation.z = PI * 0.1; m.castShadow = false;
    const sh = new T.Mesh(geo('pl1', () => new T.PlaneGeometry(1.16, 1.2)), shade(1)); sh.position.z = 0.004; sh.renderOrder = -1; sh.name = 'shade'; g.add(sh); return g;
  }
  function chevron() { const s = new T.Shape(); s.moveTo(-0.045, 0.1); s.lineTo(0.05, 0); s.lineTo(-0.045, -0.1); s.lineTo(-0.085, -0.06); s.lineTo(-0.03, 0); s.lineTo(-0.085, 0.06); const g = new T.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }); return g; }
  function arrow() { const s = new T.Shape(); s.moveTo(-0.14, 0.13); s.lineTo(0.02, 0.02); s.lineTo(-0.04, -0.05); s.lineTo(0.2, -0.13); s.lineTo(0.17, 0.12); s.lineTo(0.1, 0.07); s.lineTo(-0.08, 0.19); s.lineTo(-0.14, 0.13); return new T.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }); }
  function star() { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, r = i % 2 ? 0.5 : 1; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new T.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 3 }); }

  // Where a critter is, a fraction u of the way through a step. Returns x, y, z, size in the toy's own units.
  function along(st, u) {
    const p = st.p, up = st.up, top = up ? -0.5 : 0.5, v = y => up ? -y : y;
    if (!p) return [0, top * (1 - 2 * u), ZB, 1];
    const wide = Toy.TYPES[p.type].w === 2, x0 = wide ? (st.side ? 0.5 : -0.5) : 0, out = wide ? (st.to - p.c ? 0.5 : -0.5) : 0;
    switch (p.type) {
      case 'ramp': { const a = S(x0, 0.5, out, -0.5, u); return [a[0], v(a[1]), ZB, 1]; }
      case 'cross': { const a = S(x0, 0.5, out, -0.5, u), over = up ? x0 < 0 : x0 > 0; return [a[0], v(a[1]), ZB + (over ? 0.5 * Math.sin(PI * u) ** 1.5 : 0), 1]; }
      case 'door': case 'flip': { const a = u < 0.5 ? S(x0, 0.5, 0, 0, u * 2) : S(0, 0, out, -0.5, u * 2 - 1); return [a[0], v(a[1]), ZB, 1]; }
      case 'twin': {
        if (u < 0.3) { const k = u / 0.3; return [x0 + (x0 * 0.3 - x0) * k, v(0.5 + 0.04 * Math.sin(k * PI)), ZB + 0.05, 1]; }
        const k = (u - 0.3) / 0.7, a = x0 * 0.3; return [a + (out * 1.3 - a) * Math.min(1, k * 1.6) + (out - out * 1.3) * Math.max(0, (k - 0.6) / 0.4), v(0.5 + 0.9 * k - 1.9 * k * k), ZB + 0.05, 1];
      }
      case 'hole': if (st.jump !== undefined) return u < 0.42 ? [0, v(0.5 - 0.5 * Math.min(1, u / 0.25)), ZB - 0.3 * Math.max(0, (u - 0.2) / 0.22), 1 - Math.max(0, (u - 0.2) / 0.22)] : [0, v(-0.5 * Math.max(0, (u - 0.72) / 0.28)), ZB - 0.3 * (1 - Math.min(1, (u - 0.42) / 0.2)), Math.min(1, (u - 0.42) / 0.2)];
      // falls through
      case 'cactus': case 'bell': case 'wheel': return [0, v(0.5 - u), ZB + 0.16 * Math.sin(PI * u), 1];
      default: return [0, v(0.5 - u), ZB, 1];
    }
  }

  /* ---------- homes and flowers ---------- */
  function pot(want, big) {                     // want: '' nothing, '~' pond, '?' basket, or looks
    const g = new T.Group(), u = g.userData = { spots: [] };
    if (want === '~') {
      add(g, new T.CylinderGeometry(0.47, 0.42, 0.26, 40), mat('#b98a5a'), 0, -0.34, 0.45, 1); add(g, DISC, mat('#49b9f2', { roughness: 0.08, envMapIntensity: 0.8 }), 0, -0.22, 0.45, 0.43, 0.03, 0.43);
      add(g, new T.TorusGeometry(0.455, 0.04, 10, 44), mat('#d6a672'), 0, -0.21, 0.45, 1, 1, 1, 0, PI / 2);
      add(g, DISC, soft('#4cae52'), 0.24, -0.2, 0.62, 0.12, 0.015, 0.1); dot(g, soft('#ff8fc0'), 0.25, -0.17, 0.62, 0.045, 0.035, 0.045); return g;
    }
    const basket = want === '?', ls = basket ? [] : Toy.split(want), kinds = new Set(ls.map(l => l[0])), one = kinds.size === 1 && ls[0][0] !== '(' ? ls[0][0] : null;
    const c = one ? KIND[one] : '#9fd8e6';
    if (basket) { add(g, geo('weave', weave), mat('#dca760', { roughness: 0.82 }), 0, -0.52, 0.45, 1, 1, 0.85); add(g, geo('weave2', () => weave(1)), mat('#b9783a', { roughness: 0.85 }), 0, -0.52, 0.45, 1, 1, 0.85); add(g, DISC, mat('#7d4c22', { roughness: 0.9 }), 0, -0.47, 0.45, 0.33, 0.03, 0.28); }
    else {
      const pts = [[0.001, -0.25], [0.27, -0.25], [0.3, -0.235], [0.38, -0.14], [0.435, 0], [0.45, 0.11], [0.47, 0.13], [0.47, 0.165], [0.44, 0.175], [0.415, 0.15], [0.39, 0], [0.33, -0.14], [0.001, -0.2]];
      add(g, geo('bowl', () => new T.LatheGeometry(pts.map(a => new T.Vector2(a[0], a[1])), 56)), gloss(mix(c, '#ffffff', 0.08), { side: T.DoubleSide, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }), 0, -0.28, 0.45, 1, 1, 0.85);
      add(g, geo('lip', () => new T.TorusGeometry(0.456, 0.026, 12, 56)), gloss(mix(c, '#ffffff', 0.62)), 0, -0.13, 0.45, 1, 0.85, 1, 0, PI / 2); add(g, geo('band', () => new T.TorusGeometry(0.405, 0.012, 8, 56)), gloss(mix(c, '#ffffff', 0.62)), 0, -0.35, 0.45, 1, 0.85, 1, 0, PI / 2);
    }
    if (ls.length) picture(g, ls);
    return g;
  }
  function weave(stakes) {                      // real basket work: strands going in front of and behind the stakes
    const pos = [], idx = [], tube = (at, n, r, closed) => { const o = pos.length / 3, K = 6, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), d = new T.Vector3(), e = new T.Vector3(); for (let i = 0; i <= n; i++) { at(i / n, a); at(Math.min(1, (i + 0.5) / n), b); at(Math.max(0, (i - 0.5) / n), c); d.subVectors(b, c).normalize(); e.set(a.x, 0, a.z).normalize(); const f = new T.Vector3().crossVectors(d, e).normalize(); for (let k = 0; k < K; k++) { const q = k / K * TAU; pos.push(a.x + (e.x * Math.cos(q) + f.x * Math.sin(q)) * r, a.y + (e.y * Math.cos(q) + f.y * Math.sin(q)) * r, a.z + (e.z * Math.cos(q) + f.z * Math.sin(q)) * r); if (i < n) { const u = o + i * K + k, v = o + i * K + (k + 1) % K; idx.push(u, u + K, v, v, u + K, v + K); } } } };
    const N = 22, out = y => 0.335 + 0.28 * y;
    if (stakes) for (let i = 0; i < N * 2; i++) { const a = i / N * PI; tube((t, v) => { const y = t * 0.4; v.set(Math.cos(a) * out(y), y, Math.sin(a) * out(y)); }, 6, 0.011); }
    else { for (let j = 0; j < 9; j++) tube((t, v) => { const a = t * TAU, y = 0.02 + j * 0.043, r = out(y) + 0.015 * Math.sin(a * N + j * PI); v.set(Math.cos(a) * r, y, Math.sin(a) * r); }, 176, 0.021); for (let j = 0; j < 2; j++) tube((t, v) => { const a = t * TAU, q = a * 17 + j * PI, r = out(0.4) + 0.019 * Math.cos(q); v.set(Math.cos(a) * r, 0.405 + 0.019 * Math.sin(q), Math.sin(a) * r); }, 220, 0.023); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function picture(g, ls) {                     // wooden pictures of who should be here
    const u = g.userData; if (u.pic) g.remove(u.pic); const pic = u.pic = new T.Group(); u.spots = [];
    const n = ls.length, h = n > 2 ? 1.02 : 0.86;
    add(pic, slab(0.94, h, 0.06, 0.2, 0.02), mat('#fff6e2', { roughness: 0.8 }), 0, n > 2 ? 0.14 : 0.08, 0.05, 1);
    spots(n).forEach(([x, y, s], i) => { const q = creature(ls[i], true); q.position.set(x * 0.95, y + (n > 2 ? 0.1 : 0.07), 0.1); q.scale.set(s, s, s * 0.22); q.traverse(o => { o.castShadow = false; }); pic.add(q); u.spots.push({ look: ls[i], x: x * 0.95, y: y + (n > 2 ? 0.1 : 0.07), s }); });
    g.add(pic);
  }
  function cloud(s) { const g = new T.Group(), m = mat('#ffffff', { roughness: 1, envMapIntensity: 0.6 }); for (const [x, y, r] of [[0, 0, 0.42], [-0.34, -0.08, 0.28], [0.35, -0.06, 0.3], [-0.14, 0.2, 0.28], [0.2, 0.18, 0.25]]) blob(g, m, x, y, 0, r, r * 0.85, r * 0.6); g.scale.setScalar(s || 1); return g; }
  function perch(want) { const g = new T.Group(), c = cloud(1.08); c.position.z = -0.12; c.scale.z = 0.5; g.add(c); if (want && want !== '?' && want !== '~') { picture(g, Toy.split(want)); g.userData.pic.children[0].visible = false; g.userData.pic.position.z = 0.16; } else g.userData.spots = []; return g; }
  const PETAL = ['#ffffff', '#ffc2dc', '#c9b8ff', '#ffe08a', '#a8e6ff', '#ffb59e', '#c9f0a8', '#ffffff', '#ffc2dc'];
  function flower(i) {
    const g = new T.Group(), c = PETAL[i % PETAL.length], m = new T.MeshStandardMaterial({ roughness: 0.7, side: T.DoubleSide, vertexColors: true, color: c, envMapIntensity: 0.45 });
    const leaf = geo('petal', () => { const q = new T.PlaneGeometry(1, 1, 8, 10), a = q.attributes.position, col = []; for (let j = 0; j < a.count; j++) { const u = a.getX(j) * 2, v = a.getY(j) + 0.5, w = 0.135 * Math.sqrt(Math.max(0, 1 - ((v - 0.56) / 0.56) ** 4 * (v > 0.56 ? 1 : 0.5))) * (0.45 + 0.55 * Math.min(1, v * 1.8)); a.setXYZ(j, u * w, 0.16 + v * 0.4 - u * u * 0.03 * v, 0.05 + 0.07 * Math.sin(v * 2.6) + 0.05 * u * u - 0.015 * Math.cos(u * 9) * v); const t = 0.72 + 0.3 * Math.min(1, v * 1.7) - 0.05 * Math.abs(Math.cos(u * 6)); col.push(t, t, t); } q.setAttribute('color', new T.Float32BufferAttribute(col, 3)); q.computeVertexNormals(); return q; });
    for (let k = 0; k < 22; k++) { const o = new T.Mesh(leaf, m), b = k >= 11; o.rotation.z = (k + (b ? 0.5 : 0)) / 11 * TAU; o.position.z = b ? 0.035 : 0; o.scale.setScalar(b ? 0.86 : 1); o.castShadow = o.receiveShadow = true; g.add(o); }
    blob(g, mat('#f59d12', { roughness: 0.85 }), 0, 0, 0.07, 0.19, 0.19, 0.075); add(g, geo('seeds', seeds), mat('#ffd04a', { roughness: 0.8 }), 0, 0, 0.07, 1); return g;
  }
  function seeds() { const b = new T.SphereGeometry(0.0155, 6, 5), pos = [], nor = [], idx = []; for (let i = 0; i < 130; i++) { const r = Math.sqrt((i + 0.5) / 130), a = i * 2.39996, o = pos.length / 3, x = Math.cos(a) * r * 0.185, y = Math.sin(a) * r * 0.185, z = 0.075 * Math.sqrt(1 - r * r * 0.97); for (let j = 0; j < b.attributes.position.count; j++) { pos.push(x + b.attributes.position.getX(j), y + b.attributes.position.getY(j), z + b.attributes.position.getZ(j)); nor.push(b.attributes.normal.getX(j), b.attributes.normal.getY(j), b.attributes.normal.getZ(j)); } for (const q of b.index.array) idx.push(o + q); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g; }

  /* ---------- the board ---------- */
  function segments(L) { const out = []; let a = null; for (let c = 0; c <= L.w; c++) { const solid = c < L.w && !Toy.range(L.h).every(r => L.shut.has(c + ',' + r)); if (solid && a === null) a = c; if (!solid && a !== null) { out.push([a, c - a]); a = null; } } return out; }
  const X = (L, c) => c + 0.5 - L.w / 2, Y = (L, r) => L.h / 2 - r - 0.5;
  function grain(x, a, b, w, h, base, rnd) {    // one upright plank with a knot or two
    x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.fillStyle = mix(base, rnd() < 0.5 ? '#ffffff' : '#a8682c', rnd() * 0.1); x.fillRect(a, b, w, h);
    const knots = Array.from({ length: rnd() < 0.55 ? 1 : 0 }, () => [a + w * (0.25 + rnd() * 0.5), b + h * rnd(), 5 + rnd() * 6]), p = rnd() * 9, bend = (u, y) => { let d = Math.sin(y * 0.004 + p) * 7 + Math.sin(y * 0.011 + p * 2) * 2.5; for (const [kx, ky, r] of knots) { const q = u - kx, e = Math.exp(-(((y - ky) / (r * 5)) ** 2)); d += (q < 0 ? -1 : 1) * r * 2.1 * e * Math.exp(-Math.abs(q) / (r * 3.4)); } return u + d; };
    for (let u = a - 14; u < a + w + 14; u += 1.6 + rnd() * 5.2) { const t = rnd(); x.strokeStyle = t < 0.74 ? `rgba(132,78,26,${0.05 + rnd() * 0.16})` : `rgba(255,246,222,${0.12 + rnd() * 0.22})`; x.lineWidth = 0.6 + rnd() ** 2 * 3.4; x.beginPath(); for (let y = b - 8; y <= b + h + 12; y += 12) { const q = bend(u, y); y < b ? x.moveTo(q, y) : x.lineTo(q, y); } x.stroke(); }
    for (const [kx, ky, r] of knots) { const g = x.createRadialGradient(kx, ky, 0, kx, ky, r * 1.5); g.addColorStop(0, 'rgba(96,48,14,.62)'); g.addColorStop(0.5, 'rgba(120,66,22,.36)'); g.addColorStop(1, 'rgba(120,66,22,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(kx, ky, r * 1.1, r * 1.5, 0, 0, 7); x.fill(); }
    x.restore();
  }
  function board(L, tint) {
    const g = new T.Group(), U = 160;
    for (const [c0, w] of segments(L)) {
      const gw = w + 0.34, gh = L.h + 0.34, cx = X(L, c0) + (w - 1) / 2; let seed = c0 * 7 + w * 13 + L.h * 31 + 5; const rnd = () => (seed = (seed * 16807 + 11) % 2147483647) / 2147483647; rnd(); rnd();
      const face = texture(canvas(Math.round(gw * U), Math.round(gh * U), (x, W, H) => { const e = 0.17 * U; for (let c = 0; c < w; c++) { const a = c ? e + c * U : 0, b = c === w - 1 ? W : e + (c + 1) * U; grain(x, a, 0, b - a, H, tint[0], rnd); } for (let c = 1; c < w; c++) { x.fillStyle = 'rgba(92,48,14,.5)'; x.fillRect(e + c * U - 1.5, 0, 3, H); } }));
      // each column is a shallow channel
      const n = w * 20 + 8, q = new T.PlaneGeometry(gw, gh, n, 1), a = q.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i) + w / 2, c = u - Math.floor(u), ins = u > 0 && u < w, t = Math.min(1, Math.min(c, 1 - c) / 0.2); a.setZ(i, ins ? -0.055 * t * t * (3 - 2 * t) : 0); } q.computeVertexNormals();
      const f = new T.Mesh(q, new T.MeshStandardMaterial({ map: face, roughness: 0.62, envMapIntensity: 0.4 })); f.position.set(cx, 0, -0.005); f.receiveShadow = true; g.add(f);
      add(g, slab(gw + 0.16, gh + 0.16, 0.26, 0.28, 0.06), gloss(tint[1], { roughness: 0.5, clearcoat: 0.45 }), cx, 0, -0.2, 1);
      const fr = rounded(gw + 0.12, gh + 0.12, 0.26), inn = rounded(gw - 0.1, gh - 0.1, 0.17); fr.holes.push(new T.Path(inn.getPoints(6).reverse()));
      add(g, new T.ExtrudeGeometry(fr, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 8 }), gloss(tint[1], { roughness: 0.5, clearcoat: 0.45 }), cx, 0, -0.045, 1);
      const spotsAt = []; for (let c = c0; c < c0 + w; c++) for (let r = 0; r < L.h; r++) if (!L.shut.has(c + ',' + r)) spotsAt.push([X(L, c), Y(L, r)]);
      const hole = new T.InstancedMesh(geo('bore', () => new T.CircleGeometry(0.062, 24)), mat('#4a2a12', { roughness: 1, envMapIntensity: 0 }), spotsAt.length), ring = new T.InstancedMesh(geo('eyelet', () => new T.TorusGeometry(0.066, 0.016, 8, 26)), mat('#e6bd75', { roughness: 0.35, metalness: 0.55, envMapIntensity: 0.9 }), spotsAt.length), m = new T.Matrix4();
      spotsAt.forEach(([x, y], i) => { hole.setMatrixAt(i, m.makeTranslation(x, y, -0.052)); ring.setMatrixAt(i, m.makeTranslation(x, y, -0.05)); }); ring.receiveShadow = hole.receiveShadow = true; ring.frustumCulled = hole.frustumCulled = false; g.add(hole, ring);
    }
    for (const t of L.tie || []) for (const [c, r] of [[t.a[0], t.a[1]], t.to]) g.add(frame(t.a[2], t.a[3], X(L, c) + (t.a[2] - 1) / 2, Y(L, r) - (t.a[3] - 1) / 2));
    return g;
  }
  function stand(w, low, tint) {                // two posts with an axle, so the board can turn over
    const g = new T.Group(), m = mat(tint[1], { roughness: 0.55 }), cap = mat(mix(tint[1], '#ffffff', 0.35), { roughness: 0.4 });
    for (const s of [-1, 1]) { const x = s * (w / 2 + 0.47); add(g, slab(0.2, low + 0.34, 0.22, 0.09, 0.03), m, x, -low / 2 + 0.1, -0.2, 1); add(g, slab(0.34, 0.16, 0.9, 0.06, 0.03), m, x, -low + 0.05, -0.1, 1); add(g, DISC, cap, x, 0, -0.05, 0.13, 0.12, 0.13, 0, PI / 2); add(g, new T.CylinderGeometry(0.07, 0.07, 0.3, 16), cap, x - s * 0.12, 0, -0.2, 1, 1, 1, PI / 2); }
    return g;
  }
  let fuzz = null;
  // Where the board keeps the sun off the grass: its own shape, slanted by the sun and blurred. low is the ground, [a, b] the board's sides, y0 and y1 its bottom and top.
  function cast(list, low, color) {
    const g = new T.Group(); if (!fuzz) { const t = texture(canvas(128, 128, x => { x.filter = 'blur(11px)'; x.fillStyle = '#fff'; x.fillRect(27, 27, 74, 74); })); fuzz = t; }
    const m = new T.MeshBasicMaterial({ map: fuzz, color, transparent: true, opacity: 0.5, depthWrite: false }); m.userData.keep = true;
    for (const [a, b, y0, y1, z0, z1] of list) {   // sun from the front left: x moves right and z back as height grows
      const p = (x, y, z) => [x + (y - low) * 0.5, low + 0.02, (z || 0) - (y - low) * 1.0], e = 0.42, q = y0 === undefined ? [] : z0 === undefined ? [p(a, y1), p(b, y1), p(a, y0), p(b, y0)] : [[a, low + 0.02, z0], [b, low + 0.02, z0], [a, low + 0.02, z1], [b, low + 0.02, z1]], c = [0, 1, 2].map(i => (q[0][i] + q[1][i] + q[2][i] + q[3][i]) / 4);
      const o = q.map(v => v.map((t, i) => c[i] + (t - c[i]) * (1 + e))), f = new T.BufferGeometry(); f.setAttribute('position', new T.Float32BufferAttribute(o.flat(), 3)); f.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2)); f.setIndex([0, 2, 1, 2, 3, 1]); const d = new T.Mesh(f, m); d.renderOrder = -900; d.frustumCulled = false; g.add(d);
    }
    return g;
  }
  function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  const GLOW = new T.MeshBasicMaterial({ color: '#ff4fd0', transparent: true, opacity: 0.16, depthWrite: false }), GLOWLINE = new T.MeshStandardMaterial({ color: '#ff5fd2', emissive: '#ff2fc0', emissiveIntensity: 0.35, roughness: 0.3 });
  function frame(w, h, x, y) {
    const g = new T.Group(), s = rounded(w - 0.04, h - 0.04, 0.16), i = rounded(w - 0.15, h - 0.15, 0.12); s.holes.push(new T.Path(i.getPoints(10)));
    const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2, curveSegments: 10 }), GLOWLINE); m.castShadow = true; g.add(m);
    const p = new T.Mesh(new T.ShapeGeometry(rounded(w - 0.1, h - 0.1, 0.14)), GLOW); p.position.z = 0.012; g.add(p); g.position.set(x, y, 0); return g;
  }
  function curtains(w, h) {
    const g = new T.Group(), halves = [];
    for (const s of [-1, 1]) {
      const q = new T.PlaneGeometry(w / 2 + 0.36, h + 0.3, 70, 1), a = q.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, 0.07 * Math.sin((a.getX(i) + s * 0.7) * 15));
      q.computeVertexNormals(); q.translate(-s * (w / 4 + 0.18), 0, 0);
      const m = new T.Mesh(q, mat('#c9233f', { roughness: 0.7, side: T.DoubleSide })); m.castShadow = m.receiveShadow = true; m.position.set(s * (w / 2 + 0.27), 0, s > 0 ? 0.98 : 0.93); halves.push(m); g.add(m);
    }
    const rod = add(g, new T.CylinderGeometry(0.055, 0.055, w + 0.8, 14), gold(), 0, h / 2 + 0.16, 0.98, 1, 1, 1, PI / 2); for (const s of [-1, 1]) blob(g, gold(), s * (w / 2 + 0.42), h / 2 + 0.16, 0.98, 0.1);
    for (const s of [-1, 1]) add(g, new T.BoxGeometry(0.07, 0.07, 1.1), gold(), s * (w / 2 + 0.22), h / 2 + 0.16, 0.45, 1);
    g.userData.open = k => halves.forEach(m => { m.scale.x = 1 - 0.8 * k; }); return g;
  }

  /* ---------- colours of the day ---------- */
  const SKY = {
    morning: { sky: ['#6cc5ff', '#d9f3ff', '#fff3d2'], hills: ['#a8dfa0', '#7fcf7a', '#5cbb62'], ground: '#74cb5f', sun: '#fff1cf', power: 0.74, board: ['#f6dcae', '#c98a4b'], tree: '#4fae55' },
    noon: { sky: ['#37a9f5', '#a6e1ff', '#ecfbff'], hills: ['#9ad9c0', '#6fcb96', '#4cb974'], ground: '#63c466', sun: '#ffffff', power: 0.74, board: ['#f9e3bb', '#e0893f'], tree: '#37a35c' },
    meadow: { sky: ['#58bdf0', '#c8f0e6', '#fff8c9'], hills: ['#c4e38d', '#9fd468', '#7cc44f'], ground: '#93d152', sun: '#fff6d8', power: 0.74, board: ['#f4d9b0', '#a8643a'], tree: '#64ad3c' },
    dusk: { sky: ['#8f7fe0', '#ffb7c4', '#ffe2a8'], hills: ['#d99bc0', '#a77fc0', '#7c6fb8'], ground: '#8fae6c', sun: '#ffdcb0', power: 0.74, board: ['#f9dcb8', '#b06a4a'], tree: '#7b8f5e' },
    candy: { sky: ['#ff9fd0', '#ffd9ec', '#fff6e0'], hills: ['#ffc4dd', '#c9b4f2', '#9fd8e8'], ground: '#a6e0b0', sun: '#fff4ec', power: 0.74, board: ['#fdeac9', '#e86a92'], tree: '#ff9cc2' },
    space: { sky: ['#0d1138', '#5a3f92', '#f2a0b8'], hills: ['#b79be0', '#a88ad6', '#8f78c8'], ground: '#b7a0e0', sun: '#ffe9d2', power: 0.7, board: ['#e9d9f5', '#5b4bb0'], tree: '#8f78c8' },
    night: { sky: ['#1b2260', '#4a4da3', '#9d83c9'], hills: ['#5b62ad', '#454b93', '#343a78'], ground: '#3f6a78', sun: '#dfe4ff', power: 0.62, board: ['#f0d9b8', '#7a5bb0'], tree: '#3c5f86' },
  };

  /* ---------- the stage ---------- */
  function stage(el) {
    const ren = new T.WebGLRenderer({ canvas: el, antialias: true, alpha: false, powerPreference: 'high-performance' });
    ren.outputEncoding = T.sRGBEncoding; ren.toneMapping = T.NoToneMapping; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 1, 140);
    // a little photo studio, used only for reflections
    const room = new T.Scene(), lamp = (c, x, y, z, a, b, d, e) => { const m = new T.Mesh(new T.BoxGeometry(a, b, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(e) })); m.position.set(x, y, z); room.add(m); };
    room.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ color: '#b9d4ea', side: T.BackSide }))); lamp('#fffaf0', -6, 9, 7, 7, 0.4, 6, 6); lamp('#ffffff', 9, 5, 6, 0.4, 6, 5, 3.2); lamp('#ffe7c4', 0, -9, 4, 16, 0.4, 16, 0.9); lamp('#ffffff', 0, 2, 14, 5, 3, 0.4, 1.6);
    const pm = new T.PMREMGenerator(ren); scene.environment = pm.fromScene(room, 0.03).texture; pm.dispose();
    const hemi = new T.HemisphereLight('#eef6ff', '#b9a98a', 0.34), sun = new T.DirectionalLight('#fff4dd', 1.1), rim = new T.DirectionalLight('#dff0ff', 0.35); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
    rim.position.set(7, 6, -9); scene.add(hemi, sun, sun.target, rim);
    const back = root.Garden.backdrop(ren, scene.environment); scene.add(back.mesh);
    const top = new T.Scene(), sun2 = new T.DirectionalLight('#fff4dd', 0.74); top.environment = scene.environment; sun2.castShadow = true; sun2.shadow.mapSize.set(1024, 1024); sun2.shadow.bias = -0.0006; sun2.shadow.normalBias = 0.025; sun2.shadow.radius = 4; top.add(sun2, sun2.target, new T.HemisphereLight('#ffffff', '#e8d9b0', 0.31));
    let name = '';
    const view = { ren, scene, top, cam, sun, back, W: 1, H: 1, s: 60, cx: 0, cy: 0 };
    view.sky = n => { if (n === name) return; name = n; const k = SKY[n], dark = n === 'night' || n === 'space'; sun.color.set(k.sun); sun.intensity = k.power * 1.06; hemi.intensity = dark ? 0.26 : 0.32; rim.intensity = dark ? 0.6 : 0.4; rim.color.set(mix(k.sky[1], '#ffffff', 0.4)); };
    view.quality = 0; view.ease = () => { view.quality++; fur(view.quality === 1 ? 8 : 5); if (view.quality > 1) { sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } };   // for slower machines
    view.size = () => { const W = el.clientWidth || innerWidth, H = el.clientHeight || innerHeight; view.W = W; view.H = H; ren.setPixelRatio(Math.min(root.devicePixelRatio || 1, view.quality ? 1.25 - 0.25 * (view.quality - 1) : W * H > 1400000 ? 1.5 : 2)); ren.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); };
    // one board unit is s pixels, and the board point (cx, cy) is in the middle of the screen
    view.frame = (s, cx, cy) => { view.s = s; view.cx = cx; view.cy = cy; const d = view.H / s / 2 / Math.tan(cam.fov * PI / 360); view.d = d; view.aim(); const b = Math.max(6, view.H / s * 0.7, view.W / s * 0.55); Object.assign(sun.shadow.camera, { left: -b, right: b, top: b, bottom: -b, near: 1, far: 60 }); sun.shadow.camera.updateProjectionMatrix(); sun.position.set(cx - 9, cy + 14, 18); sun.target.position.set(cx, cy, 0); Object.assign(sun2.shadow.camera, { left: -b, right: b, top: b, bottom: -b, near: 1, far: 60 }); sun2.shadow.camera.updateProjectionMatrix(); sun2.position.set(cx - 5, cy + 9, 22); sun2.target.position.set(cx, cy, 0); };
    view.aim = () => { const d = view.d, t = 0.085; cam.position.set(view.cx, view.cy + d * Math.sin(t), d * Math.cos(t)); cam.lookAt(view.cx, view.cy, 0); cam.updateMatrixWorld(); };   // the camera stays put
    // A picture is photographed once into a texture, and then costs no more than one flat card.
    const shots = new Map(); let booth = null;
    view.shot = (key, make, x0, y0, w, h) => {
      if (shots.has(key)) return shots.get(key);
      if (!booth) { const s2 = new T.Scene(), l = new T.DirectionalLight('#fff4dd', 0.66); s2.environment = scene.environment; l.position.set(-3, 6, 9); s2.add(l, new T.HemisphereLight('#ffffff', '#e8d2b8', 0.26)); booth = { s2, cam: new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 20) }; }
      const c2 = booth.cam, o = make(), rt = new T.WebGLRenderTarget(Math.round(w * 210), Math.round(h * 210), { type: T.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); rt.texture.anisotropy = 4;
      Object.assign(c2, { left: x0, right: x0 + w, bottom: y0, top: y0 + h }); c2.updateProjectionMatrix(); c2.position.set(0, 0, 10); booth.s2.add(o); const old = ren.getClearAlpha(), auto = ren.autoClear; ren.autoClear = true; ren.setRenderTarget(rt); ren.setClearColor(0, 0); ren.clear(); ren.render(booth.s2, c2); ren.setRenderTarget(null); ren.setClearColor(0, old); ren.autoClear = auto; booth.s2.remove(o); free(o);
      const q = { geo: new T.PlaneGeometry(w, h).translate(x0 + w / 2, y0 + h / 2, 0), mat: new T.MeshBasicMaterial({ map: rt.texture, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }) }; shots.set(key, q); return q;
    };
    view.ready = o => { const was = o.parent; scene.add(o); ren.compile(scene, cam); o.traverse(q => { if (q.material && q.material.map && q.material.map.image) ren.initTexture(q.material.map); }); scene.remove(o); if (was) was.add(o); };   // have the graphics card prepare these before they are needed
    view.toWorld = (x, y) => [(x - view.W / 2) / view.s + view.cx, -(y - view.H / 2) / view.s + view.cy];
    const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 0, 1), 0), hit = new T.Vector3();
    view.wood = (w, h, base) => canvas(w, h, (x, W, H) => { let q = 77; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; const n = 5; for (let i = 0; i < n; i++) { x.save(); x.translate(0, H); x.rotate(-PI / 2); grain(x, i * H / n, 0, H / n, W, base, rnd); x.fillStyle = 'rgba(90,45,10,.4)'; x.fillRect(i * H / n, 0, 2, W); x.restore(); } });
    view.at = (x, y, z) => { ray.setFromCamera({ x: x / view.W * 2 - 1, y: -(y / view.H) * 2 + 1 }, cam); plane.constant = -(z || 0); ray.ray.intersectPlane(plane, hit); return [hit.x, hit.y]; };
    view.screen = (x, y, z) => { hit.set(x, y, z || 0).project(cam); return [(hit.x + 1) / 2 * view.W, (1 - hit.y) / 2 * view.H]; };
    view.draw = () => { back.set(name, view.W, view.H); if (back.left) back.more(3); ren.autoClear = true; ren.render(scene, cam); if (top.children.length > 3) { ren.autoClear = false; ren.clearDepth(); ren.render(top, cam); } };
    // pictures of toys for the cupboard, taken with the same camera and lights
    view.snap = (list, px) => {
      ren.autoClear = true; const s2 = new T.Scene(), c2 = new T.PerspectiveCamera(22, 1, 0.1, 50), l = new T.DirectionalLight('#fff4dd', 1.15), b2 = new T.DirectionalLight('#cfe6ff', 0.5), out = []; s2.environment = scene.environment; l.position.set(-3, 5, 6); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.02; Object.assign(l.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 16 }); b2.position.set(4, 3, -5); s2.add(l, b2, new T.HemisphereLight('#ffffff', '#e8c9a0', 0.5));
      ren.setPixelRatio(1); ren.setSize(px, px, false); const old = ren.getClearAlpha(); ren.setClearColor(0, 0);
      for (const f of list) { const o = f(), gone = []; o.traverse(q => { if (q.name === 'shade') gone.push(q); }); gone.forEach(q => q.parent.remove(q)); s2.add(o); const b = new T.Box3().setFromObject(o), c = b.getCenter(new T.Vector3()), z = b.getSize(new T.Vector3()), d = Math.max(z.x, z.y * 1.08) * 0.5 / Math.tan(11 * PI / 180) + z.z / 2; c2.position.set(c.x - d * 0.16, c.y + d * 0.2, c.z + d); c2.lookAt(c); ren.render(s2, c2); out.push(canvas(px, px, x => x.drawImage(el, 0, 0)).toDataURL('image/png')); s2.remove(o); }
      ren.setClearColor(0, old); view.size(); return out;
    };
    return view;
  }

  root.Look = { T, R, ZB, SKIN, rock, shade, geo, KIND, NOTE, SKY, mat, soft, shiny, gold, mix, blob, dot, add, slab, DISC, SPHERE, critter, creature, hat, balloon, umbrella, anybody, gloss, toy, setSide, along, pot, picture, perch, cloud, free, flower, board, cast, stand, segments, X, Y, curtains, stage, ease, star, canvas, texture, spots };
})(window);
