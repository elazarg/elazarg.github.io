/* Broodwright sound: licensed recordings played through plain audio elements, so it also works from disk. */
(function (root) {
'use strict';
const BW = root.BW, get = (k, d) => { try { const v = localStorage.getItem('broodwright.' + k); return v == null ? d : v === '1'; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem('broodwright.' + k, v ? '1' : '0'); } catch (e) { /* private window */ } };
const LIST = { title: ['temple'], map: ['desert', 'temple'], battle: ['mountain', 'scarab'], finale: ['chasm'] }, VOL = { title: .5, map: .34, battle: .42, finale: .5 };
const A = BW.Audio = { music: get('music', true), sfx: get('sfx', true), on: false, el: null, mood: null, pools: {},
  unlock() { if (this.on) return; this.on = true; if (this.want) this.play(this.want); },
  play(mood) { this.want = mood; if (!this.on || !this.music || this.mood === mood) return; this.mood = mood; this.fade(this.el); this.n = (this.n || 0) + 1; this.start(mood, this.n); },
  start(mood, i) { const l = LIST[mood], e = new Audio('assets/audio/' + l[i % l.length] + '.mp3'); e.volume = 0; this.el = e; e.play().then(() => { const up = setInterval(() => { if (this.el !== e) return clearInterval(up); e.volume = Math.min(VOL[mood], e.volume + .02); if (e.volume >= VOL[mood]) clearInterval(up); }, 60); }).catch(() => { if (this.el === e) { this.mood = null; this.on = false; } }); e.onended = () => { if (this.el === e) this.start(mood, i + 1); }; },
  fade(e) { if (!e) return; const t = setInterval(() => { const v = e.volume - .03; if (v <= 0) { e.pause(); clearInterval(t); } else e.volume = v; }, 50); },
  toggle(k) { this[k] = !this[k]; put(k, this[k]); if (k === 'music') { if (this.music) { this.mood = null; this.on = true; this.play(this.want); } else { this.fade(this.el); this.el = null; this.mood = null; } } return this[k]; },
  fx(name, o) { if (!this.sfx || !this.on) return; o = o || {}; if (Array.isArray(name)) name = name[Math.random() * name.length | 0]; const p = this.pools[name] = this.pools[name] || []; let e = p.find(x => x.ended || x.paused); if (!e) { if (p.length > 3) return; e = new Audio('assets/sfx/' + name + '.mp3'); e.preservesPitch = false; p.push(e); } try { e.currentTime = 0; } catch (x) { /* not loaded yet */ } e.volume = Math.min(1, o.v == null ? .6 : o.v); e.playbackRate = Math.max(.5, (o.r || 1) * (.94 + Math.random() * .12)); e.play().catch(() => {}); } };
document.addEventListener('visibilitychange', () => { if (A.el) document.hidden ? A.el.pause() : A.music && A.el.play().catch(() => {}); });
})(globalThis);
