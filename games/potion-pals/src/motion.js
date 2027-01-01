// Motion is a view of committed state. Skipping an animation, pressing Undo,
// or trying an object in the preview cannot add or remove any moves.
(() => {
  'use strict';
  const game=globalThis.PotionPals;
  const { spells,draw,poseAt,applyPose }=game;
  const { at,line,path,ellipse,circle,image,glint,marks,tone,item }=draw;
  const clamp=t=>Math.min(1,Math.max(0,t));
  const mix=(a,b,t)=>a+(b-a)*t;
  const arc=t=>4*t*(1-t);
  const smooth=t=>t*t*(3-2*t);
  const time=()=>performance.now()/1000;
  const stamp=(c,x,y,size)=>at(x,y,path(marks[c],tone[c],'#fff8df',9)+line(marks[c],'#973f32',2.5),size/100);

  function chest(p) {
    const shape=draw.sprites[p.code[1]];
    return {x:p.x+shape.mid*p.size/384,y:p.y+shape.badgeY*p.size/384};
  }

  // A short path is traced twice, first as a dark edge so that the colours
  // of the exchange remain legible on a bright coat, then as a dotted line.
  function crossing(from,to,dy,t,colour,size,tip) {
    const x=mix(from.x,to.x,t), y=mix(from.y,to.y,t)-dy*arc(t);
    const qx=(from.x+to.x)/2, qy=(from.y+to.y)/2-dy*2;
    const d='M'+from.x+' '+from.y+'Q'+qx+' '+qy+' '+to.x+' '+to.y;
    const angle=Math.atan2(to.y-qy,to.x-qx)*180/Math.PI;
    let out='<g opacity=".93">'+line(d,'#633714',size*.24)+line(d,'#fff7ce',size*.163)+
      '<path d="'+d+'" stroke="'+colour+'" stroke-dasharray="'+size*.12+' '+size*.16+'" fill="none" stroke-width="'+size*.104+'" stroke-linecap="round"/>'+
      at(to.x,to.y,path('M-36 -30L22 0L-36 30L-21 0Z',colour,'#fff9d8',6),size/100,angle)+'</g>';
    return out + (tip ? tip(x,y) : '');
  }

  function cue(g,id,progress,preview=false) {
    const [a,b]=g.pals;
    const from=chest(a);
    const to=b && chest(b);
    const last=g.pals.at(-1);
    const t=smooth(clamp(progress));
    const r=a.size;
    const size=Math.min(g.u*.067,r*.258);
    const pulse=Math.sin(t*Math.PI);
    const chosen=g.pals.slice(0,spells[id].reach);
    let art='';
    for(const p of chosen) {
      const height=draw.palHeight(p.code)*r;
      const y=p.y-height*.504;
      art+=ellipse(p.x,y,r*.587,height*.604,'url(#aura)',.143+pulse*.092);
      for (const sign of [-1,1]) {
        const x=p.x+sign*r*.39;
        art+=glint(x,y-height*.31-size*.22*pulse,size*(.67+.275*pulse),'#fffbbb',sign*.363);
      }
    }
    if(id==='trade') {
      art+=crossing(from,to,r*.469,t,tone[a.code[0]],size,(x,y)=>stamp(a.code[0],x,y,size*1.24));
      art+=crossing(to,from,-r*.136,t,tone[b.code[0]],size,(x,y)=>stamp(b.code[0],x,y,size*1.24));
    } else if(id==='fuse') {
      art+=crossing(from,to,r*.286,t,tone[a.code[0]],size,(x,y)=>
        stamp(a.code[0],x,y,size)+at(x,y,item(id,-size*1.03,size,2.58*size,[a.code],false),1,168+20*pulse));
      if (progress>.58) {
        const f=smooth(clamp((progress-.58)/.42));
        const d=r*(preview ? .477 : .622);
        const x=a.x-(preview ? r*.414 : 0);
        const y=a.y-r*(.322+.224*f);
        art+=at(x,y,draw.ride(preview?a.code:null,0,0,d),f);
      }
    } else if(id==='turn') {
      const target={x:last.x, y:last.y-r*.156};
      const h=Math.min(r*.941,g.h*.241);
      art+=crossing({x:a.x,y:a.y-r*.09},target,h,t,'#ff9a11',size*1.375,
        preview ? (x,y)=>glint(x,y,size,'#fff98d') : null);
    } else if(id==='twin') {
      const {x,y,size}=game.mirrorAt(g,t);
      art+=at(x,y,item('twin',0,0,size,[a.code]),1,-12+12*t);
      art+=glint(x-r*.164,y-r*.073,r*.17);
    } else if(id==='bye') {
      if (preview) {
        const x=a.x+r*(.448+.04*pulse),y=a.y-r*(.283+.653*t);
        art+=at(x,y,draw.ride(a.code,0,0,r*.442),1,6*pulse);
      } else {
        const x=a.x+r*.493*(1-t),y=a.y-r*(.889-t*.343);
        art+=at(x,y,image('tool-balloon',0,0,r*.622),.69+.31*t,-8+8*t);
      }
    } else if (spells[id].family==='wand') {
      const after=game.cast(g.pals.map(p=>p.code),id);
      for (const [i,p] of chosen.entries()) {
        const base=chest(p);
        if (after[i]===p.code) continue;
        const phase=smooth(clamp(progress*1.38-i*.179));
        const x=base.x+(1-phase)*r*.314;
        const y=base.y-r*.07*arc(phase);
        art+=glint(x,y,size*1.675,'#fff387');
        art+=id==='morph' ?
          at(x,y,circle(0,0,48,'#35a64c')+draw.icon(game.animals[after[i][1]],0,0,76),size/100) :
          stamp(after[i][0],x,y,size*1.025);
      }
      const x=mix(a.x-r*.25,last.x+r*.09,t);
      const y=last.y-r*(.754+.333*arc(t));
      art+=at(x,y,item(id,-size*.67,size*.72,size*3.01),1,22-29*t);
    } else {
      // Tip the real bottle beside the ear. Its mark rolls down the same
      // side into the pal's bib, away from the eyes and muzzle.
      const side=a.x-r*.447<size*2.18 ? 1 : -1;
      const x=a.x+side*r*.447;
      const y=a.y-r*.777;
      const tilt=-side*(98+34*Math.sin(t*Math.PI*.73));
      art+=at(x+side*size*.65,y-size*.89,item(id,0,0,2.73*size),1,tilt);
      const dx=mix(x,from.x,t**4);
      const dy=mix(y,from.y,t);
      if(spells[id].asset!=='flask-green') art+=stamp(id[0],dx,dy,size*1.05);
      else art+=at(dx,dy,circle(0,0,49,'#35a64c')+draw.icon(id,0,0,81),size/100);
    }
    return art;
  }

  // The departing pal stays recognisable in the balloon on both exit moves.
  function departure(g,t) {
    const p=g.pals[0];
    const f=clamp(t/1.175);
    const size=p.size*(.622-.266*f);
    const x=p.x+size*Math.sin(f*7)*.147 - g.w*.067*f;
    const y=p.y-p.size*.32-(p.y+p.size*.282)*f*f;
    return at(x,y,draw.ride(p.code,0,-size*.364,size),
      1,Math.sin(f*7)*5,'opacity="'+clamp(1.72-1.8*f)+'"');
  }

  function lightFlight(g,i,t) {
    const lamp=game.lantern(g,i);
    const f=clamp((t-.09)/.979);
    const spot=u=>{
      const v=smooth(u);
      const x=mix(g.actor.x,lamp.x,v)+arc(u)*g.u*(g.tall?.109:.039);
      const y=mix(g.actor.y-g.actor.size*.29,lamp.y,v)-arc(u)*g.u*(g.tall?.034:.304);
      return {x,y};
    };
    const {x,y}=spot(f);
    const size=lamp.size+arc(f)*g.u*.092;
    const opacity=clamp(f*8)*clamp((1.216-t)*7);
    let art='';
    for(let j=1;j<9;j++) {
      const u=f-j*.023;
      if(u<0) break;
      const p=spot(u);
      art+=circle(p.x,p.y,size*.26,'url(#aura)',.759)+circle(p.x,p.y,size*(.041-j*.0037),'#fffaaf');
    }
    art+=at(x,y,circle(0,0,size*.83,'url(#aura)')+draw.firefly(0,0,size,true),1,14*Math.sin(f*13));
    return '<g opacity="'+opacity+'">'+art+'</g>';
  }

  function duration(id) {
    return {trade:485,fuse:490,twin:368,turn:236,bye:355}[id] || (spells[id].family==='wand'?332:261);
  }

  function effectAt(g,scene,t,peek) {
    const dt=t-scene.start;
    if(peek) return cue(g,peek.id,clamp((t-peek.start)%1.8/1.23),true);
    if(scene.type==='anticipate') return cue(g,scene.id,dt*1000/duration(scene.id));
    if(scene.type!=='land' || scene.undo || dt>=1.22) return '';
    let art=['bye','fuse'].includes(scene.id) ? departure(scene.before,dt) : '';
    if (scene.id==='twin' && dt<.309) {
      const {x,y,size}=game.mirrorAt(scene.before,1);
      art+=at(x,y,glint(0,-size*.112,size,'#fffaff'),1,0,'opacity="'+(1-dt/.309)+'"');
    }
    if (scene.lit!=null) art+=lightFlight(g,scene.lit,dt);
    return art;
  }

  class Motion {
    constructor(reduced) {
      this.reduced=reduced;
      this.frame=0;
      this.tick=this.tick.bind(this);
      this.write=this.write.bind(this);
      this.reduced.addEventListener?.('change',()=>{
        if(this.reduced.matches) this.still();
        else if(this.g) this.start({type:'rest'});
      });
    }
    mount(g,s) {
      cancelAnimationFrame(this.frame);
      this.frame=0;
      const entering=this.level!==s.level;
      const intro=!this.level;
      if (!s.panel) this.level=s.level;
      this.g=s.panel?null:g;
      this.nodes=new Map();
      this.values=new Map();
      this.pets=[];
      this.peek=null;
      this.last=-1;
      this.layer=document.getElementById('trick');
      this.start({type:entering?'enter':'rest',intro,win:!!s.won});
    }
    start(event) {
      this.scene={...event,start:time()};
      if(this.g && !this.reduced.matches) {
        this.sample(this.scene.start);
        if(!this.frame) this.frame=requestAnimationFrame(this.tick);
      }
    }
    still() {
      cancelAnimationFrame(this.frame);
      this.frame=0;
      if(!this.g) return;
      this.g.pals.forEach((p,i)=> {
        applyPose(this.g,i,{x:p.x,y:p.y,angle:0,factor:1,alpha:1,blink:0,gazeX:0,gazeY:0,press:0,
          joint:0,otherJoint:0,cel:-1,shadow:1,breath:1},this.write);
      });
      this.effect('');
    }
    write(id,key,value) {
      const k=id+'_'+key;
      if(this.values.get(k)===value) return;
      this.values.set(k,value);
      if(!this.nodes.has(id)) this.nodes.set(id,document.getElementById(id));
      this.nodes.get(id)?.setAttribute(key,value);
    }
    effect(svg) {
      if(this.lastArt===svg && this.lastLayer===this.layer) return;
      this.lastArt=svg;
      this.lastLayer=this.layer;
      if(this.layer) this.layer.innerHTML=svg;
    }
    follow(x,y) { this.look={x,y,t:time()}; }
    pet(i) { this.pets[i]={start:time()}; }
    drag(i,x,y) {
      this.pets[i]={drag:{x,y},start:time()};
      if(this.reduced.matches) this.write('actor-'+i,'transform','translate('+x*384/this.g.pals[i].size+' '+y*384/this.g.pals[i].size+')');
    }
    release(i) {
      const drag=this.pets[i]?.drag;
      this.pets[i]=drag ? { returning:drag, start:time() } : null;
      if(this.reduced.matches) this.write('actor-'+i,'transform','');
    }
    preview(id) {
      this.peek=id ? {id,start:time()} : null;
      if(!id) this.effect('');
      else if(this.g) this.effect(cue(this.g,id,.5,true));
    }
    tick(ms) {
      this.frame=0;
      if(!this.g || this.reduced.matches) return;
      // Prefer full frame rate for jumps. Idle movements are gentle and
      // benefit from slower sampling on a small battery-powered device.
      const active=this.peek || ms/1000-this.scene.start<1.6 ||
        this.pets.some(p=>p && ms/1000-p.start<1);
      if(ms-this.last>=(active?12:32)) {
        this.last=ms;
        this.sample(ms/1000);
      }
      this.frame=requestAnimationFrame(this.tick);
    }
    sample(t) {
      const g=this.g;
      for(let i=0;i<g.pals.length;i++) {
        applyPose(g,i,poseAt(g,i,t,this.scene,this.look,this.pets[i]),this.write);
      }
      this.effect(effectAt(g,this.scene,t,this.peek));
    }
  }
  Object.assign(game,{ Motion,cue,departure,duration,lightFlight,effectAt });
})();
