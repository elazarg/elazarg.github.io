// Fusion uses area as mass. The partial white arc on each drop is its
// share of the mass needed to release a converging wave.
const Fuse=(()=>{
'use strict';
const PI=Math.PI,TAU=2*PI,unit=94*94/100,B=344,clip=v=>Math.max(0,Math.min(1,v)),lerp=(a,b,q)=>a+(b-a)*q;
const colors=[['#fffde2','#ffe47f','#ffbf29','#ec6106','#a62d05','#fff1a2'],['#e5ffff','#95f6ff','#22bfff','#126ddf','#0d358b','#b5f7ff']];
function gradient(g,...stops){stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g}
function circle(c,x,y,r,color){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill()}
function stroke(c,color,w){c.lineWidth=w;c.strokeStyle=color;c.stroke()}
function arc(c,x,y,r,a,b,color,w){c.beginPath();c.arc(x,y,r,a,b);stroke(c,color,w)}
function star(c,x,y,r,col){
 c.beginPath();c.moveTo(x,y-1.25*r);
 for(const [xx,yy] of [[1,0],[0,1.25],[-1,0],[0,-1.25]])c.quadraticCurveTo(x,y,x+xx*r,y+yy*r);
 c.fillStyle=col;c.fill()
}
const frames=[];
function orb(k){
 if(frames[k])return frames[k];
 const b=document.createElement('canvas');b.width=b.height=480;
 const c=b.getContext('2d');c.translate(240,240);c.scale(1.5,1.5);
 const [snow,light,main,mid,deep,glow]=colors[k];
 circle(c,0,0,160,gradient(c.createRadialGradient(0,0,88,0,0,160),main+'7c',mid+'21',main+'00'));
 circle(c,0,6,103,'#020f265b');
 const base=c.createRadialGradient(-19,-25,3,0,0,101);
 for(const [i,col] of [[0,main],[.30,main],[.64,mid],[.84,deep],[.93,mid],[.985,light],[1,snow]])base.addColorStop(i,col);
 circle(c,0,0,100,base);
 c.save();c.clip();
 const ref=c.createRadialGradient(22,67,6,16,62,94);
 [snow,light,main+'ee',main+'00'].forEach((v,j)=>ref.addColorStop([0,.26,.62,1][j],v));
 c.beginPath();c.ellipse(14,54,96,55,-.19,0,TAU);c.fillStyle=ref;c.fill();
 const high=gradient(c.createLinearGradient(-30,-95,-12,30),'#fffff9ec',glow+'65',snow+'00');
 c.beginPath();c.ellipse(-17,-33,75,56,-.37,0,TAU);c.fillStyle=high;c.fill();
 c.lineCap='round';arc(c,0,0,91,.25,1.79,snow+'ad',1.65);
 arc(c,-4,-6,80,-2.67,-1.64,snow+'6e',4);
 c.beginPath();c.ellipse(-42,-56,24,9,-.62,0,TAU);c.fillStyle='#fffffbe8';c.fill();
 circle(c,-68,-26,5,'#ffffffcf');circle(c,-15,-75,3.4,'#fffffff0');
 c.beginPath();c.ellipse(33,72,17,4,-.4,0,TAU);c.fillStyle=snow+'b5';c.fill();
 for(let i=0;i<41;i++){
   const a=i*2.4,r=20+Math.sin(i*13.82)**2*69;
   circle(c,r*Math.cos(a),r*Math.sin(a),.7+.5*(i%4),snow+(i%4?'54':'ac'))
 }
 c.restore();arc(c,0,0,99,0,TAU,glow,1.2);
 return frames[k]=b
}
function paint(c,k,x,y,r,distort=0,a=0){
 const w=1.6*r;c.save();c.translate(x,y);
 if(distort){c.rotate(a);c.scale(1+distort,1/(1+distort));c.rotate(-a)}
 c.drawImage(orb(k),-w,-w,w*2,w*2);c.restore()
}
// The bridge reaches inside both circles so their edges disappear
// under the tiny arc of fluid that joins them.
function neck(c,p,q,a,b,dist){
 const s=clip(1-(dist-a-b)/32);if(!s||dist<Math.max(a,b)*.85)return;
 const [white,light,main,mid]=colors[p.k],phi=.27+.62*s;
 const x=a*Math.cos(phi),y=a*Math.sin(phi),u=dist-b*Math.cos(phi),v=b*Math.sin(phi),h=(u-x)*.28;
 if(u<=x)return;
 c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(q.y-p.y,q.x-p.x));
 c.globalAlpha*=s;
 function side(j){
  c.moveTo(x,y*j);c.bezierCurveTo(x+h,j*y*.26,u-h,j*v*.26,u,j*v);
 }
 c.beginPath();side(1);c.lineTo(u+b*.24,0);c.lineTo(u,-v);
 c.bezierCurveTo(u-h,-v*.26,x+h,-y*.26,x,-y);c.lineTo(x-a*.24,0);c.closePath();
 const g=c.createLinearGradient(x-a*.24,0,u+b*.24,0);
 for(const [t,col] of [[0,mid+'00'],[.23,mid],[.55,main],[.77,mid],[1,mid+'00']])g.addColorStop(t,col);
 c.fillStyle=g;c.fill();c.beginPath();side(1);side(-1);stroke(c,light,1.45);
 c.beginPath();side(-1);stroke(c,white+'bb',1);c.restore()
}
function create(seed,onEvent,reduced,saved){
 let s=saved?JSON.parse(JSON.stringify(saved)):{rng:seed>>>0,time:0,next:1,waiting:0,orbs:[],waves:[],won:0,merged:0};
 const grab=new Map(),effects=[],puffs=[],changes=[];
 // The same physical area always has the same value. The goal grows until
 // one drop would already have a diameter about half the width of the bowl.
 const target=()=>100+Math.min(225,25*s.won);
 const points=p=>Math.floor(.00001+p.r*p.r/unit);
 function leader(){
   let lead=null;
   for(const q of s.orbs)if(!q.hot&&(!lead||lead.r<q.r))lead=q;
   return lead
 }
 function status(){
   const p=leader(),goal=target();
   return {value:p?points(p):0,goal,color:p?.k??0}
 }
 function change(p,text,c,top=true){
    const y=p.y+(p.y>195||top?-1:1)*(.66*p.r+18);
    const f=Math.min(1,291/Math.max(.01,Math.hypot(p.x,y)));
    changes.push({x:p.x*f,y:y*f,text,c,age:0});
    if(changes.length>6)changes.shift()
 }
 // Distinct liquids evaporate at the contact line. The faster the impact,
 // the more area leaves each drop. Glancing contact is safe.
 function evaporate(a,b,v,x,y){
   if(v<46||a.burn>0||b.burn>0)return false;
   const small=Math.min(a.r*a.r,b.r*b.r);
   const loss=Math.min(small,unit*Math.ceil(small/unit*(.23+.66*clip((v-46)/630))));
   for(const p of [a,b]){
     const before=points(p),after=p.r*p.r-loss;
     p.burn=.28;p.scorch=.46;p.squeeze=-.16;p.angle=Math.atan2(y,x);
     if(after<unit*4){
       spray(p,false);
       for(const h of grab.values())if(h.obj===p.id)h.obj=null;
       s.orbs=s.orbs.filter(q=>q!==p);
       p.r=0;s.waiting=.24;
     }else p.r=Math.sqrt(after);
     const delta=before-points(p);
     if(delta)change(p,'−'+delta,'#ff9a88',p.y<(p===a?b:a).y)
   }
   onEvent('loss',(a.x+b.x)/2,(a.y+b.y)/2,Math.ceil(loss/unit));
   return true
 }
 function rand(){s.rng=(Math.imul(1664525,s.rng)+1013904223)>>>0;return s.rng/4294967296}
 let fx=2201;
 function random(){fx=(Math.imul(1664525,fx)+1013904223)>>>0;return fx/4294967296}
 function drop(x,y,r,k,vs=0){
   const d={id:s.next++,x,y,r,k,vx:-vs*x,vy:-vs*y,age:0,hot:false,pulse:5,angle:0,squeeze:0};
   s.orbs.push(d);return d;
 }
 if(!saved){
   const spin=(rand()-.5)*.36,co=Math.cos(spin),si=Math.sin(spin);
   for(const [x,y,r,k] of [[-165,-54,58,0],[11,-83,54,0],[160,28,55,0],[-142,127,52,1],[29,164,58,1],[166,-192,46,1],[-80,-225,42,1]])
    drop(x*co-y*si,x*si+y*co,r+4*rand(),k).age=2;
 }
 function replenish(){
   const drops=s.orbs,r=38+rand()*19;
   let best=-Infinity,x,y;
   const start=rand()*TAU;
   for(let i=0;i<24;i++){
    const a=start+i*TAU/24,u=(B-r-9)*Math.cos(a),v=(B-r-9)*Math.sin(a);
    let free=Infinity;
    for(const p of drops)free=Math.min(free,Math.hypot(u-p.x,v-p.y)-p.r);
    if(free>best){x=u;y=v;best=free}
   }
   const n=drops.filter(d=>d.k).length;
   const k=n<=1?1:n>=drops.length-1?0:+(rand()<.5);
   drop(x,y,r,k,.15);s.waiting=.145
 }
 function spray(p,big){
   const n=big?50:18;
   if(!reduced)for(let i=0;i<n;i++){
     const a=TAU*(random()+i)/n,d=big?80+random()*111:20+random()*46;
     effects.push({x:p.x,y:p.y,ux:Math.cos(a),uy:Math.sin(a),from:p.r*.78,d,r:1.5+random()*3.2,k:p.k,t:0,life:.28+random()*.47});
   }
 }
 function merge(a,b){
   const mass=a.r*a.r+b.r*b.r,w=b.r*b.r/mass,k=a.k;
   const p=drop(lerp(a.x,b.x,w),lerp(a.y,b.y,w),Math.sqrt(mass),k);
   p.vx=.34*lerp(a.vx,b.vx,w);p.vy=.34*lerp(a.vy,b.vy,w);
   p.angle=Math.atan2(a.y-b.y,a.x-b.x);p.pulse=0;p.squeeze=.37;
   p.join=[a,b].map(u=>({x:u.x-p.x,y:u.y-p.y,r:u.r}));
   p.hot=mass>=target()*unit;
   change(p,'+'+(points(p)-Math.max(points(a),points(b))),colors[p.k][0]);
   for(const g of grab.values())if(g.obj===a.id||g.obj===b.id){
     g.obj=p.hot?null:p.id;g.ox=p.x-g.lx;g.oy=p.y-g.ly;
   }
   s.orbs=s.orbs.filter(q=>q!==a&&q!==b);s.merged++;s.waiting=.29;
   spray(p,false);
   if(p.hot){s.won++;onEvent('win',p.x,p.y,p.k)}
   else onEvent('merge',p.x,p.y,mass/(unit*target()))
 }
 function bound(p){
   const r=Math.hypot(p.x,p.y),limit=B-7-p.r;
   if(r<limit)return;
   const x=p.x/r,y=p.y/r,v=Math.max(0,p.vx*x+p.vy*y);
   p.x=x*limit;p.y=y*limit;p.vx-=1.54*x*v;p.vy-=1.54*y*v;
   if(v>100){p.squeeze=-Math.min(.17,v*.00048);p.angle=Math.atan2(y,x)}
 }
 function advance(dt,contacts){
   s.time+=dt;s.waiting-=dt;
   for(const e of effects)e.t+=dt;
   for(let i=effects.length-1;i>=0;i--)if(effects[i].t>=effects[i].life)effects.splice(i,1);
   s.waves=s.waves.filter(w=>(w.t+=dt)<.93);
   for(const p of s.orbs){
     p.age+=dt;p.pulse+=dt;p.burn=Math.max(0,(p.burn||0)-dt);p.scorch=Math.max(0,(p.scorch||0)-dt);
     if(p.hot&&p.age>.34){
       spray(p,true);s.waves.push({x:p.x,y:p.y,t:0,k:p.k});
       s.orbs=s.orbs.filter(q=>q!==p);s.waiting=.29;continue
     }
     let ax=0,ay=0,held=false;
     for(const g of contacts){
       let x=g.x-p.x,y=g.y-p.y,dd=x*x+y*y;
       if(g.obj===p.id&&!p.hot){
         ax+=(x+g.ox)*355;ay+=(y+g.oy)*355;held=true;
       }else if(g.radial){
         const a=-g.radial/(Math.sqrt(dd+64)*(1+dd/16000));
         ax+=a*x;ay+=a*y;
       }else if(!g.obj&&g.moving){
         const w=13/(1+dd/15900);
         ax+=g.vx*w;ay+=g.vy*w
       }
     }
     if(!held)for(const w of s.waves){
       const dx=w.x-p.x,dy=w.y-p.y,d=Math.hypot(dx,dy),t=w.t-d*.00046;
       if(t>=0&&t<.5){
         const v=15*Math.sin(PI*t/.5)/(1+((d/310)**2));ax+=v*dx;ay+=v*dy;
       }
     }
     const drag=Math.exp(-(held?26:3.7)*dt);
     p.vx=p.vx*drag+ax*dt;p.vy=p.vy*drag+ay*dt;
     const f=Math.max(1,Math.hypot(p.vx,p.vy)/(held?1580:810));
     p.vx/=f;p.vy/=f;
     p.x+=dt*p.vx;p.y+=dt*p.vy;p.squeeze*=Math.exp(-11*dt);bound(p);
   }
   const L=s.orbs;
   for(let i=0;i<L.length;i++){
     const a=L[i];if(a.hot||a.age<.105)continue;
     for(let j=i+1;j<L.length;j++){
       const b=L[j];if(b.hot||b.age<.105)continue;
       const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),gap=d-a.r-b.r;
       const x=d?dx/d:1,y=d?dy/d:0;
       if(a.k===b.k){
         if(gap<2.6){merge(a,b);return}
         if(gap<31){
          const w=dt*1250*(1-gap/31)**1.4;
          a.vx+=x*w;a.vy+=y*w;b.vx-=x*w;b.vy-=y*w;
         }
       }else if(gap<0){
         const impact=x*(a.vx-b.vx)+y*(a.vy-b.vy),v=Math.max(0,impact*1.45);
         const w=b.r*b.r/(a.r*a.r+b.r*b.r);
         a.x+=x*gap*w;a.y+=y*gap*w;b.x-=x*gap*(1-w);b.y-=y*gap*(1-w);
         a.vx-=v*x*w;a.vy-=v*y*w;b.vx+=v*x*(1-w);b.vy+=v*y*(1-w);
         if(evaporate(a,b,impact,x,y))return;
         if(v>140){a.squeeze=b.squeeze=-.16;a.angle=b.angle=Math.atan2(y,x)}
         bound(a);bound(b);
       }
     }
   }
   if(s.orbs.length<7&&s.waiting<0&&!s.waves.some(w=>w.t<.48)&&!s.orbs.some(p=>p.hot))replenish()
 }
 function step(dt,pointers){
   for(let i=changes.length-1;i>=0;i--)if((changes[i].age+=dt)>.87)changes.splice(i,1);
   const contacts=[];
   for(const p of pointers){
     if(p.down||!grab.has(p.id)){
       let nearest=12,obj=null;
       for(const q of s.orbs){
         const d=Math.hypot(p.x-q.x,p.y-q.y)-q.r;
         if(!q.hot&&d<nearest){nearest=d;obj=q}
       }
       grab.set(p.id,{x:p.x,y:p.y,obj:obj?.id,ox:obj?obj.x-p.x:0,oy:obj?obj.y-p.y:0,moving:false});
     }
     const g=grab.get(p.id);
     g.lx=p.x;g.ly=p.y;
     const d=Math.hypot(p.x-g.x,p.y-g.y);
     if(d>=7)g.moving=true;
     const pulse=!g.moving&&(p.age>.18||p.up),mt=Math.max(dt,.005);
     const radial=pulse?(p.age<.18?238/mt:1160+840*clip(p.age)):0;
     if(g.moving){const k=Math.exp(-dt*7);g.ox*=k;g.oy*=k}
     if(p.up&&!g.moving&&!reduced)puffs.push({x:p.x,y:p.y,t:s.time});
     contacts.push({x:p.x,y:p.y,vx:(p.x-p.px)/mt,vy:(p.y-p.py)/mt,radial,obj:g.obj,ox:g.ox,oy:g.oy,moving:g.moving});
     if(p.up)grab.delete(p.id);
   }
   const n=Math.max(1,Math.ceil(dt*100));
   for(let j=0;j<n;j++)advance(dt/n,contacts);
   while(puffs.length&&s.time-puffs[0].t>.48)puffs.shift();
   for(const id of grab.keys())if(!pointers.some(p=>p.id===id))grab.delete(id)
 }
 function guide(c){
   if(grab.size||s.merged||s.orbs.length<2||s.orbs[0].k!==s.orbs[1].k)return;
   const [p,q]=s.orbs;
   const f=reduced ? .5:clip(((s.time+.25)%2.6-.35)/1.36),u=f*f*(3-2*f);
   const d=Math.hypot(q.x-p.x,q.y-p.y),span=d-p.r*.6-q.r*.6;
   c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(q.y-p.y,q.x-p.x));
   c.globalAlpha=reduced ? .92:.7+.19*Math.sin(s.time*4);
   c.beginPath();c.moveTo(.62*p.r,0);c.lineTo(d-q.r*.62,0);c.lineTo(d-q.r*.62-12,-9);
   c.moveTo(d-q.r*.62,0);c.lineTo(d-q.r*.62-12,9);
   stroke(c,'#3b180d8c',7);stroke(c,'#fffcdd',3);
   if(!reduced){
     const x=u*span+.6*p.r;
     c.globalAlpha=.91*Math.sin(PI*f);
     circle(c,x,0,11,'#fffce448');circle(c,x,0,5,'#ffffff');
     arc(c,x,0,13,0,TAU,'#fffbd9',1.7)
   }
   c.restore()
 }
 function draw(c){
   c.save();c.lineCap='round';c.lineJoin='round';
   const t=reduced?0:s.time;
   for(const w of s.waves){
     const q=w.t/.93,r=94+520*q*(1.8-.8*q);
     c.save();c.globalAlpha=(1-q)**2;
     const [snow,light,main]=colors[w.k];
     const glow=gradient(c.createRadialGradient(w.x,w.y,0,w.x,w.y,r),snow+'cd',main+'24',main+'03',light+'55');
     circle(c,w.x,w.y,r,glow);arc(c,w.x,w.y,r,0,TAU,light,3);
     arc(c,w.x,w.y,.88*r,0,TAU,light+'ca',1.3);
     if(!reduced){
       for(let i=0;i<27;i++){
          const a=i*TAU/27+.3,q1=.6+Math.cos(i*.55)*.2,rr=r*q1;
          star(c,w.x+Math.cos(a)*rr,w.y+Math.sin(a)*rr,(4+10*(1-q))*(.65+Math.sin(i*17)*.35),snow)
       }
     }
     c.restore()
   }
   const rr=[],biggest=leader(),cap=target()*unit;
   for(const p of s.orbs){
     const {k,x,y}=p,[snow,light,main]=colors[k];
     const age=clip(p.age/.31),q=clip(p.pulse/.215),frac=clip(p.r*p.r/cap);
     const scale=p.join ? .52+.48*(1-(1-q)**2):1-(1-age)**3;
     const r=p.r*scale*(1+(p.hot ? .15:.06)*Math.sin(age*PI));
     rr.push(r);
     if(p.join&&q<1){
       const f=(1-q)**1.7;
       for(const j of p.join)paint(c,k,x+j.x*f,y+j.y*f,j.r*Math.sqrt(f),-.12,p.angle);
     }
     const v=Math.hypot(p.vx,p.vy);
     const strain=reduced?0:p.squeeze;
     const pulse=reduced?0:.018*Math.sin(t*2.7+p.id)+Math.min(.12,v*.00016);
     paint(c,k,x,y,r,strain+pulse,Math.abs(strain)>.04?p.angle:v>80?Math.atan2(p.vy,p.vx):t*.85+p.id);
     if(q<1||p.hot){
       c.save();c.globalAlpha=p.hot ? .6:.39*(1-q);
       circle(c,x,y,r,snow);c.restore();
     }
     const s1=r+6,angle=-PI/2+TAU*frac;
     if(p.scorch>0){
       c.save();c.globalAlpha=.76*p.scorch/.46;
       arc(c,x,y,s1+3,0,TAU,'#ff695c',5);
       if(!reduced)arc(c,x,y,s1+33*(1-p.scorch/.46),0,TAU,'#ffae8b',2.4);
       c.restore()
     }
     if(p===biggest){
        arc(c,x,y,s1+6,0,TAU,light+'77',1.5);
        star(c,x,y-s1-6,8,snow)
     }
     arc(c,x,y,s1,0,TAU,'#00152175',3.1);
     arc(c,x,y,s1,-PI/2,angle,snow,2.8);
     star(c,x+s1*Math.cos(angle),y+s1*Math.sin(angle),4+2*frac,snow);
     if(p.hot){
       c.save();c.globalAlpha=.8;star(c,x,y,p.r*(.47+age*.8),snow);
       arc(c,x,y,s1+age*11,0,TAU,light,2);c.restore()
     }
     if(p.pulse<.6&&!reduced){
       const f=p.pulse/.6;
       c.save();c.globalAlpha=(1-f)**2;
       arc(c,x,y,p.r+5+91*f,0,TAU,light,3.4);arc(c,x,y,p.r+52*f,0,TAU,snow,1.2);c.restore()
     }
     if(!reduced){
       const flash=Math.max(0,Math.cos(p.id*1.48+t*2.82))**6;
       if(flash>.04)star(c,x-r*.45,y-r*.51,flash*r*.23,'#ffffff')
     }
   }
   for(let i=0;i<s.orbs.length;i++){
     const a=s.orbs[i];
     for(let j=i+1;j<s.orbs.length;j++){
       const b=s.orbs[j];if(a.k!==b.k||a.hot||b.hot)continue;
       neck(c,a,b,rr[i],rr[j],Math.hypot(a.x-b.x,a.y-b.y))
     }
   }
   for(const e of effects){
     const q=e.t/e.life,d=e.from+q*(2-q)*e.d;
     c.globalAlpha=1-q;
     const x=e.x+d*e.ux,y=e.y+d*e.uy;
     if(e.r>3.9)star(c,x,y,1.45*e.r,colors[e.k][0]);
     else circle(c,x,y,e.r*(1-.54*q),colors[e.k][1])
   }
   c.save();
   c.textAlign='center';c.lineJoin='round';c.font='bold 32px DM, sans-serif';
   for(const z of changes){
      c.globalAlpha=clip((.87-z.age)*3.5);
      const y=z.y-(reduced?0:35*Math.sin(z.age*1.72));
      c.strokeStyle='#001620f2';c.lineWidth=6;c.strokeText(z.text,z.x,y);
      c.fillStyle=z.c;c.fillText(z.text,z.x,y)
   }c.restore();
   c.globalAlpha=1;guide(c);
   for(const p of puffs){
     const q=clip((s.time-p.t)/.48);
     c.globalAlpha=.77*(1-q)**2;
     arc(c,p.x,p.y,13+q*134,0,TAU,'#fffae0',2.5);
     arc(c,p.x,p.y,13+q*90,0,TAU,'#fffae0',1.5);
   }
   for(const g of grab.values())if(!g.moving){
      for(let i=0;i<2;i++){
        const q=(t*1.48+.5*i)%1;
        c.globalAlpha=.58*(1-q);arc(c,g.lx,g.ly,13+q*111,0,TAU,'#fffce5',2.3)
      }
   }
   c.restore()
 }
 return {step,draw,status,progress:()=>{const m=status();return clip(m.value/m.goal)},save:()=>JSON.parse(JSON.stringify(s))};
}
return {create}
})();
