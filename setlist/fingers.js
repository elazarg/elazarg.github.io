// Standalone voicings in standard tuning. Read strings from low E to high E.
const grips={
 'D/F#':['2x0232 100243','200232 100243'],
 'C/G':['332010 432010'],
 'E/G#':['4x2400 201300','4x245x 201340'],
 'B/D#':['xx1442 001342','x6444x 031110'],
 'Ab/G':['3x654x 104320','3x111x 301110'],
 'Dm/C':['x30231 030241','x3x231 030241'],
 'Dm7b5':['xx0111 000111','x5656x 013240'],
 'F':['xx3211 003211','133211 134211','xx321x 003210'],
 'Fm':['xx3111 003111','133111 134111'],
 'Bm':['x24432 013421','xx4432 003421','x2443x 013420'],
 'B':['x2444x 012340','x24442 012341'],
 'Bb':['x1333x 012340','x13331 012341'],
 'Ab':['466544 134211','xx6544 004311'],
 'Cm':['x35543 013421','xx5543 003421'],
 'C#m':['x46654 013421','xx6654 003421'],
 'F#m':['244222 134111','xx4222 003111'],
 'Gsus4':['3x0013 200014','330013 230014'],
 'Cadd9':['x32033 021034','x32030 032040'],
 'Asus4':['x02230 001230'],
 'Bm7':['x20202 010203','x24232 013121'],
 'Em7':['020000 020000','022030 023040'],
 'E7':['020100 020100']
}
const guitar=[4,9,2,7,11,4]
const qualities={major:[0,4,7],minor:[0,3,7],sus4:[0,5,7],add9:[0,2,4,7],m7:[0,3,7,10],m7b5:[0,3,6,10],7:[0,4,7,10]}
function decodeGrip(str,delta=0){
 const [f,g]=str.split(' ')
 const abs=[...f].map(v=>v==='x'?-1:+v+delta)
 const base=Math.max(...abs)<=4?1:Math.min(...abs.filter(v=>v>0))
 return [base,abs.map(v=>v<=0?v:v-base+1),[...g].map(Number)]
}
function absoluteFrets([base,frets]){return frets.map(v=>v>0?v+base-1:v)}
function playable(v,root,q,bass){
 const frets=absoluteFrets(v),fg=v[2],notes=[]
 if(frets.length!==6||fg.length!==6)return false
 for(let i=0;i<6;i++){
  if(frets[i]>=0)notes.push((guitar[i]+frets[i])%12)
  if(frets[i]>0&&!(fg[i]>=1&&fg[i]<=4))return false
  if(!fg[i])continue
  const j=fg.indexOf(fg[i])
  if(j<i&&(frets[j]!==frets[i]||frets.slice(j,i).some(x=>x<frets[i])))return false
 }
 if(bass!=null&&notes[0]!==bass)return false
 const required=qualities[q]?.map(n=>(root+n)%12)
 return !required||required.every(n=>notes.includes(n))&&notes.every(n=>required.includes(n)||n===bass)
}
function optionsFor(c){
 const match=parse(c)
 if(!match)return []
 let [,r,q,b]=match
 const root=pitch(r),bass=b?pitch(b):null
 const suffix=q, symbol=flat[root]+q+(b?'/'+flat[bass]:'')
 q=({m:'minor',min:'minor',M:'major',M7:'maj7',sus:'sus4','+':'aug','°':'dim',min7:'m7','ø':'m7b5'}[q]||q||'major')
 const opts=(grips[c]||grips[symbol]||grips[sharp[root]+suffix+(b?'/'+sharp[bass]:'')]||[]).map(x=>decodeGrip(x))
 if(b){
  const ref=({'major4':[4,'4x245x 201340'],'major7':[7,'x55433 034211'],'major11':[8,'3x654x 104320'],'minor10':[2,'8x776x 402310']})[q+((bass-root+12)%12)]
  if(ref){
   let shift=root-ref[0],min=Math.min(...absoluteFrets(decodeGrip(ref[1])).filter(x=>x>0))
   while(min+shift<1)shift+=12
   while(min+shift>12)shift-=12
   opts.push(decodeGrip(ref[1],shift))
  }
  if(q==='major')opts.push(...(shapes[root]['/'+sharp[bass]]||shapes[root]['/'+flat[bass]]||[]))
 }
 opts.push(...(shapes[root][q]||[]))
 const seen=new Set()
 return opts.filter(v=>{
  const id=absoluteFrets(v).join(',')
  if(seen.has(id)||!playable(v,root,q,bass))return false
  seen.add(id);return true
 })
}
function drawGrip(v){
 const [base,frets,fingers]=v
 const rows=Math.max(4,...frets)
 let svg='<svg viewBox="0 0 224 '+(62+rows*32)+'" fill="white" font-size="15" text-anchor="middle" aria-hidden="true">'
 for(let k=0;k<6;k++){
  const x=40+k*32,y=32+rows*32
  svg+='<path stroke="#889494" d="M'+x+' 32V'+y+'"/><text fill="#b8c4c5" y="'+(y+21)+'" x="'+x+'">'+'EADGBe'[k]+'</text>'
  if(frets[k]<=0)svg+='<text x="'+x+'" y="22">'+(frets[k]?'×':'○')+'</text>'
 }
 for(let i=0;i<=rows;i++)svg+='<path stroke="#899394" stroke-width="'+(!i&&base===1?4:1)+'" d="M40 '+(32+32*i)+'h160"/>'
 let info=[]
 for(let f=1;f<=4;f++){
  const first=fingers.indexOf(f),last=fingers.lastIndexOf(f)
  if(first<0||first===last)continue
  const y=16+frets[first]*32
  svg+='<path stroke="#9bd774" stroke-width="17" stroke-linecap="round" d="M'+(40+32*first)+' '+y+'H'+(40+32*last)+'"/>'
  info.push(tr('Barre · finger '+f+' · fret '+(base+frets[first]-1)+' · strings '+(6-first)+'–'+(6-last),'בארה · אצבע '+f+' · שריג '+(base+frets[first]-1)+' · מיתרים '+(6-first)+'–'+(6-last)))
 }
 frets.forEach((v,k)=>{if(v>0){const x=40+k*32,y=16+v*32;svg+='<circle fill="#baff68" cx="'+x+'" cy="'+y+'" r="13"/><text x="'+x+'" y="'+(y+5)+'" fill="#101415">'+fingers[k]+'</text>'}})
 return svg+'<text x="15" y="53">'+base+'</text></svg><div class="fretnums" dir="ltr">'+absoluteFrets(v).map(n=>n<0?'×':n).join(' · ')+'</div>'+info.map(t=>'<div class="barre">'+t+'</div>').join('')
}
function songShapes(){
 return [...new Set([...document.querySelectorAll('article .ch')].map(el=>el.dataset.c))]
}
function diagram(c,j){
 let variants=instruments.concert()?[]:optionsFor(c)
 const selected=Number(song.grips?.[c])||0
 if(j==null)j=variants[selected]?selected:0
 const chordList=songShapes()
 let content=tr('<p>No verified shape for this chord.</p>','<p>אין אצבוע מאומת לאקורד הזה.</p>')
 if(variants.length){
  let bass=parse(c)[3]
  content='<div class="shapeinfo">'+(song.capo?tr('Frets from capo ','שריגים מהקאפו ')+song.capo:tr('No capo','ללא קאפו'))+(bass?tr(' · Bass ',' · בס ')+bass:'')+'</div>'+drawGrip(variants[j])+
  '<small>'+tr('× mute · ○ open · 1 index · 2 middle · 3 ring · 4 little','× מושתק · ○ פתוח · 1 מורה · 2 אמה · 3 קמיצה · 4 זרת')+'</small>'+
  (variants.length>1?'<nav><button id="alt">'+tr('Next shape','אצבוע נוסף')+' '+(j+1)+'/'+variants.length+'</button><button id="prefer" '+(selected===j?'disabled':'class="primary"')+'>'+(selected===j?tr('✓ Saved','✓ נשמר'):tr('Use this shape','בחירת אצבוע'))+'</button></nav>':'')
 }
 if(instruments.concert())content='<p dir="ltr" class="pitchNotes">'+esc(instruments.tones(c))+'</p>'
 chart.innerHTML='<button class="close" onclick="chart.close()">✕</button><h2 dir="ltr">'+esc(c)+'</h2>'+content+'<div class="allgrips" dir="ltr">'+chordList.map(name=>'<button data-name="'+esc(name)+'" class="'+(name===c?'primary':'')+'">'+esc(name)+'</button>').join('')+'</div>'
 chart.querySelector('.allgrips').onclick=e=>{if(e.target.dataset.name)diagram(e.target.dataset.name)}
 if($('#alt'))$('#alt').onclick=()=>diagram(c,(j+1)%variants.length)
 if($('#prefer'))$('#prefer').onclick=()=>{song.grips={...song.grips,[c]:j};save();diagram(c,j)}
 if(!chart.open)chart.showModal()
 chart.scrollTop=0
}

