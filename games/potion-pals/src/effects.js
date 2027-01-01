(() => {
  'use strict';
  const { spells, draw } = globalThis.PotionPals;
  const glitter = ['#ffef64', '#ffffff', '#fff6ba'];
  const confetti = ['#ffdb19', '#75fac2', '#ff6494', '#fffacb', '#41d7ff', '#f3a6ff'];
  const sparks = {
    blue:'#31ccff', pink:'#ff61a1', gold:'#ffde33', cat:'#9dff66', bunny:'#9dff66', bear:'#9dff66',
    turn:'#ff9349', bye:'#9ff9ff', twin:'#8fffdc', flip:'#ff87eb', wheel:'#ffffde', sun:'#ffd06b', morph:'#76ff92',
  };
  const pick = list => list[Math.floor(Math.random()*list.length)];
  const random = (min,max) => min + Math.random()*(max-min);
  const tau = Math.PI*2;

  class Effects {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.pieces = [];
      this.frame = 0;
      this.tick = this.tick.bind(this);
    }

    clear() {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      this.pieces.length = 0;
      this.ctx?.clearRect(0,0,this.w,this.h);
    }

    resize(w,h) {
      this.clear();
      this.w = w;
      this.h = h;
      this.u = Math.min(w*1.55, h);
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      this.canvas.width = Math.round(w*ratio);
      this.canvas.height = Math.round(h*ratio);
      this.ctx?.setTransform(ratio,0,0,ratio,0,0);
    }

    animate(node, keyframes, duration, delay = 0) {
      if (!node?.animate || this.reduced.matches) return;
      node.animate(keyframes,{ duration, delay, fill: 'backwards' });
    }

    add(particle) {
      if (!this.ctx || this.reduced.matches) return;
      this.pieces.push({ t: performance.now(), angle: random(-.4,.4), spin: random(-.8,.8), ...particle });
      if (!this.frame) this.frame = requestAnimationFrame(this.tick);
    }

    tick(now) {
      const c = this.ctx;
      c.clearRect(0,0,this.w,this.h);
      this.pieces = this.pieces.filter(p => {
        const t = (now-p.t) / 1000, f = t/p.life;
        if (f>1) return false;
        if (t<0) return true;
        if (p.type === 'comet') {
          const x = p.x + (p.end.x-p.x)*f;
          const y = p.y + (p.end.y-p.y)*f - this.u*.09*4*f*(1-f);
          const tail = .67 + .33*Math.sin(f*Math.PI);
          c.save();
          c.shadowColor = p.colour;
          c.shadowBlur = 12;
          c.globalAlpha = (1-f*.4)*tail;
          c.fillStyle = p.colour;
          c.beginPath(); c.arc(x,y,p.r*tail,0,tau); c.fill();
          c.fillStyle = '#fffcec';
          c.beginPath(); c.arc(x,y,p.r*tail*.62,0,tau); c.fill();
          c.restore();
        } else {
          const x = p.x + p.vx*t;
          const y = p.y + p.vy*t + p.gravity*t*t*.5;
          const scale = p.r * Math.min(1,(1-f)*3);
          c.save();
          c.translate(x,y);
          c.rotate(p.angle + p.spin*t);
          c.scale(scale,scale);
          c.globalAlpha = Math.min(1,(1-f)*3.2);
          c.fillStyle = p.colour;
          c.beginPath();
          switch (p.type) {
            case 'heart':
              c.moveTo(0,.94);
              c.bezierCurveTo(-2.25,-.47,-.58,-1.64,0,-.64);
              c.bezierCurveTo(.58,-1.64,2.25,-.47,0,.94);
              c.strokeStyle = '#fff1df';
              c.lineWidth = .18;
              c.stroke();
              break;
            case 'spark':
              for (let i=0; i<8; i++) {
                const r = i%2 ? .31 : 1.21;
                c.lineTo(r*Math.sin(tau*i/8),r*Math.cos(tau*i/8));
              }
              c.closePath();
              break;
            case 'bubble':
              c.arc(0,0,.9,0,tau);
              c.globalAlpha *= .62;
              c.strokeStyle = '#ffffff';
              c.lineWidth = .18;
              c.stroke();
              break;
            case 'paper':
              c.scale(Math.cos(t*p.spin),1);
              c.rect(-.48,-.86,.96,1.72);
              break;
          }
          c.fill();
          c.restore();
        }
        return true;
      });
      this.frame = this.pieces.length ? requestAnimationFrame(this.tick) : 0;
    }

    stream(x, y, end, colour) {
      for (let i=0;i<8;i++) this.add({
        type:'comet', t:performance.now()+i*10, r:this.u*(.016-i*.00145),
        x,y,end,colour,life:.204,
      });
    }

    sprinkle(x,y,count,colour,heart=false) {
      const { u } = this;
      for (let i=0; i<count; i++) {
        const angle = random(-Math.PI,Math.PI);
        const r = u*random(.064,.268);
        this.add({
          type:heart ? 'heart' : i%3===1 ? 'bubble' : 'spark',
          t:performance.now()+random(0,115),
          x, y, vx:Math.cos(angle)*r, vy:Math.sin(angle)*r - u*(heart ? .22 : .106),
          gravity:u*(heart ? .185 : .42), life:random(.43,.89),
          r:u*(heart?random(.011,.028):random(.005,.017)),
          colour:heart ? pick(['#ff797c','#ff6ea0','#fa436e']) : i%2 ? colour : pick(glitter),
        });
      }
    }

    celebration() {
      const { w,h,u } = this;
      for (let i=0; i<98; i++) {
        const side = i%2 ? -1 : 1;
        this.add({
          type:i%4===0?'spark':'paper',
          t:performance.now()+random(0,337),r:random(.005,.014)*u,
          x:side<0?w*.981:w*.019,y:h*.795,vx:side*w*random(.06,.635),vy:-h*random(.62,1.68),
          gravity:h*1.878,spin:random(-11,11),life:random(1.22,1.97),colour:pick(confetti),
        });
      }
    }

    hopSticker(id, target) {
      this.animate(document.querySelector('#art-'+id+' .control'),[
        { transform:'rotate(0)' },
        { transform:'translateY(-8px) rotate(-9deg)' },
        { transform:'rotate(6deg)' },
        { transform:'rotate(0)' },
      ],380);
      this.sprinkle(target.x,target.y,6,'#ff8aa4',true);
    }

    launch(id, g, start) {
      const spell = spells[id];
      const pose = {
        turn:'translateY(7px) scale(1.05,.78)',
        bye:'translateY(-23px) rotate(7deg)',
        twin:'translateY(-6px) scale(.83,1.08)',
        trade:'rotate(23deg) scale(1.09)',
        fuse:'translateY(-13px) rotate(14deg)',
      }[id] || (spell.family==='wand' ? 'rotate(18deg)' : 'translateY(-14px) rotate(-14deg)');
      this.animate(document.querySelector('#art-'+id+' .control'),[
        { transform:'none' },{ transform:pose, offset:.45 },{ transform:'none' },
      ],230);

      const targets = g.pals.slice(0,spell.reach);
      for (const [i,p] of targets.entries()) {
        const colour=sparks[id] || draw.tone[targets[id==='trade' ? 1-i : 0].code[0]];
        this.stream(start.x,start.y,{ x:p.x,y:p.y-p.size*.39 },colour);
      }
    }

    land(event,before,after) {
      const {spell,type} = event;
      const win = type==='win';
      for(const [i,p] of after.pals.entries()) {
        const j=globalThis.PotionPals.beforeIndex(spell,i,after.pals.length,type==='undo');
        const old=before.pals[j];
        if(!win && p.code===old.code && p.x===old.x && p.y===old.y) continue;
        this.sprinkle(p.x,p.y-.358*p.size,after.pals.length===1?24:13,draw.tone[p.code[0]]);
      }
      const shift = before.wish.x - after.wish.x;
      if (shift) this.animate(document.querySelector('#art-wish .control'),
        [{transform:'translateX('+shift+'px)'},{transform:'translateX(0)'}],360);
      if (type==='light') {
        const {x,y}=globalThis.PotionPals.lantern(after,event.lit);
        this.sprinkle(x,y,21,'#fff13a');
      }
      if (win) this.celebration();
    }
  }
  globalThis.PotionPals.Effects = Effects;
})();
