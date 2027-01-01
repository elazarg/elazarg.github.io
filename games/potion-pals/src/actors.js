// Articulated resting poses and four separately painted action cels per pal.
// Every motion is expressed relative to planted feet. A moving pal travels
// in stage coordinates, independent of its size in the destination lineup.
(() => {
  'use strict';
  const game = globalThis.PotionPals;
  const { at, image, ellipse, circle, line } = game.draw;
  const { animals, colours } = game;

  // Pivot and silhouette in source pixels. The moving layer overlaps the
  // torso at its joint, so there is no cut through a face when it rotates.
  const joints = {
    r: [
      [130,149, 'M5 0H190V117Q161 116 149 147Q113 151 79 178H5Z'],
      [251,151, 'M194 0H379V181H306Q267 155 222 144Q214 125 194 119Z'],
    ],
    c: [[398,484, 'M391 336Q418 309 457 306L498 269H580V574H373Q406 519 407 456Q397 407 391 392Z']],
    b: [[383,348, 'M366 332Q408 315 419 276Q435 235 491 232L496 206H579V423H416Q392 367 366 332Z']],
  };

  function jointLayers(code,i,img,profile) {
    const [c,a] = code;
    const scale = a==='r' ? 1 : 2/3;
    const origin = 'translate(-192 '+(profile.pad-profile.h)+') scale('+scale+')';
    const pieces = joints[a];
    const holePath = pieces.map(part=>part[2]).join('');
    const clip = (name,d) => '<clipPath id="'+name+'"><path clip-rule="evenodd" transform="'+origin+'" d="'+d+'"/></clipPath>';
    const name = 'torso-'+i;
    let defs = clip(name,'M-4 -4H584V584H-4Z'+holePath);
    let under = '', limbs = '';
    if (a==='b') {
      // Fur at the shoulder, behind the waving paw.
      under = ellipse(88,-179,34,38,'url(#fur-'+c+')');
    }
    pieces.forEach(([x,y,d],j) => {
      const key = 'joint-'+i+'-'+j;
      defs += clip('cut-'+key,d);
      const px = x*scale-192, py = y*scale+profile.pad-profile.h;
      limbs += at(px,py,'<g id="'+key+'">'+at(-px,-py,
        '<g clip-path="url(#cut-'+key+')">'+img+'</g>')+'</g>');
    });
    const body = '<g clip-path="url(#'+name+')">'+img+'</g>';
    return '<defs>'+defs+'</defs>'+under+(a==='b' ? body+limbs : limbs+body);
  }

  function livePal(code,i,profile,img,badge) {
    const [c,a] = code;
    const { mid,spacing,eyesY,lid } = profile;
    const eyes = make => [-1,1].map(dir=>at(mid+dir*spacing,eyesY-(a==='b'?dir*3.5:0),make())).join('');
    const blink = eyes(()=>circle(0,0,lid,'url(#fur-'+c+')') + line('M-17 4Q0 -14 17 4','#451b32',7));
    const pupil = eyes(()=>at(0,0,
      ellipse(0,0,21,22,'url(#iris)')+circle(7,-8,6.4,'#fff')+circle(-8,-3,2,'#ffdfec'),
      lid/34));
    const rest = jointLayers(code,i,img,profile) + badge +
      '<g id="eyes-'+i+'">'+pupil+'</g><g opacity="0" id="blink-'+i+'">'+blink+'</g>';
    const col = Object.keys(colours).indexOf(c);
    const stride = '<svg x="-192" y="-370" width="384" height="384" overflow="hidden" viewBox="0 0 384 384">' +
      '<g id="strip-'+i+'">'+image('motion-'+animals[a],576-384*col,768,1152,1536)+'</g></svg>';
    return '<g id="actor-'+i+'"><g id="rest-'+i+'">'+rest+'</g>' +
      '<g id="stride-'+i+'" display="none">'+stride+'</g></g>';
  }

  const clamp = v => Math.max(0,Math.min(1,v));
  const mix = (a,b,t) => a + (b-a)*t;
  const smooth = t => (3-2*t)*t*t;
  const arc = t => 4*t*(1-t);
  const near = (v,mid,width) => Math.max(0,1-Math.abs(v-mid)/width);
  const round = v => Math.round(100*v)/100;
  const turn = angle => 'rotate('+round(angle)+')';
  const move = (x,y) => 'translate('+round(x)+' '+round(y)+')';
  const scale = (x,y=x) => 'scale('+round(x)+' '+round(y)+')';

  function beforeIndex(id,i,n,undo) {
    if (id==='turn') return (i+(undo ? n-1 : 1))%n;
    if (id==='twin') return undo ? i+1 : Math.max(0,i-1);
    if (id==='bye' || id==='fuse') return undo ? Math.max(0,i-1) : i+1;
    return i;
  }

  function mirrorAt(g,t) {
    const a=g.pals[0];
    const size=a.size*(.472+.151*t);
    const gap=g.pals.length===1 ? .24 : .086;
    const x=Math.min(g.w-size*.506,a.x+a.size*(.383+gap*t));
    return {x,y:a.y-a.size*(.337+.14*t),size};
  }

  // Time is in seconds throughout this sampler. The same function drives
  // the live game, the frame-by-frame previews and motion regression tests.
  function poseAt(g,i,t,scene,look,pet) {
    const p = g.pals[i], n = g.pals.length, a = p.code[1];
    const beat = t + i*1.411 + (a==='c'?0:a==='r' ? .65 : 1.6);
    const wave = Math.sin(beat*2.8);
    const quick = Math.sin(beat*17);
    const attentive = look ? clamp(1-(t-look.t-1.8)*1.7) : 0;
    const localX = (look?.x ?? p.x)-p.x;
    const localY = (look?.y ?? p.y)-p.y+p.size*.5;
    let gazeX = mix(Math.sin(beat*1.37)*1.8,3.7*Math.tanh(localX/(p.size*.53)),attentive);
    let gazeY = mix(wave,3.3*Math.tanh(localY/(p.size*.53)),attentive);
    const blinkPeriod = [4.2,5.37,3.84][i];
    let blink = clamp(near(beat%blinkPeriod,2.65,.092)*2.7);
    const twitch = near(beat%3.37,1.45,.42);
    let angle = Math.sin(beat*1.7)*.91 + gazeX*.33;
    let joint = a==='c' ? 8*Math.sin(beat*2.95)+3*Math.sin(beat*5.75) :
      a==='b' ? (9+5*quick)*near(beat%4.15,1.22,.85)*Math.cos(beat*11.7)+1.76*wave :
        -2.45*wave+14*twitch*quick;
    let otherJoint = 2*wave + 13*near((beat+.15)%3.37,1.45,.36)*Math.sin((beat+.15)*17);
    let x=p.x, y=p.y, factor=1, alpha=1, cel=-1, facing=1, lift=0;
    let spring = 0, bounce = 0;
    const time = t - scene.start;
    const before = scene.before;
    const leap = (elapsed,duration,oldX,oldY,oldSize,apex,useCels=true,depth=0) => {
      if (elapsed>=duration) return;
      const f = clamp(elapsed/duration);
      const flight = clamp((f-.14)/.69);
      const progress = depth>0 ? smooth(smooth(flight)) : .17*flight + .83*smooth(flight);
      x = mix(oldX,p.x,progress);
      y = mix(oldY,p.y,flight);
      factor = mix(oldSize/p.size,1,progress);
      facing = oldX>p.x ? -1 : 1;
      lift = apex*arc(flight);
      if (depth) {
        // On a turn the spring carries the leader upstage. The rest of the
        // line ducks and scampers across the near edge of the stump.
        factor *= 1 - (depth>0 ? .166 : .082)*arc(flight);
        if (depth<0) y += p.size*.144*arc(flight);
      }
      angle = (1-2*flight)*arc(flight)*-12*facing;
      if (useCels) {
        cel = f<.18 ? 0 : f<.606 ? 1 : f<.826 ? 2 : f<.928 ? 0 : -1;
        if (cel!==-1) factor *= (a==='c' ? [1.02,1.138,1.037] : a==='r' ? [1.09,1.126,1.04] : [1,.994,.986])[cel];
      }
      spring = near(f,.098,.097)*.6 + near(f,.86,.068);
      bounce = near(f,.936,.071)*p.size*.035;
    };

    if (scene.type==='enter') {
      const delay = (n-1-i)*.122;
      const distance = p.size*(n>1 ? .707 : scene.intro ? .74 : 1.44);
      const dt = time-delay;
      leap(dt,.66,p.x-distance,p.y+p.size*.057,p.size*.914,p.size*.253);
      if (!scene.intro && dt<.099) alpha = clamp(dt/.099);
    } else if (scene.type==='land' && before) {
      const id=scene.id, undo=scene.undo;
      const j=beforeIndex(id,i,n,undo);
      const reflection=id==='twin' && !undo && i===1;
      const mirror=reflection && mirrorAt(before,1);
      const old=reflection ? {x:mirror.x,y:mirror.y+mirror.size*.182,size:mirror.size*.427} : before.pals[j];
      const long=id==='turn' && (undo?i===0:j===0);
      const walking = Math.abs(old.x-p.x)>p.size*.18;
      const fresh = undo && (id==='bye'||id==='fuse') && i===0;
      if (long || walking || old.y!==p.y || old.code!==p.code || old.size!==p.size || fresh) {
        const dt = time-(long ? 0 : id==='turn' ? .092 : i*.043);
        const height = long ? Math.min(g.h*.242,p.size*(n===2 ? .781 : .971)) :
          p.size*(id==='turn' ? .052 : walking ? .184 : .129);
        leap(dt,long ? .69 : .476,old.x,old.y,old.size,height,walking || long || reflection,
          id==='turn' ? (long ? 1 : -1) : 0);
        if (fresh && dt<.26) {
          factor *= .39+.61*smooth(clamp(dt/.26));
          alpha *= clamp(dt/.082);
        }
        if (!walking && dt<.38) {
          blink=near(dt,.23,.13);
          joint += 7*Math.sin(dt*17);
        }
      }
    } else if (scene.type==='anticipate') {
      if (i<game.spells[scene.id].reach) {
        const d=clamp(time/.24);
        angle = (i%2===0?-1:1)*d*4.3;
        spring = Math.sin(d*Math.PI*.66)*.56;
        if (i===0 && (scene.id==='bye' || scene.id==='fuse')) {
          const rise=scene.id==='fuse' ? smooth(clamp((time-.268)/.222)) : smooth(clamp(time/.355));
          lift=p.size*rise*.285;
          factor=1-.731*rise;
          if (rise>.36) cel=3;
        }
      }
    }

    const contact = t - (pet?.start ?? -50);
    const celebrate = scene.win && time>.62 ? (time-.62-i*.145)%4.87 : 100;
    const cheer = contact>=0 && contact<.74 && !pet?.returning ? contact : celebrate;
    if (cheer>=0 && cheer<.74) {
      const f=cheer/.74;
      const flight=clamp((f-.16)/.61);
      lift=p.size*(contact<.74 ? .211 : .173)*arc(flight);
      angle = Math.sin(f*2*Math.PI)*(i%2 ? -7 : 7);
      cel = f>.13 && f<.829 ? 3 : -1;
      if(cel===3) factor*=a==='r'?1.14:1.04;
      spring=near(f,.091,.092)+near(f,.82,.09);
      bounce=near(f,.925,.065)*p.size*.035;
    }
    if (pet?.drag || (pet?.returning && contact<.302)) {
      const dist=pet.drag || pet.returning;
      const f=pet.drag ? 0 : smooth(contact/.302);
      const dx=dist.x*(1-f), dy=dist.y*(1-f);
      x=p.x+dx; y=p.y+dy;
      angle=Math.min(13,Math.max(-13,dx*.09));
      cel=pet.drag || f<.64 ? 3 : 0;
      factor=.78+.22*f;
      alpha=1; facing=1; spring=0; lift=p.size*.212*arc(f); bounce=0;
      if (pet.drag) lift=Math.min(.12*p.size,Math.hypot(dx,dy)*.29);
    }
    const press = g.leading && i===0 ? spring*p.size*.034 : 0;
    y += press-lift-bounce;
    const shadow = clamp(1-lift/(p.size*.86));
    return {x,y,factor,cel,facing,angle,alpha,press,shadow,gazeX,gazeY,blink,joint,otherJoint,
      breath:1+wave*.009-spring*.048};
  }

  // Small attribute changes keep decoded art and pointer targets stable.
  function applyPose(g,i,p,write) {
    const base = g.pals[i], unit = 384/base.size;
    const set = (node,attr,value)=>write(node+'-'+i,attr,String(value));
    set('actor','transform',move((p.x-base.x)*unit,(p.y-base.y)*unit)+turn(p.angle)+scale(p.factor));
    set('actor','opacity',round(p.alpha));
    set('rest','display',p.cel===-1?'inline':'none');
    set('stride','display',p.cel===-1?'none':'inline');
    if(p.cel===-1) {
      set('rest','transform','scale(1 '+p.breath.toFixed(4)+')');
      set('eyes','transform',move(p.gazeX,p.gazeY));
      set('blink','opacity',round(p.blink));
      write('joint-'+i+'-0','transform',turn(p.joint));
      if(base.code[1]==='r') write('joint-'+i+'-1','transform',turn(p.otherJoint));
    } else {
      set('stride','transform',scale(p.facing,1));
      set('strip','transform',move(0,-384*p.cel));
    }
    set('shadow','transform',move(p.x-base.x,p.press)+scale(.48+p.shadow*.52));
    set('shadow','opacity',round(p.shadow*p.alpha));
    if (i===0 && g.leading) write('spring-board','transform','scale(1 '+(1-p.press/(base.size*.188)).toFixed(3)+')');
  }
  Object.assign(game,{livePal,poseAt,applyPose,beforeIndex,mirrorAt});
})();
