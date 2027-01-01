// Sound: short recordings of real instruments, and background music from files. Nothing is synthesised.
(function (root) {
  'use strict';
  const C = root.Clips, KEY = { rainbows: 7, 'daily-beetle': 2, 'life-of-riley': 7, 'glitter-blast': 7, 'teddy-bear-waltz': 9, 'whimsy-groove': 7, 'cherry-blossom': 4 };
  const SCALE = [0, 2, 4, 7, 9];                // five notes that fit over any chord of the tune's key
  let rate = 1, ctx = null, out = null, on = true, track = null, name = '', key = 0, want = '';
  const buf = {};
  const mallets = Object.keys(C.PITCH);
  function wake() {                             // browsers allow sound only after a touch
    if (!ctx) {
      const A = root.AudioContext || root.webkitAudioContext; if (!A) return;
      try { ctx = new A(); } catch (e) { return; }
      out = ctx.createGain(); out.gain.value = 0.55; const c = ctx.createDynamicsCompressor(); out.connect(c); c.connect(ctx.destination);
      for (const k in C.DATA) { const s = atob(C.DATA[k]), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); ctx.decodeAudioData(a.buffer, b => { buf[k] = b; }, () => {}); }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (want && on) music(want);
  }
  function play(k, o) {
    o = o || {}; if (!ctx || !on || !buf[k]) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[k]; s.playbackRate.value = o.rate || 1; g.gain.value = o.vol === undefined ? 0.6 : o.vol;
    s.connect(g); g.connect(out); s.start(ctx.currentTime + (o.wait || 0));
  }
  function note(family, midi, o) {              // the nearest recording, nudged to pitch
    const k = mallets.filter(n => n[0] === family).sort((a, b) => Math.abs(C.PITCH[a] - midi) - Math.abs(C.PITCH[b] - midi))[0];
    play(k, Object.assign({}, o, { rate: 2 ** ((midi - C.PITCH[k]) / 12) }));
  }
  const step = (i, base) => { const n = SCALE.length; return (base || 72) + key + 12 * Math.floor(i / n) + SCALE[((i % n) + n) % n] - (key > 6 ? 12 : 0); };
  function music(n) {
    want = n || '';
    if (!ctx || !on) return;
    if (n === name && track) { if (track.paused && n) track.play().catch(() => {}); return; }
    if (track) { const old = track; let v = old.volume; const f = setInterval(() => { v -= 0.03; if (v <= 0) { clearInterval(f); old.pause(); old.src = ''; } else old.volume = v; }, 40); track = null; }
    name = want; if (!want) return;
    key = KEY[want] || 0; track = new Audio('audio/' + want + '.mp3'); track.loop = true; track.volume = 0.3; track.playbackRate = rate; track.play().catch(() => {});
  }
  root.Sound = {
    wake, music, play, note, step,
    pace: r => { rate = r; if (track) track.playbackRate = r; },     // the music hurries a little too
    land: i => note('m', step(i), { vol: 0.75 }),                     // a critter reaches its pot
    bell: n => note('g', 84 + [0, 2, 4, 7, 9, 12][n - 1], { vol: 0.9 }),
    win: () => { [0, 2, 4, 5, 7, 9].forEach((i, k) => note('h', step(i, 62), { vol: 0.7, wait: k * 0.085 })); [5, 7, 9].forEach((i, k) => note('m', step(i), { vol: 0.5, wait: 0.55 + k * 0.1 })); play('sleigh', { vol: 0.4, wait: 0.5 }); },
    oops: () => { note('m', step(1, 60), { vol: 0.5 }); note('m', step(0, 60), { vol: 0.5, wait: 0.2 }); },
    get on() { return on; },
    set on(v) { on = v; if (!on && track) track.pause(); else if (on) { wake(); if (want) { if (track) track.play().catch(() => {}); else music(want); } } },
  };
  document.addEventListener('visibilitychange', () => { if (track && on) document.hidden ? track.pause() : track.play().catch(() => {}); });
})(window);
