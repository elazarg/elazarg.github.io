(()=>{
'use strict';
const $=id=>document.getElementById(id),canvas=$('game'),ctx=canvas.getContext('2d'),back=$('base'),dlg=$('confirm');
const {clamp,smooth,halo,ring,spark,circle,stroke,tau}=Art;
const prefs=matchMedia('(prefers-reduced-motion: reduce)');
const modes={
 bloom:['Sweep sand into the flower','bloom','blooms','Match sand to flowers'],
 unveil:['Brush the sand off the wings','discovery','discoveries'],
 fuse:['Match colors. Opposites shrink.','burst','bursts']
};
const stash='sundrift-garden-1.',memos={},undos={bloom:[],unveil:[],fuse:[]};
function read(k){try{return JSON.parse(localStorage.getItem(stash+k))}catch{}}
function store(k,v){try{localStorage.setItem(stash+k,JSON.stringify(v))}catch{}}
let sound=read('sound')===true,audio,noise,bed,when=-1;
function initAudio(){
 if(!sound||!window.AudioContext)return;
 try{
   if(!audio){
    audio=new AudioContext();
    const data=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),a=data.getChannelData(0);
    for(let i=0;i<a.length;i++)a[i]=2*Math.random()-1;
    const make=f=>{
       const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),g=audio.createGain();
       filter.type='lowpass';filter.frequency.value=f;
       source.buffer=data;source.loop=true;source.connect(filter).connect(g).connect(audio.destination);g.gain.value=0;source.start();return g.gain
    };
    noise=make(690);bed=make(370)
   }
   if(audio.state==='suspended')audio.resume().catch(()=>{})
 }catch{}
}
// Short filtered air and pressure sounds. No looping soundtrack.
function hush(g,v,d){
 if(!g||!audio)return;
 const t=audio.currentTime;g.cancelScheduledValues(t);
 g.setTargetAtTime(sound?v:0,t,.026);g.setTargetAtTime(0,t+.07,d)
}
function pop(big){
 if(!audio||!sound)return;
 const t=audio.currentTime;
 if(!big&&t-when<.12)return;
 when=t;
 const o=audio.createOscillator(),g=audio.createGain(),v=big?.068:.032;
 o.frequency.setValueAtTime(big?156:294,t);o.frequency.exponentialRampToValueAtTime(big?390:440,t+.11);
 o.frequency.exponentialRampToValueAtTime(145,t+.25);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.015);
 g.gain.exponentialRampToValueAtTime(.0001,t+(big?.49:.2));
 o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.54);
 if(big)hush(bed,.145,.24)
}
let mode,model,total,recent,fx=[],last=0,now=0,meter=0,due=0,lastHud=0,quiet=prefs.matches;
const touches=new Map(),tray=Art.tray(1030),buttons=[...document.querySelectorAll('nav button')];
let key=null,slow=0,chain=0;
function size(){
 const w=Math.max(320,Math.round(Math.min(1370,canvas.getBoundingClientRect().width*minDpr())));
 back.width=back.height=canvas.width=canvas.height=w;
 back.getContext('2d').drawImage(tray,0,0,w,w);last=0
}
function minDpr(){return Math.max(1.3,window.devicePixelRatio||1)}
function badge(c,x,y,k,w){
 c.save();c.translate(x,y);c.scale(w/100,w/100);
 if(mode==='bloom')Art.flower(c,k,0,0,101,1,0,0,true);
 else if(mode==='unveil')Treasure.draw(c,k,0,0);
 else{
   const col=k?'#8cebff':'#ffd461';halo(c,0,0,112,col,.88);
   for(let i=0;i<8;i++){c.rotate(tau/8);spark(c,0,-65,16,col)}
   circle(c,0,0,51,k?'#248cbb':'#cc7a1c');ring(c,51,col,5);spark(c,0,0,35,'#fffddd')
 }
 c.restore()
}
const gauge=$('goalMeter'),track=$('track');
let lastValue=-1,goalMark=-1,label='',fallUntil=0,litUntil=0,previousCue='',tint=-1;
function cue(v){
 if(v===previousCue)return;
 previousCue=v;
 $('goal').textContent=v;
 canvas.setAttribute('aria-label',v.replace(/\.$/,'')+'. Drag to move, tap or hold for wind. Use arrow keys with Space to play.');
}
function updateGauge(){
 if(!model.status)return;
 const m=model.status(),f=mode==='fuse',suffix=f?'':'%';
 if(!f)cue(m.drift?'Sweep sand through the gold gap'+(model.gates().length===1?'':'s'):'Brush the sand off the wings');
 const lit=now<litUntil||m.won,justWon=!lit&&gauge.classList.contains('lit');
 const target=lit&&goalMark>0?goalMark:m.goal,n=lit?target:m.value;
 const desc=lit?(f?'Burst!':'Wings freed'):m.settling?'Let sand settle':f?'Largest drop':'Sand cleared';
 if(desc!==label){
    label=desc;$('grade').textContent=desc;
    track.setAttribute('aria-label',desc);
    gauge.classList.toggle('lit',!!lit)
 }
 if(tint!==m.color&&!lit){
    tint=m.color;gauge.classList.toggle('aqua',!!tint)
 }
 if(n!==lastValue||goalMark!==target){
    if(justWon||lit)fallUntil=0;
    else if(lastValue>n&&goalMark===target&&lastValue-n>=(f?1:2)){
       fallUntil=now+.38
    }
    $('value').textContent=n+suffix;$('target').textContent=target+suffix;
    track.setAttribute('aria-valuemax',target);track.setAttribute('aria-valuenow',Math.min(n,target));
    track.setAttribute('aria-valuetext',n+suffix+' of '+target+suffix);
    track.style.setProperty('--progress',Math.min(100,100*n/target)+'%');
    goalMark=target;lastValue=n;
 }
 const red=now<fallUntil&&!lit;
 if(gauge.classList.contains('down')!==red)gauge.classList.toggle('down',red);
}
function hud(){
 const n=$('number');n.textContent=total.toLocaleString('en-US');
 $('unit').textContent=modes[mode][total===1?1:2];
 cue(total&&modes[mode][3]?modes[mode][3]:modes[mode][0]);
 $('undo').disabled=!undos[mode].length;

 const c=$('ribbon').getContext('2d');c.clearRect(0,0,640,132);
 c.beginPath();c.moveTo(35,66);c.lineTo(606,66);stroke(c,'#021720ae',4);stroke(c,'#ffe09b91',1.8);
 for(let i=0;i<5;i++){
   const x=64+128*i;
   circle(c,x,66,49,'#05232ddd');
   c.save();c.translate(x,66);ring(c,50,i<recent.length?'#f7c669':'#f7dba180',2);
   ring(c,44,'#abc7b639',1.4);
   if(i<recent.length)badge(c,0,0,recent[i],47);
   else spark(c,0,0,10,'#f1d28c9f');c.restore()
 }
}
function event(type,x,y,k=0){
 if(type==='loss'){hush(bed,.12,.075);due=now+2.5;return}
 if(type==='win'){
   if(mode==='fuse'){litUntil=now+.71;fallUntil=0}
   total++;const color=k;
   recent.push(color);if(recent.length>5)recent.shift();
   chain++;fx.push({x,y,t:0,k:color,n:chain});pop(true);hud();
   $('live').textContent=total+' '+$('unit').textContent;
   if(!quiet){
    $('number').animate?.([{transform:'scale(1.55)',color:'#fff'},{transform:'scale(1)'}],{duration:600,easing:'ease-out'});
    $('ribbon').animate?.([{filter:'brightness(2)'},{filter:'brightness(1)'}],{duration:610})
   }
   due=now+2.8
 }else pop(false)
}
function snap(toDisk=true){return {total,recent:recent.slice(),state:model.save(toDisk)}}
function persist(){
 if(mode&&model){memos[mode]=snap();store(mode,memos[mode]);due=0}
}
function load(id,data){
 $('live').textContent='';touches.clear();key=null;fx=[];chain=0;mode=id;total=data?.total||0;recent=data?.recent?.slice()||[];
 const seed=Math.floor(Math.random()*4294967296);
 try{
  model=id==='fuse'?Fuse.create(seed,event,quiet,data?.state):Garden.create(id==='unveil',seed,event,quiet,data?.state)
 }catch(e){if(data?.state){load(id,null);return}throw e}
 for(const b of buttons)b.setAttribute('aria-pressed',b.dataset.mode===id);
 previousCue='';goalMark=-1;lastValue=-1;tint=-1;label='';fallUntil=litUntil=0;
 gauge.hidden=!model.status;
 document.body.dataset.mode=id;
 meter=model.progress();hud();updateGauge();
 last=0;due=now+2.7;store('last',id)
}
function choose(id){
 if(id===mode)return;
 if(model)persist();
 load(id,memos[id]||read(id));
}
function undo(){
 const v=undos[mode].pop();if(!v)return;
 load(mode,v);persist()
}
function note(){
 const group=undos[mode];
 group.push(snap(false));if(group.length>9)group.shift();
 $('undo').disabled=false;
}
function coords(e){
 const r=canvas.getBoundingClientRect();
 return [(e.clientX-r.left)*800/r.width-400,(e.clientY-r.top)*800/r.height-400]
}
function begin(id,x,y){
 if(Math.hypot(x,y)>371)return false;
 initAudio();
 if(!touches.size){chain=0;note()}
 touches.set(id,{id,x,y,px:x,py:y,ax:x,ay:y,tx:x,ty:y,age:0,down:true,moved:false,up:false,end:false});
 return true
}
function move(id,x,y,stop=false){
 const p=touches.get(id);if(!p)return;
 const r=Math.min(1,415/Math.max(.1,Math.hypot(x,y)));
 p.tx=x*r;p.ty=y*r;if(stop)p.end=true
}
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0||dlg.open)return;
 if(begin(e.pointerId,...coords(e))){
  e.preventDefault();key=null;canvas.setPointerCapture(e.pointerId)
 }
});
canvas.addEventListener('pointermove',e=>move(e.pointerId,...coords(e)));
canvas.addEventListener('pointerup',e=>move(e.pointerId,...coords(e),true));
for(const name of ['pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{const p=touches.get(e.pointerId);if(p&&!p.end)touches.delete(e.pointerId)});
canvas.oncontextmenu=e=>e.preventDefault();
function endAll(){touches.clear();key=null;hush(noise,0,.015)}
window.addEventListener('blur',endAll);
for(const b of buttons)b.onclick=()=>{
 choose(b.dataset.mode);
 if(location.hash)try{history.replaceState(null,'','#'+mode)}catch{}
};
$('sound').setAttribute('aria-pressed',sound);
$('sound').onclick=()=>{
 sound=!sound;store('sound',sound);$('sound').setAttribute('aria-pressed',sound);initAudio();hush(noise,0,.016);pop(false)
};
$('restart').onclick=()=>{
 endAll();dlg.querySelector('h2').textContent='Restart '+mode[0].toUpperCase()+mode.slice(1)+'?';
 dlg.returnValue='';dlg.showModal()
};
dlg.onclose=()=>{if(dlg.returnValue==='start'){note();load(mode,null);persist()}last=0};
$('undo').onclick=undo;
window.addEventListener('keydown',e=>{
 if(dlg.open||e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.key==='Escape'){endAll();return}
 if(e.key.toLowerCase()==='z'){if(!e.repeat)undo();return}
 if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))return;
 if(e.key===' '&&document.activeElement?.tagName==='BUTTON')return;
 e.preventDefault();canvas.focus({preventScroll:true});
 if(!key)key={x:0,y:0};
 const a=e.shiftKey?8:24;
 key.x+=a*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));key.y+=a*((e.key==='ArrowDown')-(e.key==='ArrowUp'));
 const f=Math.min(1,343/Math.max(.1,Math.hypot(key.x,key.y)));key.x*=f;key.y*=f;
 if(e.key===' '&&!e.repeat)begin('key',key.x,key.y);else move('key',key.x,key.y)
});
window.addEventListener('keyup',e=>{if(key&&e.key===' ')move('key',key.x,key.y,true)});
canvas.addEventListener('blur',()=>{if(key)endAll()});
function tick(t){
 requestAnimationFrame(tick);
 if(document.hidden||dlg.open)return;
 if(!touches.size&&t-last<(quiet?31:14))return;
 const elapsed=last?Math.max(.004,(t-last)*.001):.016;
 const dt=Math.min(mode==='fuse'?.033:.05,elapsed);
 slow=clamp(slow+(elapsed>.027?.14:-.031));
 last=t;now+=dt;
 const inputs=[...touches.values()];
 for(const p of inputs){
  p.px=p.x;p.py=p.y;p.age+=Math.min(.18,elapsed);
  const dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy);
  const a=(p.down&&mode==='fuse')?0:Math.min(1,(69+dt*550)/Math.max(1,d));
  p.x+=dx*a;p.y+=dy*a;
  if(Math.hypot(p.x-p.ax,p.y-p.ay)>6)p.moved=true;
  p.up=p.end&&(a===1||(d<.1&&p.down));
 }
 model.step(dt,inputs);updateGauge();
 if(inputs.length){
  if(sound&&now-lastHud>.055){hush(noise,.067,.084);lastHud=now}
  for(const p of inputs){p.down=false;if(p.up)touches.delete(p.id)}
  due=now+2.5;
 }else if(due&&now>due)persist();
 const w=canvas.width;
 ctx.setTransform(w/800,0,0,w/800,w/2,w/2);ctx.clearRect(-400,-400,800,800);
 ctx.save();circle(ctx,0,0,344.8);ctx.clip();
 model.draw(ctx,slow>.49);
 for(const p of inputs)if(!p.moved&&p.age>.15&&mode!=='fuse'){
  ctx.save();ctx.translate(p.x,p.y);
  for(let j=0;j<2;j++){
   const a=quiet?.4+j*.35:(p.age*1.47+j*.5)%1;
   ctx.globalAlpha=.68*(1-a);
   ring(ctx,12+a*107,'#fff6c9',2)
  }ctx.restore()
 }
 if(key){ctx.save();ctx.translate(key.x,key.y);ring(ctx,15,'#05132c',6);ring(ctx,15,'#fff9e6',3);ctx.restore()}
 ctx.restore();
 meter+=(model.progress()-meter)*(1-Math.exp(-dt*12));
 if(mode==='unveil')model.lip(ctx);
 if(meter>.002&&(mode!=='unveil'||!model.gates().length)){
  ctx.save();ctx.beginPath();ctx.arc(0,0,356,-Math.PI/2,tau*meter-Math.PI/2);stroke(ctx,'#703c19',5.4);stroke(ctx,'#ffdf82',3.9);
  const x=356*Math.sin(tau*meter),y=-356*Math.cos(tau*meter);
  halo(ctx,x,y,28,'#ffd55f',.86);spark(ctx,x,y,9,'#fffdd8');ctx.restore()
 }
 for(let i=fx.length-1;i>=0;i--){
  const v=fx[i],a=v.t+=dt;
  if(a>=1.32){fx.splice(i,1);continue}
  if(quiet)continue;
  ctx.save();ctx.globalAlpha=smooth(a*7)*smooth((1.32-a)*2);
  const r=356+(1-a)*3;
  ring(ctx,r,'#ffde8e',5);
  for(let j=0;j<12;j++){ctx.rotate(tau/12);spark(ctx,r,0,(.76+.25*Math.sin(j*6+a*8))*12,'#fffcdb')}
  if(v.n>1&&mode!=='unveil'){
    const x=Math.min(222,Math.max(-222,v.x)),y=Math.max(-225,v.y-77-a*45);
    const color=v.k?'#a2ecff':'#ffda76';
    ctx.font='bold 52px DM, sans-serif';ctx.textAlign='center';ctx.lineJoin='round';
    ctx.strokeStyle='#032734';ctx.lineWidth=8;
    ctx.strokeText('×'+v.n,x,y);ctx.fillStyle=color;ctx.fillText('×'+v.n,x,y);
  }
  ctx.restore()
 }
}
new ResizeObserver(size).observe(canvas);
function leave(){endAll();persist()}
window.addEventListener('pagehide',leave);
document.addEventListener('visibilitychange',()=>{if(document.hidden)leave();last=0});
const requested=location.hash.slice(1);
const valid=id=>Object.hasOwn(modes,id);
const old=read('last');
size();choose(valid(requested)?requested:valid(old)?old:'fuse');
window.addEventListener('hashchange',()=>{const id=location.hash.slice(1);if(valid(id))choose(id)});
requestAnimationFrame(tick);
})();
