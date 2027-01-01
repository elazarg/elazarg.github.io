// The gates' noises and the critters' pops are made on the spot with Web Audio.
// The music is recorded: nine pieces by Kevin MacLeod (see music/CREDITS.md).
(function (root) {
  const NOTE = { r: 'c', w: 'd', y: 'e', b: 'g', g: 'a' }; // a critter's colour is the pitch of its pop

  const SEMI = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const hz = (n, oct = 0) => 261.63 * 2 ** ((SEMI[n.toLowerCase()] + (n < 'a' ? 12 : 0)) / 12 + oct); // 'c' is middle C, 'C' an octave up

  // ---- The music: one piece for the map and one for each island
  const MUSIC = { map: 'carefree', 0: 'monkeys-spinning-monkeys', 1: 'merry-go', 2: 'sneaky-snitch', 3: 'thatched-villagers', 4: 'island-meet-and-greet', 5: 'blue-ska', 6: 'fluffing-a-duck', 7: 'sugar-plum-fairy' };

  // ---- The studio
  let ac = null, fx, noise, mode = 2; // mode: 0 silent, 1 critters only, 2 critters and music
  const now = () => ac.currentTime;
  function wake() {
    if (mode === 0) return;
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        const out = ac.createDynamicsCompressor(), top = ac.createBiquadFilter(), room = ac.createConvolver(), wet = ac.createGain();
        out.threshold.value = -14; out.ratio.value = 5; out.release.value = 0.18; top.type = 'lowpass'; top.frequency.value = 6500;
        const n = Math.floor(ac.sampleRate * 0.9), ir = ac.createBuffer(2, n, ac.sampleRate);
        for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { y += 0.3 * (Math.random() * 2 - 1 - y); d[i] = y * (1 - i / n) ** 4; } }
        room.buffer = ir; wet.gain.value = 0.22;
        fx = ac.createGain(); fx.gain.value = 0.44;
        fx.connect(top); top.connect(out); top.connect(room).connect(wet).connect(out); out.connect(ac.destination);
                noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => {});
    } catch { ac = null; }
  }
  const ready = () => mode > 0 && ac && ac.state === 'running';

  // ---- Building blocks. A curve is [[seconds, value], ...].
  const curve = (p, at, pts) => { p.setValueAtTime(pts[0][1], at + pts[0][0]); pts.slice(1).forEach(([t, v]) => p.linearRampToValueAtTime(v, at + t)); };
  const amp = (at, pts, to) => { const g = ac.createGain(); g.gain.value = 0; curve(g.gain, at, pts); g.connect(to); return g; };
  function osc(type, at, dur, pts, to, wobble) {
    const o = ac.createOscillator(); o.type = type; curve(o.frequency, at, pts);
    if (wobble) { const l = ac.createOscillator(), d = amp(at, wobble[1], o.frequency); l.frequency.value = wobble[0]; l.connect(d); l.start(at); l.stop(at + dur); }
    o.connect(to); o.start(at); o.stop(at + dur); return o;
  }
  const filter = (type, f, q, to) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  function hiss(at, dur, vol, type, pts, q, to) {
    const s = ac.createBufferSource(), f = filter(type, pts[0][1], q, amp(at, [[0, 0], [0.006, vol], [dur, 0]], to)); curve(f.frequency, at, pts);
    s.buffer = noise; s.loop = true; s.connect(f); s.start(at, Math.random() * 0.8); s.stop(at + dur);
  }
  // ---- Small sounds used by gates and hats
  const LEAD = {
    celesta: (f, at, d, v, to) => { [[2, 0.34, 0.9], [6, 0.035, 0.2]].forEach(([m, a, l]) => osc('sine', at, l, [[0, f * m]], amp(at, [[0, 0], [0.006, v * a], [l * 0.3, v * a * 0.35], [l, 0]], to))); },
  };
  const wood = (at, v, to, f) => osc('sine', at, 0.07, [[0, f * 1.1], [0.02, f]], amp(at, [[0, v], [0.02, v * 0.4], [0.07, 0]], to));

  // ---- Playing the music. Plain <audio> elements, one per piece, loaded when first needed.
  const players = {}; let scene = 'map', hush = false, begun = false;
  const wanted = key => (mode === 2 && begun && !document.hidden && key === scene ? (hush ? 0.25 : 1) : 0);
  function player(key) {
    if (!players[key]) { const a = players[key] = new Audio(`music/${MUSIC[key]}.mp3`); a.loop = true; a.volume = 0; }
    return players[key];
  }
  function mix() { // glide every player towards the loudness it should have
    if (mode === 2 && begun && !document.hidden) { const a = player(scene); if (a.paused && !a.asked) { a.asked = true; a.play().catch(() => {}).then(() => { a.asked = false; }); } }
    for (const k in players) {
      const a = players[k], to = wanted(k), v = a.volume + (to - a.volume) * (to > a.volume ? 0.09 : 0.25);
      a.volume = Math.max(0, Math.min(1, Math.abs(v - to) < 0.02 ? to : v));
      if (to === 0 && a.volume === 0 && !a.paused) a.pause();
    }
  }

  // ---- Critters do not talk. They go pop, higher or lower by colour, one at a time.
  let free = 0;
  function sing(x, t = 0, vol = 0.8, ask = false) {
    if (!ready()) return;
    const want = now() + t, at = Math.max(want + 0.01, free), f = hz(NOTE[x[1]]); if (at - want > 0.5) return;
    slide('sine', at, 0.1, ask ? [[0, f * 1.2], [0.1, f * 0.8]] : [[0, f * 0.75], [0.1, f * 1.35]], vol * 0.45); free = at + 0.12;
  }

  // ---- What the gates sound like
  const slide = (type, at, d, pts, v, wobble) => osc(type, at, d, pts, amp(at, [[0, 0], [0.012, v], [d * 0.6, v * 0.8], [d, 0]], fx), wobble);
  const shimmer = at => [0, 1, 2, 3, 4].forEach(i => LEAD.celesta(hz('cdega'[(i * 2) % 5], i > 2 ? 1 : 0), at + i * 0.045, 0.1, 0.3, fx));
  const NOISE = {
    paint: at => { hiss(at, 0.2, 0.6, 'lowpass', [[0, 2400], [0.2, 250]], 2, fx); slide('sine', at, 0.15, [[0, 260], [0.15, 85]], 0.5); slide('sine', at + 0.14, 0.07, [[0, 300], [0.07, 620]], 0.22); },
    hat: at => { slide('sine', at, 0.07, [[0, 260], [0.07, 820]], 0.6); hiss(at + 0.03, 0.03, 0.2, 'bandpass', [[0, 1800]], 1, fx); },
    swap: at => slide('triangle', at, 0.42, [[0, 210], [0.42, 330]], 0.42, [17, [[0, 90], [0.42, 8]]]), // boing
    cyc: at => [0, 1, 2].forEach(i => wood(at + i * 0.07, 0.5, fx, [520, 655, 780][i])),
    be: at => slide('sine', at, 0.36, [[0, 420], [0.18, 1050], [0.36, 520]], 0.3, [7, [[0, 10], [0.36, 22]]]), // slide whistle
    to: at => NOISE.be(at),
    see: at => { hiss(at, 0.3, 0.16, 'bandpass', [[0, 600], [0.3, 2600]], 2, fx); shimmer(at); },
    sleep: at => { slide('triangle', at, 0.5, [[0, 330], [0.12, 400], [0.5, 165]], 0.32); hiss(at + 0.05, 0.45, 0.1, 'bandpass', [[0, 900], [0.45, 300]], 2, fx); }, // a yawn
    turn: at => [0, 0.17].forEach((t, i) => [392, 493.9, 587.3].forEach(f => slide('triangle', at + t, i ? 0.3 : 0.12, [[0, f * 0.97], [0.03, f]], 0.13))), // toot toot
    drop: at => { [[523, 0.2], [1370, 0.1], [2210, 0.05]].forEach(([f, v]) => slide('sine', at, 0.16, [[0, f], [0.16, f * 0.98]], v)); slide('sine', at + 0.1, 0.22, [[0, 620], [0.22, 180]], 0.22); },
    mystery: at => shimmer(at),
  };
  function kindOf(g, x) { // follow a gate with cases or steps to the thing it really does
    if (g.hidden) return 'mystery';
    if (g.t === 'by') { const h = x && g.map[x[g.attr]]; return h ? kindOf(h, x) : x ? null : kindOf(Object.values(g.map)[0]); }
    if (g.t === 'then') return kindOf(g.gs[0], x);
    if (g.t === 'first' || g.t === 'last') return kindOf(g.g, x);
    return g.t.startsWith('see') ? 'see' : g.t.startsWith('drop') ? 'drop' : g.t;
  }
  let lastGate = 0;
  function gate(g, x) {
    const k = kindOf(g, x); if (!ready() || !NOISE[k] || now() - lastGate < 0.09) return;
    lastGate = now(); NOISE[k](now() + 0.005);
  }

  // ---- Little scenes
  function win() { // hooray!
    if (!ready()) return;
    const at = now() + 0.25;
    ['c', 'e', 'g', 'C'].forEach((n, i) => slide('sine', at + i * 0.09, 0.1, [[0, hz(n) * 0.75], [0.1, hz(n) * 1.35]], 0.3));
    [0, 0.17, 0.31, 0.42, 0.58, 0.7, 0.85, 0.93, 1.1].forEach(t => hiss(at + t, 0.07, 0.13, 'bandpass', [[0, 1300 + 500 * Math.random()]], 1.2, fx)); // clapping
  }
  const api = {
    MUSIC, wake, sing, gate, win,
    get mode() { return mode; }, set mode(m) { mode = m; free = 0; if (m && (ac || navigator.userActivation?.hasBeenActive)) api.begin(); },
    // which piece to play: 'map' or the number of an island
    scene(key) { scene = String(key); },
    hush(v) { hush = v; },
    pop: () => { if (ready()) slide('sine', now(), 0.07, [[0, 330], [0.07, 640]], 0.4); },
    drop: () => { if (ready()) slide('sine', now(), 0.09, [[0, 420], [0.09, 210]], 0.36); },
    hoot: () => { if (ready()) [0, 0.26].forEach((t, i) => slide('sine', now() + t, i ? 0.4 : 0.18, [[0, 340], [0.06, 390], [i ? 0.4 : 0.18, 320]], 0.5, [6, [[0, 0], [0.4, 9]]])); },
    begin() { wake(); if (!begun) setInterval(mix, 50); begun = true; mix(); }, players,
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => { for (const k in players) if (document.hidden) players[k].pause(); if (ac) document.hidden ? ac.suspend() : mode && ac.resume(); });
    const first = () => { api.begin(); if (ac?.state === 'running') ['pointerup', 'keydown'].forEach(n => removeEventListener(n, first, true)); };
    ['pointerup', 'keydown'].forEach(n => addEventListener(n, first, true)); // browsers allow sound only after a touch or a key
  }
  if (typeof module !== 'undefined') module.exports = api; else root.SOUND = api;
})(this);
