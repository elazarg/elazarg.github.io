const Art=(()=>{
'use strict';
const tau=2*Math.PI,extent=400;
function rng(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
const clamp=x=>x>1?1:x<0?0:x;
const smooth=f=>clamp(f)**2*(3-2*clamp(f));
const lerp=(x,y,t)=>x+(y-x)*t;
function cache(w){const b=document.createElement('canvas');b.width=b.height=w;return b}
function grad(g,...a){a.forEach((v,i)=>g.addColorStop(i/(a.length-1),v));return g}
function stroke(c,color,w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
function fill(c,color){c.fillStyle=color;c.fill()}
function circle(c,x,y,r,bg){c.beginPath();c.arc(x,y,r,0,tau);if(bg)fill(c,bg)}
function ring(c,r,color,w){circle(c,0,0,r);stroke(c,color,w)}
function diamond(c,x,y,r,color){
  c.beginPath();c.moveTo(x-r,y);c.lineTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.closePath();fill(c,color);
}
function spark(c,x,y,r,color) {
  c.beginPath();c.moveTo(x,y-1.35*r);c.quadraticCurveTo(x+r*.12,y-r*.16,x+r,y);c.quadraticCurveTo(x+r*.12,y+r*.16,x,y+1.35*r);
  c.quadraticCurveTo(x-r*.12,y+r*.16,x-r,y);c.quadraticCurveTo(x-r*.12,y-r*.16,x,y-1.35*r);fill(c,color)
}
function sun(c,x,y,r,col){
  c.save();c.translate(x,y);circle(c,0,0,r,col);
  for(let i=0;i<24;i++){
    c.rotate(tau/24);
    c.beginPath();c.moveTo(1.25*r,0);c.lineTo((i%2?1.65:2)*r,0);stroke(c,col,r*.092);
  }
  c.restore()
}
function noise2d(seed) {
  const t=rng(seed),a=Float32Array.from({length:65536},()=>t()-.5);
  return function (x,y){
    const ix=Math.floor(x),iy=Math.floor(y);
    const p=ix+iy*256,dx=x-ix,dy=y-iy;
    return lerp(lerp(a[p&65535],a[p+1&65535],dx*dx*(3-2*dx)),lerp(a[p+256&65535],a[p+257&65535],dx*dx*(3-2*dx)),dy*dy*(3-2*dy))
  }
}
function tray(w){
  const back=cache(w),c=back.getContext('2d');
  const px=c.createImageData(w,w),a=px.data,q=noise2d(32),random=rng(987);
  for(let y=0,p=0;y<w;y++)for(let x=0;x<w;x++,p+=4){
    const u=x/w*800-400,v=y/w*800-400,r=Math.sqrt(u*u+v*v);
    if(r>353)continue;
    const d=1-r/353;
    const f=q(u/145,v/145)*21+q(u/50,v/50)*9+q(u/10,v/10)*4+q(u/3,v/3)*5+(random()-.5)*18-v*.018;
    const k=.8+.33*d-.46*Math.exp(-d*23);
    a[p]=(11+f*.61)*k;a[p+1]=(48+f)*k;a[p+2]=(61+f*.87)*k;a[p+3]=255;
  }
  c.putImageData(px,0,0);
  c.scale(w/800,w/800);c.translate(extent,extent);
  const brass=grad(c.createLinearGradient(-268,-268,286,286),'#fff0ac','#bc8547','#ffdb83','#7f4e2c','#efc781','#98612f','#fedd97');
  const brass2=grad(c.createLinearGradient(-327,95,268,125),'#77461d','#ffe5a4','#c8914c','#6c462e','#fbe097');
  const blue=grad(c.createLinearGradient(-288,-243,242,334),'#34736f','#0f373b','#07232b','#28595c');
  ring(c,369,'#02171cda',44);
  ring(c,368,blue,38);
  ring(c,388,brass2,2);
  ring(c,384,brass,5.5);
  ring(c,376,'#05181bd9',2);
  ring(c,374,brass2,1);
  ring(c,356,brass,1.2);
  ring(c,351,brass,6);
  ring(c,347,'#23140987',2.6);
  ring(c,340,'#edce8726',1);
  ring(c,331,'#edce8730',1);
  ring(c,208,'#bbe6d310',1);
  ring(c,90,'#bbe6d30d',1);
  for(let j=0;j<20;j++){
    const ang=j*tau/20;
    c.save();c.rotate(ang);
    c.beginPath();c.moveTo(48,0);c.bezierCurveTo(165,9,225,108,311,90);stroke(c,'#c8eee20b',1.25);
    c.restore();
  }
  for(let i=0;i<180;i++){
    const x=Math.cos(tau*i/180),y=Math.sin(tau*i/180),major=i%5===0;
    if(i%45===0)continue;
    c.beginPath();c.moveTo(x*371,y*371);c.lineTo(x*(major?359:365),y*(major?359:365));stroke(c,major?'#f3d893db':'#a29a69b2',major?1.8:1);
  }
  for(let i=0;i<12;i++){
    c.save();c.rotate(i*tau/12);
    if(i%3===0){
      diamond(c,365,0,14,'#081f22');diamond(c,365,0,11,'#ffc878');diamond(c,365,0,7,'#633e1d');diamond(c,365,0,4,'#fff0a5');
    }else diamond(c,335,0,4,'#d6bd7e8a');
    c.restore()
  }
  for(let j=0;j<520;j++){
    const a=random()*tau,r=Math.sqrt(random())*336;
    circle(c,Math.cos(a)*r,Math.sin(a)*r,.2+random()*.85,'#f9c97752');
  }
  return back;
}
function halo(c,x,y,r,col,alpha){
 c.save();c.globalAlpha*=alpha;
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(.34,col+'77');g.addColorStop(1,col+'00');
 circle(c,x,y,r,g);c.restore()
}
const tones=[
 ['#fffecc','#ffda70','#ff9633','#c7490b','#601422','#ffbd42'],
 ['#ebfffe','#9fffff','#43c9ff','#195cce','#182060','#79faff'],
 ['#fff4f5','#ffcbb2','#ff7883','#c92a5d','#6c144c','#ff936d'],
 ['#f9fbff','#dfcaff','#b184ff','#5e36b0','#29144a','#e7baff']
];
const petals=[],heart=[];
function flowerArt(k){
 const [tip,light,sun,red,base,hi]=tones[k];
 const b=cache(264),c=b.getContext('2d');c.setTransform(2,0,0,2,132,213);
 c.beginPath();c.moveTo(0,3);c.bezierCurveTo(-8,-16,-48,-61,0,-101);c.bezierCurveTo(39,-65,16,-41,0,3);
 c.closePath();
 fill(c,grad(c.createLinearGradient(0,-99,6,0),tip,light,sun,red,base));stroke(c,'#42121988',1.5);
 c.save();c.clip();
 c.beginPath();c.moveTo(0,-101);c.bezierCurveTo(-7,-62,10,-31,0,0);c.lineTo(45,0);c.lineTo(45,-106);
 fill(c,grad(c.createLinearGradient(-5,-60,21,-62),'#76224d25','#8b264f45','#fffded51'));
 for(let j=-4;j<5;j++){
   c.beginPath();c.moveTo(0,-1);c.quadraticCurveTo(j*9-5,-62,j*3.3,-101+Math.abs(j)*6);
   stroke(c,j===0?tip+'c0':(j%2===0?light+'53':base+'33'),j===0?1:.63);
 }
 c.beginPath();c.moveTo(-24,-62);c.quadraticCurveTo(-17,-91,0,-100);c.quadraticCurveTo(10,-91,15,-81);stroke(c,tip,4.5);
 circle(c,-9,-82,1.65,tip);circle(c,-12,-77,1,tip);c.restore();
 petals[k]=b;
 const f=cache(260),h=f.getContext('2d');h.setTransform(2,0,0,2,130,130);
 halo(h,0,0,64,light,.76);
 circle(h,0,0,27,base);ring(h,28,light,1.35);
 for(let i=0;i<20;i++){
  h.rotate(tau/20);h.beginPath();h.moveTo(14,0);h.lineTo(30+i%2*5,2);stroke(h,light,1.1);circle(h,30+i%2*5,2,1.62,tip)
 }
 const g=grad(h.createRadialGradient(-6,-9,0,0,0,20),'#ffffff',tip,hi,sun,red);
 circle(h,0,0,19,g);ring(h,20,tip,1.5);spark(h,0,-2,12,'#fffef6');circle(h,-11,-9,2.5,'#fff');
 heart[k]=f
}
function flower(c,k,x,y,r,f,t,open=0,mini=false){
 if(!petals[k])flowerArt(k);
 const [tip,light,sun,red,base,hi]=tones[k];
 c.save();c.translate(x,y);c.scale(r/100,r/100);
 if(!mini){
  halo(c,0,4,132,'#000d1a',1);halo(c,0,0,128,hi,.24+open*.5);
  c.save();c.rotate(-Math.PI/2);
  for(let j=0;j<12;j++){
    c.rotate(tau/12);c.beginPath();c.moveTo(20,0);c.quadraticCurveTo(68,-35,97,0);c.quadraticCurveTo(65,32,20,0);fill(c,base+'37');stroke(c,light+'92',1.3);
  }c.restore();
 }
 for(let j=0;j<3;j++){
   c.save();c.rotate(j*.256+(j%2?1:-1)*(.07*Math.sin(t*.65)+.18*open));
   for(let i=0;i<12;i++){
      const grow=j===0?smooth(f*12-i):j===1?.55+.45*smooth((f+.12)*12-i):.82+.18*f;
      const a=[.28+.72*grow,.83*grow,.58*grow][j];
      const w=(.57+.43*grow)*(j===0?1:j===1?.825:.62);
      c.drawImage(petals[k],-66*w,-106.5*a,132*w,132*a);
      c.rotate(tau/12)
   }c.restore()
 }
 c.drawImage(heart[k],-65,-65,130,130);
 if(!mini&&f>.004){
   c.beginPath();c.arc(0,0,105,-tau/4,-tau/4+tau*f);stroke(c,base+'a1',5);stroke(c,light,3.1);
   spark(c,Math.sin(tau*f)*105,-Math.cos(tau*f)*105,6,tip)
 }
 c.restore()
}
function hint(c,x,y,tx,ty,t,quiet){
 const a=quiet?.52:t%3/3,f=smooth((a-.16)/.57);
 const u=lerp(x,tx,f),v=lerp(y,ty,f),k=Math.atan2(ty-y,tx-x);
 c.save();c.globalAlpha*=smooth(a*9)*smooth((1-a)*5);
 c.lineCap='round';c.lineJoin='round';
 c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty);c.setLineDash([5,10]);
 stroke(c,'#36211392',5);stroke(c,'#fffbe7',2.9);c.setLineDash([]);
 c.save();c.translate(tx,ty);c.rotate(k);
 c.beginPath();c.moveTo(-13,-10);c.lineTo(0,0);c.lineTo(-13,10);stroke(c,'#382415cc',6);stroke(c,'#fff6cf',3.3);c.restore();
 c.translate(u,v);ring(c,17,'#412c26a8',6);ring(c,17,'#fff7dd',3.9);circle(c,0,0,11,'#fffae7bd');
 c.globalAlpha*=.62*(1-(a*3%1));ring(c,17+24*(a*3%1),'#fff8e6',3.5);
 c.restore()
}
return {cache,tray,grad,circle,spark,stroke,ring,flower,hint,halo,clamp,smooth,tau,rng,tones};
})();
