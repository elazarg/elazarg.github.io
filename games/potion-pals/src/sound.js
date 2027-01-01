// Gesture feedback. These short, freely sliding resonances and filtered noise
// bursts are created in response to touch, without an audio file or network.
(() => {
  'use strict';
  class Sounds {
    constructor() {
      this.context = null;
    }

    enable(on) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      try {
        if (!on && !this.context) return;
        if (!this.context) {
          const ctx = this.context = new Context();
          this.gain = ctx.createGain();
          this.gain.connect(ctx.destination);
          this.noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate*.7), ctx.sampleRate);
          const samples = this.noise.getChannelData(0);
          for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2-1;
        }
        const ctx = this.context;
        this.gain.gain.setTargetAtTime(on ? .37 : 0, ctx.currentTime, .012);
        if (on && ctx.state === 'suspended') ctx.resume().catch(() => {});
        this.on = on;
      } catch {
        this.on = false;
      }
    }

    wave(start, end, duration, volume, delay = 0, noise = false) {
      const ctx = this.context;
      const t = ctx.currentTime + delay;
      const unit = noise ? ctx.createBufferSource() : ctx.createOscillator();
      const envelope = ctx.createGain();
      let tone = unit;
      if (noise) {
        unit.buffer = this.noise;
        tone = ctx.createBiquadFilter();
        tone.type = 'bandpass';
        tone.Q.value = 1.25;
        unit.connect(tone);
      }
      tone.frequency.setValueAtTime(start, t);
      tone.frequency.exponentialRampToValueAtTime(end, t+duration);
      envelope.gain.setValueAtTime(.0001,t);
      envelope.gain.exponentialRampToValueAtTime(volume,t+Math.min(.012,duration*.15));
      envelope.gain.exponentialRampToValueAtTime(.0001,t+duration);
      tone.connect(envelope);
      envelope.connect(this.gain);
      unit.start(t);
      unit.stop(t+duration+.006);
    }

    trick(id) {
      const family = globalThis.PotionPals.spells[id].family;
      this.play(family==='potion' ? 'bottle' : family==='wand' ? 'wand' : id);
    }

    play(event) {
      if (!this.on || !this.context || this.context.state === 'closed') return;
      const jitter = () => .82 + Math.random()*.36;
      const pop = (p, v, t) => this.wave(p, p*2.78, .152, v, t);
      switch (event) {
        case 'turn':
          this.wave(197,88,.148,.49);
          this.wave(107,1076,.28,.49,.168);
          this.wave(407,1590,.31,.33,.231,true);
          this.wave(306,102,.129,.29,.691);
          break;
        case 'trade':
          this.wave(1820,307,.39,.63,0,true);
          this.wave(293,2210,.435,.61,.126,true);
          pop(482*jitter(),.32,.358);
          pop(672*jitter(),.29,.395);
          break;
        case 'fuse':
          this.wave(482,2500,.33,.71,0,true);
          this.wave(1947,729,.21,.37,.142,true);
          pop(281*jitter(),.34,.314);
          this.wave(451,1675,.64,.31,.376,true);
          break;
        case 'bye':
          this.wave(1056,167,.18,.26);
          this.wave(364,2377,.656,.47,.095,true);
          this.wave(572,1306,.487,.142,.205);
          break;
        case 'twin':
          for (const delay of [0,.173]) {
            this.wave(980,1785,.211,.207,delay);
            this.wave(2730,2350,.253,.081,delay);
            pop(526,.15,delay+.122);
          }
          break;
        case 'wand':
          this.wave(467,3168,.488,.57,0,true);
          for(let i=0;i<5;i++) this.wave(1910*jitter(),3180,.192,.095,i*.057);
          break;
        case 'light':
          this.wave(240,1793,.63,.436,0,true);
          this.wave(580,1548,.72,.161,.155);
          this.wave(1966,2493,.32,.126,.631);
          pop(829,.153,.801);
          break;
        case 'bottle':
          this.wave(1060,430,.15,.45,0,true);
          this.wave(540*jitter(),95,.105,.56);
          pop(322*jitter(),.39,.062);
          pop(566*jitter(),.24,.131);
          break;
        case 'pet':
          this.wave(432*jitter(),1480,.135,.26);
          this.wave(1060,628*jitter(),.18,.22,.085);
          this.wave(1380,500,.088,.23,.22,true);
          break;
        case 'win':
          this.wave(3400,520,.56,.32,0,true);
          for (let i=0;i<12;i++) pop((420+i*58)*jitter(), .168*jitter(), i*.044*jitter());
          this.wave(1081,1510,.32,.15,.51);
          this.wave(2172,3000,.36,.05,.51);
          break;
        case 'hint':
          pop(740*jitter(),.24,0);
          pop(975*jitter(),.18,.096);
          break;
        case 'undo':
          this.wave(188,1700,.25,.55,0,true);
          this.wave(1050,166,.255,.33);
          break;
        case 'same':
          pop(156*jitter(),.32,0);
          break;
        default:
          this.wave(356,127,.074,.38);
          this.wave(1380,608,.065,.37,0,true);
      }
    }
  }

  globalThis.PotionPals.Sounds = Sounds;
})();
