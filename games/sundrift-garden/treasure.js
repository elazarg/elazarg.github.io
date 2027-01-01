// Gilded cloisonné insects. Coordinates span a dish of radius 100.
const Treasure=(()=>{
'use strict';
const hp=Math.PI/2, tau=4*hp,paths=new Map();
const swatches=[
 ['#042139','#0c468b','#089ec8','#64ffe2','#dbfff5','#ee7240','#ffbc53'],
 ['#062432','#02514e','#119c77','#73f3b3','#fff6b6','#b12625','#ff884a'],
 ['#13183a','#473687','#7767eb','#52ddeb','#f5fff8','#ef5393','#ffe3cb'],
 ['#380e32','#841849','#ce3757','#ff925c','#fff6ac','#143e66','#62fff0'],
 ['#1f093f','#663798','#c357dc','#ffadd0','#fffbcc','#006969','#c4ffc8'],
 ['#2c1a25','#842927','#dc4b30','#fac444','#fff4bf','#013048','#72fff8'],
 ['#012545','#02376f','#0073ab','#3aebca','#f5ffcc','#ff6734','#fff9ad'],
 ['#07182c','#24458a','#008aae','#56e0ce','#f0ffb8','#df437d','#ffa5a3']
];
const dark='#1b111d',bronze='#854117',silk='#fee29b',outline='#040f20';
function draw(c,index=0,t=0,life=0){
 const i=(index>>>0)%8,kind=i%4,p=swatches[i];
 c.save();
 c.lineCap=c.lineJoin='round';
 const fac=kind===3?.981:1;
 c.scale(fac,fac);
 function line(x,y,u,v,...colors){
   const g=c.createLinearGradient(x,y,u,v);
   colors.forEach((q,j)=>g.addColorStop(j/(colors.length-1),q));
   return g;
 }
 const metal=(x,y,u,v)=>line(x,y,u,v,'#9e511d','#ffdf79','#fff9d9','#eeb653','#a65221','#ffd589','#fff5bc','#b36b2a');
 const trim=metal(4,-66,38,70);
 function ink(a,f,s,w=1){
   const b=typeof a==='string'?paths.get(a)||paths.set(a,new Path2D(a)).get(a):a;
   if(f){c.fillStyle=f;c.fill(b)}
   if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(b)}
   return b;
 }
 function e(x,y,a,b,f,s,w=1,ang=0){
   const path=new Path2D(); path.ellipse(x,y,a,b,ang,0,tau); return ink(path,f,s,w)
 }
 function dot(x,y,r,col){e(x,y,r,r,col)}
 function trace(d,w=1){
   ink(d,null,'#130e25ad',w*2.25);ink(d,null,trim,w)
 }
 function oval(x,y,a,b,color=p,angle=0){
   c.save();c.translate(x,y);c.rotate(angle);
   e(0,0,a+1.7,b+1.7,dark);
   e(0,0,a+1,b+1,metal(-a,-b,a,b));
   c.scale(a,b);
   const gem=c.createRadialGradient(.05,.29,0,0,.1,1.02);
   [color[4],color[3],color[2],color[1],color[0]].forEach((cl,j)=>gem.addColorStop([0,.27,.47,.74,1][j],cl));
   e(0,0,1,1,gem,outline,.16);
   e(-.18,-.49,.66,.33,line(0,-.93,0,-.19,'#ffffffd8','#ffffff00'),null,0,-.31);
   e(-.42,-.55,.18,.12,'#fffdf2',null,0,-.38);
   e(.36,.51,.32,.062,'#fffcbcbd',null,0,-.57);c.restore();
 }
 function edge(path,base,details,n=1){
   const b=ink(path,base,outline,4.5*n);
   ink(b,null,trim,3.25*n);
   ink(b,null,'#53301e',1.15*n);
   c.save();c.clip(b);
   ink(b,null,p[0],6*n);
   ink(b,null,trim,4.45*n);
   ink(b,null,'#482719',1.9*n);
   details();
   c.restore();ink(b,null,trim,.88*n);
 }
 function spots(points,col=p[4]){
   for(const [x,y,a,b,angle] of points)e(x,y,a,b,col,outline,.62,angle||0)
 }
 const accent=['#200e22',p[5],p[5],p[6],'#fff5c1'];
 function eye(x,y,a,b,ang){
   c.save();c.translate(x,y);c.rotate(ang);
   e(0,0,a,b,p[0],trim,1.25);
   e(.1,0,a*.77,b*.82,line(-a,-b,a,b,p[4],p[5],p[6],'#fff4af'));
   e(-.65,-.45,a*.53,b*.55,outline,trim,.9);
   e(.1,1.1,a*.3,b*.32,p[2]);
   dot(-1.7,-1.8,1.4,'#fff');c.restore();
 }
 // Each knot has a metal border, a contrasting inner lattice, and pooled light.
 function butterfly(){
   edge('M5 -4 Q39 -5 72 6 Q78 19 68 27 Q69 36 59 39 Q58 49 48 50 Q43 57 37 56 Q30 60 23 56 Q13 51 5 25Z',
     line(7,7,51,56,p[0],p[2],p[3],p[1],p[0]),()=>{
       ink('M6 3 Q43 10 74 25 L73 66 H4Z',line(46,14,18,60,p[1],p[0],p[1]));
       ink('M7 4 C40 -6 53 -4 68 10 C58 19 57 30 44 30 Q34 45 20 40Z',
          line(8,-1,38,38,p[0],p[2],p[3],p[1]),trim,1.15);
       trace('M6 8 Q50 4 71 22 M7 4 Q49 12 58 43 M6 2 Q33 16 47 56 M5 2 Q25 19 30 60',.89);
       eye(47,22,10,12,.73);
       spots([[63,19,2,4,.38],[57,31,2.2,4,.64],[46,39,2.5,4,.9],[35,45,2.6,3.6,1.12],[24,48,2,3,1.3]]);
       for(let j=0;j<7;j++)dot(18+j*3.35,31-j*1.8,.76,silk)
     });
   edge('M5 4 Q10 -26 32 -46 Q49 -64 69 -61 Q72 -49 78 -43 Q74 -36 84 -28 Q80 -19 88 -12 Q83 -3 87 2 Q80 16 64 15 Q46 14 32 12 Q16 12 5 4Z',
     line(20,12,56,-56,p[1],p[0],p[1],p[0]),()=>{
       ink('M6 2 Q12 -24 34 -43 Q49 -54 59 -53 C50 -32 80 -33 66 -18 Q78 -8 63 0 Q60 8 38 8 Q19 8 6 2Z',line(2,5,65,-27,p[0],p[1],p[2],p[3],p[2]),trim,1.05);
       ink('M13 -7 Q26 -37 54 -49 Q38 -29 13 -7 M17 1 Q42 -21 61 -9 Q47 -1 17 1','#f8fff94b');
       trace('M6 1 Q27 -28 64 -52 M7 1 Q31 -25 69 -35 M6 1 Q32 -15 70 -20 M9 0 Q44 -8 72 -4 M10 1 Q44 5 62 6',.82);
       spots([[64,-49,2,5,-.05],[69,-40,2.4,4,-.31],[75,-29,2.6,4.6,-.46],[78,-18,2.2,4.3,-.22],[80,-7,2,3.6,-.14],[76,3,3.1,2.3,-.67],[65,9,3,1.6,0],[55,10,1.5,1.1,0]]);
       eye(47,-26,9.7,12.6,.76);
       for(let j=0;j<6;j++)dot(26+5*j,4-j*.46,1.1,p[4])
     });
 }
 function scarab(){
   edge('M13 -20 C27 -20 53 -53 65 -60 C76 -48 81 -34 83 -19 C88 3 76 30 63 39 C58 46 45 53 30 52 Q22 41 13 18Z',
    line(8,-10,85,8,p[1],p[2],p[3],p[1],p[0]),()=>{
     for(let k=0;k<11;k++){
       c.save();c.translate(19,-9);c.rotate((k-4)*.213);
       const path='M0 0 Q13 -1 30 -3 Q54 -8 83 -7 L81 3 Q50 7 29 3Z';
       ink(path,k%2?line(20,4,69,7,p[0],p[1],p[2],p[1]):line(11,3,64,6,p[2],p[0],p[3],p[1]),trim,1.06);
       ink('M22 0 Q40 -2 55 -3 L38 0Z','#eefff97d');
       e(52,0,3,1.5,silk,outline,.55);c.restore()
     }
     ink('M15 -20 Q44 -30 56 -13 Q59 7 45 15 Q40 25 28 28 L10 18Z',line(5,-21,57,8,p[0],p[2],p[1],p[0]),trim,1.4);
     eye(41,-6,8,10,.31);
   });
   trace('M4 -33 Q9 -49 26 -55 L24 -68 M17 24 Q32 41 26 52 L34 71 L27 75',2.85);
   ink('M5 -29 Q17 -49 17 -54 Q10 -60 14 -73 Q20 -61 24 -60 Q25 -42 13 -28Z',trim,dark,.99);
   ink('M4 -14 C19 -18 36 -9 32 16 Q31 43 6 60 Q0 45 1 11Z',line(0,13,32,16,p[0],p[3],p[2],p[0]),trim,2.1);
   trace('M5 -6 Q24 0 10 50 M13 -9 Q34 3 17 44',1.13);
   for(let n=0;n<6;n++)dot(26-n*n*.37,2+n*5.2,1.17,silk)
 }
 function dragonfly(){
   edge('M4 0 C25 -1 64 17 73 39 Q75 55 58 51 Q30 44 4 9Z',
     line(15,-7,61,53,p[0],p[1],p[3],p[2],p[1],p[0]),()=>{
       trace('M9 7 Q39 16 71 45 M7 5 Q42 31 62 49 M12 6 Q49 8 74 40');
       for(let n=0;n<8;n++)ink('M'+(30+n*5)+' '+(6+n*2.35)+'l-10 37',null,'#0923477e',.68);
       eye(57,33,6.6,10,-.8)
     });
   edge('M4 -12 Q55 -61 80 -37 Q96 -19 61 -10 Q41 -3 4 -3Z',
    line(11,-22,84,-20,p[0],p[2],p[3],p[1],p[0]),()=>{
      trace('M6 -9 Q40 -37 85 -32 M6 -9 Q48 -18 76 -20 M8 -6 Q46 -6 83 -27');
      for(let n=0;n<10;n++)ink('M'+(20+n*6)+' -41 l6 13 -3 8 6 14',null,'#0a1a4388',.78);
      ink('M17 -18 Q47 -46 65 -35 Q45 -35 17 -18','#e0ffff56');
      eye(64,-26,7,9,1.15)
    });
 }
 function moth(){
   edge('M5 -1 Q44 -21 65 11 Q67 24 55 36 Q37 55 46 79 Q35 78 29 52 Q10 51 5 15Z',
      line(4,2,47,66,p[1],p[3],p[2],p[1],p[0]),()=>{
        ink('M5 12 Q24 39 45 30 Q56 28 65 12 L78 55 L43 84 L11 47Z',line(25,12,35,54,p[1],p[2],p[0]),trim,1.15);
        trace('M6 8 Q25 14 33 40 Q39 69 47 80 M7 4 Q35 9 47 47 M7 4 Q29 10 58 26');
        eye(37,22,10.7,12,.26);
        spots([[22,37,1.6,3.3,.45],[30,42,1.5,2.7,.63],[40,38,2,3,.91],[50,33,1.6,3,.87]]);
      });
   edge('M4 1 Q6 -14 25 -36 C47 -60 68 -55 85 -33 Q64 -34 64 -12 Q61 8 34 8 Q20 8 4 1Z',
     line(10,6,35,-52,p[0],p[2],p[3],p[1],p[0]),()=>{
       ink('M5 1 Q31 -36 55 -40 Q48 -29 59 -20 Q45 -16 49 -6 Q29 2 5 1Z',line(3,0,54,-30,p[1],p[3],p[4],p[2]),trim,1.32);
       trace('M6 0 Q25 -26 63 -39 M5 1 Q14 -10 61 -19 M6 2 Q32 0 54 -7');
       eye(36,-19,7.5,9,.82);
       spots([[27,-33,1.23,3.6,.74],[35,-40,1.59,3.6,.99],[45,-44,1.5,3.2,1.26],[55,-45,1.36,2.4,1.55],[67,-40,1.5,3.3,-.94]]);
     });
 }
 const pulse=life*Math.sin(t*.024);
 for(const side of [1,-1]){
   c.save();c.scale(side,1);
   if(kind!==1){
     const path=kind===3?'M1 -17 Q9 -48 31 -51':'M2 -23 Q7 -48 26 -55 Q32 -56 31 -50';
     trace(path,1.5);
     if(kind===3){
       for(let j=0;j<9;j++){
         const x=6+j*2.65,y=-31-j*3+j*j*.084;
         ink('M'+x+' '+y+'l-1 '+(-4-5*Math.sin(j*.38)),null,trim,1.55)
       }
     }
     oval(30,-51,2.15,3.35,accent,.49)
   }
   c.scale(1-life*(.27+.21*Math.cos(t*.024)),1);c.rotate(pulse*.067);
   [butterfly,scarab,dragonfly,moth][kind]();c.restore()
 }
 const lng=kind===2?73:kind===1?48:40;
 for(let j=7;j>=0;j--){
   const r=kind===1?6:kind===2?3.75:6.1;
   e(0,9+j*(lng-9)/7,r-j*.32,kind===2?6.5:5.8,line(-r,0,r,0,p[0],p[2],p[3],p[1],p[0]),trim,1.4)
 }
 oval(0,-23,kind===1?11:7.1,9,p);
 for(const side of [1,-1])oval(side*(kind===1?9:6),-25,2.36,3.48,accent,side*.46);
 oval(0,-6,kind===1?15:8.5,kind===1?14:13.3,kind===1?accent:p);
 for(let j=0;j<3;j++)dot(0,11+j*5.25,1.17,'#ffdc91');
 // Reflections on the enamel. Static glints also survive a cached render.
 const highlights=[[[0,-12,4.8],[-58,-37,3.5],[47,10,3.2],[-28,31,2.2],[75,-4,2.9]],
 [[-4,-12,4.4],[-53,-24,3.2],[51,-2,3.6],[12,41,2.6],[-26,22,2.4]],
 [[0,-12,3.9],[-51,-24,3.1],[60,26,3.3],[32,-29,2.5],[-40,24,2.1]],
 [[0,-13,4.4],[-45,-20,3.2],[48,13,3.5],[32,-38,2.4],[-36,42,2.1]]][kind];
 for(const [x,y,r] of highlights){
   c.save();
   if(x!==0){c.scale(1-life*(.27+.21*Math.cos(t*.024)),1);c.rotate(Math.sign(x)*pulse*.067)}
   c.translate(x,y);c.scale(r,r);c.rotate(.18);
   const halo=c.createRadialGradient(0,0,0,0,0,1.8);
   halo.addColorStop(0,'#fffcd7ba');halo.addColorStop(1,'#fff7aa00');
   dot(0,0,1.8,halo);
   ink('M0 -1.4 Q.08 -.06 1.16 0Q.08 .08 0 1.4Q-.08 .08 -1.16 0Q-.08 -.06 0 -1.4','#fffdf2');
   c.restore()
 }
 c.restore();
}
return {draw};
})();
