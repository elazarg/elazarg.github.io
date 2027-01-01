// Wind advects individual grains. A small height map gives them a shared
// slope, surface shading, self-shadow and a measure of covered wing area.
const Garden=(()=>{
'use strict';
const {cache,clamp,smooth,tau,rng,halo,tones,circle,stroke,spark,ring}=Art;
const {sin,cos,sqrt,abs,min,max,exp}=Math;
const N=150,S=N*N,cell=4.9,center=N/2,field=()=>new Float32Array(S);
const lerp=(a,b,q)=>a+(b-a)*q;
const pigment=[
  [[68,35,24],[132,56,20],[193,94,31],[224,135,42],[246,172,66],[255,201,105],[255,224,151],[255,246,212]],
  [[12,36,67],[17,62,113],[17,92,164],[37,136,202],[64,173,228],[100,208,248],[155,234,255],[225,253,255]]
];
const lut=new Uint8ClampedArray(1536);
for(let j=0;j<512;j++){
  const f=(j%256)*6.999/255,i=f|0,k=pigment[j>>8];
  for(let b=0;b<3;b++)lut[j*3+b]=lerp(k[i][b],k[i+1][b],f-i);
}
// Several small box filters give the sunlit surface a continuous normal.
// The coverage pass retains the individual grains on a dune's edges.
function radiance(h,temp) {
 for(let j=0;j<3;j++){
   let a=0;
   for(let i=0;i<S;i++){
     a+=h[i];if(i>=5)a-=h[i-5];
     if(i>=2)temp[i-2]=a*.2;
   }
   for(let x=0;x<N;x++){
     let b=0;
     for(let i=x;i<S;i+=N){
       b+=temp[i];if(i>=5*N)b-=temp[i-5*N];
       if(i>=2*N)h[i-2*N]=b*.2;
     }
   }
 }
}
function surface(res){
  const size=N*res,img=cache(size),ctx=img.getContext('2d');
  const frame=ctx.createImageData(size,size),a=frame.data;
  const grain=new Uint8Array(size*size),dust=new Uint8Array(size*size),dye=new Uint8Array(size*size),rand=rng(229);
  for(let i=0;i<grain.length;i++){grain[i]=rand()*256;dust[i]=rand()*256;dye[i]=rand()*256}
  const light=field(),shadow=field(),rough=field(),h=field(),raw=field(),blur=field();
  for(let i=0;i<rough.length;i++)rough[i]=(rand()-.5)*.075;
  return function paint(s){
    for(let i=0;i<S;i++){
      const r=s.a[i]+s.b[i];h[i]=r;raw[i]=h[i];
    }
    // Smooth the normals of the rendered surface, leaving mass and color intact.
    radiance(raw,blur);
    for(let y=1,i=N+1;y<N-1;y++,i+=2)for(let x=1;x<N-1;x++,i++){
      const z=raw[i],cast=Math.max(0,shadow[i-N-1]*.76+shadow[i-N]*.24-.42);
      shadow[i]=Math.max(z,cast);
      const sx=(raw[i+1]-raw[i-1])*.5,sy=(raw[i+N]-raw[i-N])*.5;
      const relief=(sx*.61+sy*.77)/Math.sqrt(.153+sx*sx+sy*sy);
      light[i]=.582+relief*.385+Math.min(1,z*.36)*.095-Math.min(.096,Math.max(0,cast-z)*.095)+rough[i];
    }
    const B=s.b;
    for(let y=0;y<size-res;y++){
      const gy=y/res,iy=gy|0,fy=gy-iy;
      let dst=y*size;
      for(let x=0,i=iy*N;x<N-1;x++,i++){
        const lh=h[i]+fy*(h[i+N]-h[i]),rh=h[i+1]+fy*(h[i+1+N]-h[i+1]);
        const ld=shadow[i]+fy*(shadow[i+N]-shadow[i]),rd=shadow[i+1]+fy*(shadow[i+1+N]-shadow[i+1]);
        const ll=light[i]+fy*(light[i+N]-light[i]),rl=light[i+1]+fy*(light[i+N+1]-light[i+1]);
        let lb=B[i]+fy*(B[i+N]-B[i]),rb=B[i+1]+fy*(B[i+1+N]-B[i+1]);
        for(let j=0;j<res;j++,dst++){
          const u=j/res,p=dst*4,z=lh+(rh-lh)*u;
          const n=grain[dst],d=dust[dst];
          if(z<.53&&z*485<=d){
            const sh=ld+(rd-ld)*u-z;
            a[p]=5;a[p+1]=10;a[p+2]=15;a[p+3]=Math.min(91,sh*36);
            continue;
          }
          const glaze=n>248&&d>177?58:0;
          const l=(ll+(rl-ll)*u)*255+(n-128)*.33+(d-128)*.095+glaze;
          const color=255.99*(lb+(rb-lb)*u)>dye[dst]*z?768:0;
          const v=color+(l<0?0:l>255?765:(l|0)*3);
          a[p]=lut[v];a[p+1]=lut[v+1];a[p+2]=lut[v+2];a[p+3]=255;
        }
      }
    }
    ctx.putImageData(frame,0,0);return img;
  }
}
const dabs=[];
for(let j=0;j<2;j++){
 const b=cache(96),c=b.getContext('2d'),r=rng(j+1123);
 for(let p=0;p<165;p++){
   const x=48+(r()+r()+r()-1.5)*30,y=48+(r()+r()+r()-1.5)*26;
   halo(c,x,y,3+r()*19,tones[j][p%3],.068);
 }
 dabs.push(b)
}
function smoothField(data,tmp){
 for(let i=N;i<S-N;i++)tmp[i]=.5*data[i]+.25*(data[i-1]+data[i+1]);
 for(let i=N;i<S-N;i++)data[i]=.5*tmp[i]+.25*(tmp[i-N]+tmp[i+N])
}
const bed=field();
for(let i=0;i<S;i++)bed[i]=smooth((308-Math.hypot(i%N-center,(i/N|0)-center)*cell)/140);
let renderers;
function create(unveil,seed,event,reduced,saved){
 let s=saved?.seed??seed;
 function rand(){s=Math.imul(s,1664525)+1013904223>>>0;return s/4294967296}
 const gauss=()=>(rand()+rand()+rand()+rand()-2)*1.69;
 const n=unveil?17400:11700,quota=4096;
 // Each release leaves less open rim. The exposed lip slopes toward the
 // carving, so sand can slide back and bury part of it after a stroke.
 let drift=saved?.drift??0,freeAt=.18,steep=0,exits=[],gone=0,rotation=0;
 const wake=new Float32Array(80);
 function orient(){
    steep=1-Math.exp(-drift/4.8);
    freeAt=Math.round(18-11*steep)*.01;
    exits=[];
    if(!unveil||!drift)return;
    const count=drift%3===0?1:2;
    const aperture=.077+.61*Math.exp(-drift/3.2);
    const start=tilt*3+batch*2.39996;
    for(let j=0;j<count;j++){
      const a=start+j*(Math.PI+.38*sin(batch)),w=Math.PI*aperture/count;
      exits.push({a,start:a,w,x:cos(a),y:sin(a),cut:cos(w)})
    }
 }
 // The falling stream turns the sluice. It stays still until sand
 // passes through and follows the total outflow, independent of frame rate.
 function turnLip(){
    rotation=(batch%2?1:-1)*tau*.87*steep*steep*gone/n;
    for(const g of exits){g.a=g.start+rotation;g.x=cos(g.a);g.y=sin(g.a)}
 }
 function opening(x,y,d){
   for(let i=0;i<exits.length;i++){
     const g=exits[i];if(g.x*x+g.y*y>=d*g.cut)return true
   }
   return false
 }
 function flare(x,y,side,i){
   if(i%14)return;
   const j=Math.floor((Math.atan2(y,x)/tau+.5)*80)%80;
   wake[j]=side
 }
 const newField=()=>new Float32Array(n);
 const X=newField(),Y=newField(),U=newField(),V=newField(),C=new Uint8Array(n),H=field(),tmp=field(),soil={a:field(),b:field()};
 const sparkles=[],gusts=[],paints=renderers??=[surface(2),surface(3),surface(4)];
 let still=0,dirty=true,skin=null,clock=0,active=0,hint=true,since=0,rate=0;
 const plants=[{x:0,y:0,count:0,spent:0,flash:0,beat:0},{x:0,y:0,count:0,spent:0,flash:0,beat:0}];
 let refill=0,pair=false,batch=0,success=0,mask=null,maskSize=0,insect=null,tilt=0,wings=0,covered=1,baseCover=1;
 
 function save(pack=true){
  // A saved frame contains the velocities too, so changing tabs mid-bloom
  // resumes a flight. Pack the four float arrays without a decimal conversion.
  const bytes=new Uint8Array(n*17);let p=0;
  for(const a of [X,Y,U,V,C]){bytes.set(new Uint8Array(a.buffer),p);p+=a.byteLength}
  let str=bytes;
  if(pack){
    if(bytes.toBase64)str=bytes.toBase64();
    else {let raw='';for(let i=0;i<p;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));str=btoa(raw)}
  }
  return {seed:s,str,drift,refill,pair,batch,success,tilt,wings,baseCover,plants:plants.map(a=>({...a})),hint,active}
 }
 function restore(o){
  let t=o.str;
  if(typeof t==='string'){
    if(Uint8Array.fromBase64)t=Uint8Array.fromBase64(t);
    else {const a=atob(t);t=new Uint8Array(a.length);for(let i=0;i<t.length;i++)t[i]=a.charCodeAt(i)}
  }
  if(t.length!==17*n)throw Error('Surface mismatch');
  let p=0;
  for(const a of [X,Y,U,V,C]){const b=new Uint8Array(a.buffer);b.set(t.subarray(p,p+b.length));p+=b.length}
  ;({refill,pair,batch,success,tilt,wings,baseCover,hint,active}=o);
  o.plants.forEach((q,k)=>Object.assign(plants[k],q));
  if(unveil){makeWings();orient()}
 }
 function deposit(){
  const a=soil.a,b=soil.b;a.fill(0);b.fill(0);gone=0;
  for(let i=0;i<n;i++){
   if(C[i]>1){gone++;continue;}
   const x=X[i]/cell+center,y=Y[i]/cell+center,xx=x|0,yy=y|0,j=xx+yy*N,q=x-xx,r=y-yy,m=C[i]?b:a;
   m[j]+=(1-q)*(1-r);m[j+1]+=q*(1-r);m[j+N]+=(1-q)*r;m[j+N+1]+=q*r;
  }
  smoothField(a,tmp);smoothField(b,tmp);
  for(let j=0;j<S;j++)H[j]=a[j]+b[j];
  smoothField(H,tmp);
  if(unveil){
    let total=0,weight=0;
    for(let i=0;i<S;i++){
       const h=H[i];if(!h)continue;
       total+=mask[i]*min(1,h*1.43);
       weight+=h*bed[i]
    }
    // A deep pile still weighs on folded wings even if it occupies only
    // a small part of their silhouette. Weight falls to zero at the lip.
    const mix=.58*steep;
    covered=(1-mix)*total/maskSize+mix*min(1,weight/n);
    turnLip()
  }
  dirty=true
 }
 function makeWings(){
  insect=cache(630);const c=insect.getContext('2d',{willReadFrequently:true});
  c.setTransform(3,0,0,3,315,315);c.rotate(tilt);Treasure.draw(c,batch,0,0);
  const im=c.getImageData(0,0,630,630).data;
  mask=field();maskSize=0;
  for(let j=0;j<S;j++){
   const x=Math.round((j%N-center)*cell*3/2.84+315),y=Math.round(((j/N|0)-center)*cell*3/2.84+315);
   if(x<0||y<0||x>=630||y>=630)continue;
   maskSize+=mask[j]=im[(x+y*630)*4+3]/255;
  }
 }
 function bury(again=false){
   tilt=(rand()-.5)*.5;makeWings();orient();wake.fill(0);C.fill(0);
   const z=rand()*1.45-.76,bend=rand()-.5;
   for(let i=0;i<n;i++){
      const a=i%3===0?1:0;
      const u=gauss()*(a?125:79),v=gauss()*(a?58:81)+sin(u*.016)*31+bend*50;
      const x=u*cos(z)-v*sin(z),y=v*cos(z)+u*sin(z),m=min(1,(255+75*rand())/sqrt(x*x+y*y));
      const px=x*m,py=y*m;
      if(again){
       U[i]=(px-X[i])*5.85;V[i]=(py-Y[i])*5.85
      }else{X[i]=px;Y[i]=py}
   }
   if(again){active=1.5;refill=.48}
   deposit();baseCover=again?.78:max(.55,covered);success=0
 }
 function dunes(){
  const g=(rand()-.5)*.78;
  for(let i=0;i<n;i++){
   const j=i<4980?0:i<8360?1:2;
   const a=-2.36+g+j*tau/3,t=gauss()*.29,phi=a+t;
   const r=min(315,max(144,221+gauss()*30+sin(t*7)*16+15*t));
   X[i]=cos(phi)*r;Y[i]=sin(phi)*r;
  }
  deposit()
 }
 if(saved){restore(saved);deposit()}else if(unveil)bury();else dunes();
 function fireworks(x,y,k){
   for(let i=0;i<(reduced?16:96);i++){
     const a=rand()*tau,mag=40+rand()*176;
     sparkles.push({x,y,k,a,dx:mag*cos(a),dy:mag*sin(a),r:rand()*5+1,t:-rand()*.2,life:.52+rand()*.8})
   }
 }
 // Nothing is dispensed after a swipe. A full flower turns all the grains
 // it ate into the pollen of its partner. More than two blooms' worth of
 // sand circulates, so neither flower can starve the other permanently.
 function blossom(k){
  const q=plants[k];q.flash=1;q.spent++;success++;
  fireworks(q.x,q.y,k);
  event('win',q.x,q.y,k);
  if(!pair){
   const a=rand()*tau;
   plants[1].x=cos(a)*165;plants[1].y=sin(a)*165;
   pair=true
  }
 }
 function seedOut(k){
  const p=plants[k],other=plants[1-k],a=Math.atan2(other.y,other.x);
  const phi=a+(rand()>.5?1:-1)*(1.15+rand()*.76);
  for(let i=0;i<n;i++){
    if(C[i]!==k+2)continue;
    C[i]=1-k;
    const z=phi+(i%2?0:2.69)+gauss()*.315;
    const rad=min(314,max(148,225+gauss()*29));
    X[i]=p.x+cos(z)*51;Y[i]=p.y+sin(z)*51;
    U[i]=(cos(z)*rad-X[i])*6.25;V[i]=(sin(z)*rad-Y[i])*6.25;
  }
  p.count=0;
  const angle=a+Math.PI+(rand()-.5)*1.48,d=103+rand()*41;
  p.x=cos(angle)*d;p.y=sin(angle)*d;
  active=1.6;
 }
 function advect(dt,pointers){
  const flows=[];
  for(const p of pointers){
   const dx=p.x-p.px,dy=p.y-p.py,m=sqrt(dx*dx+dy*dy),v=min(1,80/(m+.01));
   if(m>0.01)flows.push({x:p.px,y:p.py,dx,dy,v,inv:1/(m*m),f:0});
   if((!p.moved&&p.age>.085)||(!p.moved&&p.up)||(!p.moved&&p.down)){
     const f=clamp(p.age/.91);
     const mag=p.down?86:p.up?(p.age<.22?260:0):(2400+3200*f)*dt;
     if(mag)flows.push({x:p.x,y:p.y,f:mag,r:1/(unveil?5400+6890*f:8500+16000*f)});
   }
  }
  const bank=unveil&&drift>0&&refill<=0&&!wings;
  const startSlide=216-50*steep, gravity=(3000+1700*steep)*dt;
  const damp=exp(-6*dt),ds=(1-damp)/6,w=1-exp(-dt*19),drag=dt*dt*2100;
  let energy=0;
  for(let i=0;i<n;i++){
    const k=C[i];if(k>1)continue;
    let x=X[i],y=Y[i],u=U[i],v=V[i];
    for(let j=0;j<flows.length;j++){
       const p=flows[j];
       let dx=x-p.x,dy=y-p.y;
       if(p.f){
         const rr=dx*dx+dy*dy,z=1-rr*p.r*.39;
         if(z>0){const h=p.f*z*z/sqrt(rr+50);
           u+=h*dx;v+=h*dy}
       }else{
         const t=clamp((dx*p.dx+dy*p.dy)*p.inv);
         dx-=p.dx*t;dy-=p.dy*t;
         const rr=dx*dx+dy*dy,fall=1-rr/(unveil?17300:26200);
         if(fall<=0)continue;
         const a=fall*fall*(3-2*fall),du=p.dx*a*(unveil?1.28:1.06),dv=p.dy*a*(unveil?1.28:1.06);
         x+=du;y+=dv;
         const ratio=1/(dt+.012);
         u+=(du*ratio*p.v*.36-a*u)*w;v+=(dv*ratio*p.v*.36-a*v)*w;
       }
    }
    const m=((X[i]/cell+center+.5)|0)+((Y[i]/cell+center+.5)|0)*N;
    const sx=H[m-1]-H[m+1],sy=H[m-N]-H[m+N],slope=sx*sx+sy*sy;
    if(slope>1.32){
     const slip=(1-1.32/slope)*min(.085,drag*.081)/sqrt(slope);
     x+=sx*slip;y+=sy*slip;
    }
    if(!unveil){
     const target=plants[k],dx=target.x-x,dy=target.y-y,r2=dx*dx+dy*dy;
     const reach=130+68*clamp((target.count/quota-.78)*6);
     if(r2<reach*reach&&target.count<quota){
       if(r2<40*40){
          C[i]=k+2;
          target.count++;target.beat=1;
          if(target.count===quota)blossom(k);
          else if(target.count%512===0)event('petal',x,y,k);
          continue;
       }
       const d=sqrt(r2),strength=clamp((reach-d)/35),a=strength*(1-exp(-dt*14));
       u+=((dx*.95+dy*.32)*630/d-u)*a;v+=((dy*.95-dx*.32)*630/d-v)*a;
     }
    }
    if(bank){
     const d2=x*x+y*y;
     if(d2>startSlide*startSlide){
       const d=sqrt(d2),open=opening(x,y,d);
       if(open&&d>315){C[i]=3;flare(x,y,1,i);continue}
       // Piles slide down the rim. The gaps are sloped in the other
       // direction, drawing nearby grains through the lip.
       if(!open||d>221){
         const a=open ? -gravity*.62*clamp((d-221)/60) : gravity*clamp((d-startSlide)/110);
         u-=x/d*a;v-=y/d*a
       }
     }
    }
    const vv=u*u+v*v;
    if(vv>5200000){const r=2280/sqrt(vv);u*=r;v*=r}
    x+=u*ds;y+=v*ds;u*=damp;v*=damp;
    const ll=x*x+y*y;
    if(ll>339*339){
     if(bank&&opening(x,y,sqrt(ll))){C[i]=3;flare(x,y,1,i);continue}
     if(bank)flare(x,y,-1,i);
     const r=1/sqrt(ll),nx=x*r,ny=y*r,bounce=max(0,u*nx+v*ny)*(bank?1.58:1.18);
     u-=nx*bounce;v-=ny*bounce;
     const edge=337-i%13*.32;
     x=nx*edge;y=ny*edge;
    }
    if(abs(u)+abs(v)<.4)u=v=0;
    X[i]=x;Y[i]=y;U[i]=u;V[i]=v;
    energy+=abs(u)+abs(v)
  }
  rate=energy/n;
  if(rate>2.8)active=max(active,.26);
  deposit();
 }
 function step(dt,inputs){
   clock+=dt;since+=dt;refill-=dt;
   if(unveil)for(let j=0;j<wake.length;j++)wake[j]*=exp(-dt*3);
   if(inputs.length){
    active=1.14;since=0;hint=false;
    for(const p of inputs){
     if(!p.moved&&p.down)gusts.push({x:p.x,y:p.y,t:0});
    }
   }
   for(let i=gusts.length-1;i>=0;i--)if((gusts[i].t+=dt)>.49)gusts.splice(i,1);
   for(let i=sparkles.length-1;i>=0;i--){const p=sparkles[i];if((p.t+=dt)>p.life)sparkles.splice(i,1)}
   if(!unveil){
     for(let k=0;k<2;k++){
       const p=plants[k];p.beat=max(0,p.beat-dt*2.65);
       if(p.flash>0){
        p.flash=max(0,p.flash-dt*(reduced?2.5:1.15));if(!p.flash)seedOut(k)
       }
     }
   }else if(wings>0){
     wings+=dt;
     if(wings>(reduced?.74:1.86)){batch++;drift++;wings=0;bury(true);since=0}
   }
   if(active>0){
     still=0;active-=dt;
     advect(dt,inputs);
     if(unveil&&!wings&&refill<=0&&covered<freeAt&&(!drift||(since>.29&&rate<45))){
       wings=.001;fireworks(0,0,batch%4);event('win',0,0,batch);success++;
       for(let j=0;j<n;j++){
         if(C[j]===3)continue;
         const z=740/(sqrt(X[j]*X[j]+Y[j]*Y[j])+1);
         U[j]+=X[j]*z;V[j]+=Y[j]*z
       }
     }
   }else{rate=0;if(still<2){still++;dirty=true}}
 }
 function progress(){
  return unveil?(wings?1:refill>0?0:clamp((1-covered)/(1-freeAt))):max(plants[0].count,plants[1].count)/quota
 }
 // A fixed scale for each carving lets the score visibly slip backward
 // with the grains. The target is also the physical release threshold.
 function status(){
   const goal=Math.round(100-freeAt*100);
   return {value:wings?100:refill>0?0:Math.min(100,Math.floor(100-100*covered)),goal,color:0,drift,won:wings>0,settling:!wings&&covered<freeAt&&drift>0}
 }
 function lip(c){
  if(!unveil||!exits.length)return;
  const t=reduced?.16:clock;
  c.save();c.lineCap='round';c.lineJoin='round';
  ring(c,344,'#06161de3',13);
  ring(c,344,'#83513e',6);
  ring(c,341,'#d49663',1.3);
  for(const h of exits){
    const {a,w}=h;
    const arc=(r,col,width)=>{
      c.beginPath();c.arc(0,0,r,a-w,a+w);stroke(c,col,width)
    };
    arc(350,'#071f25',29);arc(349,'#98561d',22);
    arc(348,'#e89636',17);arc(348,'#ffdb67',12);arc(347,'#fff8cd',4.5);
    arc(364,'#ffbe5b',1.5);
    for(const e of [-w,w]){
      c.save();c.rotate(a+e);c.translate(348,0);
      halo(c,0,0,24,'#ffb931',.84);
      circle(c,0,0,10,'#441e10');circle(c,0,0,7,'#ffba4a');
      spark(c,0,0,9,'#fff9d0');c.restore()
    }
    const n=2*Math.floor(w*2.35)+1;
    for(let j=0;j<n;j++){
      c.save();c.rotate(a+2*w*((j+.5)/n-.5));
      for(let m=0;m<2;m++){
        const p=(t*1.08+m*.5)%1,x=305+p*34;
        c.globalAlpha=.42+.57*Math.sin(p*Math.PI);
        c.beginPath();c.moveTo(x-7,-9);c.lineTo(x,0);c.lineTo(x-7,9);
        stroke(c,'#71380a',5.8);stroke(c,'#fff4ae',3.2)
      }
      c.restore()
    }
  }
  for(let j=0;j<wake.length;j++){
    const z=wake[j];if(Math.abs(z)<.065)continue;
    c.save();c.rotate((j+.5)*tau/80-Math.PI);c.globalAlpha=Math.abs(z);
    if(z>0){
       halo(c,347,0,35,'#ffd449',.88);
       if(!reduced)for(let i=0;i<7;i++){
          const f=(clock*1.26+i*.393+j*.155)%1;
          circle(c,343+f*49,14*sin(i*6.2+j+f*2),2.7*(1-f)+.5,i%2?'#fff8c3':'#ffc258')
       }
    }else{
       halo(c,341,0,39,'#ff5631',.96);
       c.beginPath();c.arc(0,0,345,-.042,.042);stroke(c,'#ff8a76',7);
       if(j%2===0){
         const d=reduced?325:290-z*42;
         c.beginPath();c.moveTo(d+7,-7);c.lineTo(d,0);c.lineTo(d+7,7);
         stroke(c,'#57152b',5);stroke(c,'#ffb49b',2.7)
       }
    }
    c.restore()
  }
  c.restore()
 }
 function nudge(c,t){
   // Show a stroke from a real covered patch toward its nearer exit.
   let best=-1,x=0,y=0,gate=exits[0];
   for(let j=0;j<S;j+=3){
     if(mask[j]<.4||H[j]<.16)continue;
     const dx=((j%N)-center)*cell,dy=((j/N|0)-center)*cell;
     for(const g of exits){
        const score=Math.min(4,H[j])+(dx*g.x+dy*g.y)*.007;
        if(score>best){best=score;gate=g;x=dx;y=dy}
     }
   }
   if(best>=0){
     const u=gate.x*339,v=gate.y*339,d=max(1,Math.hypot(x-u,y-v));
     const sx=x+(x-u)*92/d,sy=y+(y-v)*92/d,r=min(1,311/max(1,Math.hypot(sx,sy)));
     Art.hint(c,sx*r,sy*r,u,v,t,reduced)
   }
 }
 function dust(c){
  c.save();
  for(let i=0;i<n;i+=13){
    const k=C[i];if(k>1)continue;
    const u=U[i],v=V[i],v2=u*u+v*v;
    if(v2<680)continue;
    const f=clamp(v2/200000),z=i*.0693%1,d=(.016+z*.105);
    const x=X[i]-u*d,y=Y[i]-v*d-sin(z*3.14)*14*f;
    if(i%286===0){
      c.save();c.globalAlpha=f*.36;c.translate(x,y);c.rotate(Math.atan2(v,u));
      c.drawImage(dabs[k],-86,-52,179,104);c.restore()
    }
    c.globalAlpha=(.22+.63*f)*(1-z*.6);
    if(i%4===0){
      c.beginPath();c.moveTo(x,y);c.lineTo(x-u*.012,y-v*.012);stroke(c,tones[k][0],1.2)
    }else{c.fillStyle=tones[k][i%2];c.fillRect(x,y,1.5+z,1.5+z)}
  }
  c.restore()
 }
 function draw(c,low=false){
  const t=reduced?0:clock;
  if(unveil){
   const f=reduced?0:smooth((wings-.8)/.98);
   c.save();c.globalAlpha*=1-smooth(refill/.31);c.translate(43*sin(f*4),-f*639);
   c.scale(1+.08*sin(wings*3),1+.08*sin(wings*3));
   halo(c,0,0,315,'#0079a5',.24+.48*progress());
   if(!wings||reduced)c.drawImage(insect,-298.2,-298.2,596.4,596.4);
   else{c.rotate(tilt+.12*sin(wings*4));c.scale(2.84,2.84);Treasure.draw(c,batch,t*1000,smooth(wings/.42))}
   c.restore()
  }else{
   for(let k=0;k<(pair?2:1);k++){
     const p=plants[k];halo(c,p.x,p.y,158,tones[k][2],.18+.14*p.beat)
   }
  }
  if(dirty){
    skin=paints[still>0?2:low?0:1](soil);dirty=false
  }
  const start=-(center*cell+cell*.5*N/skin.width);
  c.drawImage(skin,start,start,N*cell,N*cell);
  if(!reduced&&active>0)dust(c);
  if(!unveil)for(let k=0;k<(pair?2:1);k++){
    const p=plants[k],f=p.count/quota,j=p.flash;
    const r=79+16*f+4*p.beat+(reduced?0:2.5*sin(t*2.7-k)+49*sin(j*Math.PI));
    if(j&&!reduced){
       c.save();c.globalAlpha=smooth(j*2.1);
       halo(c,p.x,p.y,212,tones[k][1],.57);c.translate(p.x,p.y);
       ring(c,90+(1-j)*175,tones[k][0],3*j);c.restore()
    }
    Art.flower(c,k,p.x,p.y,r,f,t,j)
  }
  for(const g of gusts){
   if(reduced)break;const a=g.t/.49;
   c.save();c.globalAlpha=.8*(1-a)**2;c.translate(g.x,g.y);ring(c,11+86*a,'#fff9cb',2.4);c.restore()
  }
  for(const p of sparkles){
   if(p.t<0)continue;
   const f=p.t/p.life,d=1-(1-f)**3;
   c.save();c.globalAlpha=(1-f*f)*smooth(f*11);c.translate(p.x+p.dx*d,p.y+p.dy*d+40*f*f);
   c.rotate(p.a+f*2);spark(c,0,0,p.r*(1-f*.6),tones[p.k][0]);c.restore()
  }
  if((hint||(!success&&since>4))&&!wings&&active<=0){
    if(unveil){
       if(exits.length){if(drift<=2||since>9)nudge(c,t)}
       else if(hint)Art.hint(c,-38,-12,172,-128,t,reduced);
       else if(batch<2){
         let i0=0,z=0;
         for(let i=0;i<S;i+=3){
           const v=mask[i]*H[i];
           if(v>z){z=v;i0=i}
         }
         const px=((i0%N)-center)*cell,py=((i0/N|0)-center)*cell;
         c.save();c.translate(px,py);
         const u=reduced?.53:(clock*.72)%1;
         c.globalAlpha=.94*smooth(u*12)*smooth(4*(1-u));
         ring(c,16,'#382012aa',7);ring(c,16,'#fffced',3.5);
         circle(c,0,0,10,'#fffcedcc');
         for(let j=0;j<8;j++){
            c.rotate(tau/8);const l=23+u*91;
            c.beginPath();c.moveTo(l-9,-6);c.lineTo(l,0);c.lineTo(l-9,6);
            stroke(c,'#35251eaf',5.4);stroke(c,'#ffffe4',2.6)
         }
         c.restore()
       }
    }
    else{
     let best=0,pt=null;
     for(let i=0;i<n;i+=30){
       if(C[i]>=2)continue;
       const m=((X[i]/cell+center+.5)|0)+((Y[i]/cell+center+.5)|0)*N;
       const a=C[i]?soil.b[m]:soil.a[m];
       if(a>best){best=a;pt=i}
     }
     if(pt!=null){
       const q=plants[C[pt]],dx=X[pt]-q.x,dy=Y[pt]-q.y,d=65/sqrt(dx*dx+dy*dy);
       Art.hint(c,X[pt],Y[pt],q.x+dx*d,q.y+dy*d,t,reduced)
     }
    }
  }
 }
 return {step,draw,save,progress,lip,gates:()=>exits,status:unveil?status:null}
}
return {create};
})();
