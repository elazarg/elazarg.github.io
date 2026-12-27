'use strict'
const $=s=>document.querySelector(s), main=$('main'), modal=$('#modal'), chart=$('#chart')
const defaults=[
 ['Dangerous Woman','Ariana Grande',134,236,3],['Supergirl','Reamonn',116,246],['Umbrella','Rihanna',87,276],['Wild Horses','The Rolling Stones',70.5,343],['Let It Go','Idina Menzel · Frozen',137,225],["How Far I’ll Go","Auliʻi Cravalho · Moana",84,163]
].map(([title,artist,bpm,seconds,meter=4],id)=>({title,artist,bpm,seconds,meter,id}))
const key='setlist-v1', esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const fmt=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
let list=JSON.parse(localStorage.getItem(key)||'null')||defaults, song, offline=false, installEvent
function save(){try{localStorage.setItem(key,JSON.stringify(list))}catch{alert('השמירה נכשלה. יש לייצא גיבוי לפני סגירה.')}}
function status(){if($('#status'))$('#status').textContent=offline?'● זמין אופליין':'○ ללא אישור מטמון'}
if('serviceWorker' in navigator && location.protocol!='file:'){
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{offline=true;status()}).catch(console.warn)
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e})
function popup(html){modal.innerHTML='<button class="close" onclick="modal.close()">✕</button>'+html;modal.showModal()}
for(const d of [modal,chart])d.onclick=e=>{if(e.target===d && (e.clientY<d.getBoundingClientRect().top||e.clientY>d.getBoundingClientRect().bottom))d.close()}
const picks=[
 ['ariana-grande/dangerous-woman-chords-1823499',1],
 ['reamonn/supergirl-chords-409507',2],
 ['rihanna/umbrella-chords-531916',1],
 ['the-rolling-stones/wild-horses-chords-860978',3],
 ['misc-cartoons/frozen-let-it-go-chords-1445224',1],
 ['misc-cartoons/moana-how-far-ill-go-chords-1899528',1]
]
function recommendation(s,compact=false){
 const i=defaults.findIndex(d=>d.title===s.title&&d.artist===s.artist)
 if(i<0)return ''
 const [slug,v]=picks[i],label='Ultimate Guitar · '+s.title+' · V'+v
 return '<a dir="ltr" target="_blank" rel="noopener noreferrer" aria-label="'+esc(label)+'" title="'+esc(label)+'" style="display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:54px;border-radius:10px;background:#263329;text-decoration:none;font:bold 14px Arial;padding:6px" href="https://tabs.ultimate-guitar.com/tab/'+slug+'">'+(compact?'UG ↗':'Ultimate Guitar · Chords · V'+v+' ↗')+'</a>'
}
function home(){
 stop();song=null;window.scrollTo(0,0)
 main.innerHTML=`<header><span id="status" class="green"></span><div class="brand row" dir="ltr"><img src="192.png" alt="">SETLIST</div></header>
 <div class="hero row"><div><h1>הסט שלי</h1><small>${list.length} שירים · ${list.filter(s=>s.text).length} עם אקורדים</small></div><button class="primary" onclick="edit(-1)">＋ שיר חדש</button></div>
 ${list.map((s,i)=>`<div class="row" dir="ltr"><button style="min-width:0" dir="ltr" class="song" onclick="openSong(${i})"><span class="num">${String(i+1).padStart(2,'0')}</span><span><b>${esc(s.title)}</b><small>${esc(s.artist)}</small></span><span class="tempo">${s.speed||s.bpm} BPM<small dir="rtl">${s.text?'<span class="green">לנגינה ◀</span>':'＋ אקורדים'}</small></span></button>${recommendation(s,true)}</div>`).join('')}
 <input hidden id="files" multiple type="file" accept=".pdf,.txt,.cho,.chordpro,.pro,.crd" onchange="batch([...this.files]);this.value=''"><nav><button onclick="$('#files').click()">ייבוא PDF / טקסט</button><button onclick="install()">התקנה</button><button onclick="backup()">ייצוא סט</button><button onclick="$('#load').click()">ייבוא סט</button></nav>
 <small>UG ↗ פותח ישירות את העיבוד הנבחר ב־Ultimate Guitar.</small><input hidden id="load" type="file" accept=".json">
 <div id="info"><small>הדפים וההגדרות נשמרים בדפדפן הזה. להעברה לטלפון או לגיבוי, ייצאו את הסט וייבאו אותו באפליקציה המותקנת.</small>
 <details><summary>מקורות ורישיונות</summary><p>קצב ומשך משוערים לפי SongBPM. בחלק מהשירים הקצב מוצג בחצי מהירות ספירה.</p>${defaults.map(s=>`<p><a href="${sources[s.id]}" target="_blank" rel="noopener">${s.title}</a></p>`).join('')}<a href="pdf-license.txt">PDF.js · Apache 2.0</a> · <a href="chords-license.txt">Guitar shapes · David Rubert · MIT</a></details></div>`
 status()
 $('#load').onchange=async e=>{
 try{const a=JSON.parse(await e.target.files[0].text())
 if(!Array.isArray(a)||!a.length||!a.every(s=>typeof s.title==='string'&&typeof s.artist==='string'&&(!s.text||typeof s.text==='string')&&['bpm','seconds','meter'].every(k=>Number.isFinite(s[k])&&s[k]>0)&&['speed','shift','capo','size','id'].every(k=>s[k]==null||Number.isFinite(s[k]))))throw Error()
 if(confirm('להחליף את הסט המקומי בסט מהקובץ? מומלץ לייצא גיבוי קודם.')){list=a;save();home()}
 }catch{alert('נדרש קובץ JSON שיוצא מהשירון')}}
}
function backup(){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(list,null,2)],{type:'application/json'}));a.download='setlist.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function install(){
 if(installEvent){installEvent.prompt();installEvent=null;return}
 popup('<h2>התקנה בטלפון</h2><p>ב־iPhone פתחו ב־Safari ובחרו שיתוף ← הוספה למסך הבית.</p><p>באנדרואיד פתחו ב־Chrome ובחרו בתפריט ⋮ התקנת אפליקציה או הוספה למסך הבית.</p><p>פתחו מהסמל עם אינטרנט, המתינו לסימון הירוק ״זמין אופליין״ ואז בדקו במצב טיסה. כדאי לייבא את הסט אחרי ההתקנה.</p>')
}
if(location.hash==='#stage')history.replaceState({},'',location.pathname)
function openSong(i){if(!list[i].text)return edit(i); if(!song)history.pushState({},'','#stage');stage(i)}
window.onpopstate=()=>{modal.close();chart.close();home()}
function edit(i){
 stop()
 const s=list[i]||{title:'',artist:'',bpm:100,seconds:180,meter:4}
 popup(`<h2>${esc(s.title)||'שיר חדש'}</h2>${recommendation(s)||(s.title?'<a target="_blank" rel="noreferrer" href="https://www.ultimate-guitar.com/search.php?search_type=title&amp;value='+encodeURIComponent(s.artist.split(' · ')[0]+' '+s.title.replaceAll('’',"'"))+'">חיפוש ב־Ultimate Guitar ↗</a>':'')}<form>
 <div class="row"><label>שם השיר<input dir="auto" required name="title" value="${esc(s.title)}"></label><label>מבצע<input name="artist" dir="auto" value="${esc(s.artist)}"></label></div>
 <div class="row"><label>BPM<input type="number" name="bpm" required min="20" max="400" step=".1" value="${s.bpm}"></label><label>משך (דק׳:שנ׳)<input dir="ltr" name="duration" required pattern="[0-9]+:[0-5][0-9]" value="${fmt(s.seconds)}"></label><label>פעימות בתיבה<input type="number" name="meter" min="1" max="16" required value="${s.meter}"></label></div>
 <label>דף אקורדים<textarea name="text" dir="ltr" spellcheck="false" required placeholder="הדביקו דף עם אקורדים מעל המילים או בפורמט ChordPro">${esc(s.text)}</textarea></label>
 <select name="mode"><option value="page">גלילה לפי משך</option><option value="bars" ${s.mode==='bars'?'selected':''}>תיבות לפי BPM</option></select> <button type="button" onclick="$('#txt').click()">פתיחת קובץ</button><input hidden type="file" id="txt" accept=".pdf,.txt,.cho,.chordpro,.pro,.crd">
 <p>במצב תיבות, הפרידו תיבות בסימן | וכתבו כותרות כמו [Verse] בשורה נפרדת. כל תיבה נמשכת לפי מספר הפעימות שהוגדר. יש לכתוב חזרות במלואן.</p>
 <nav><button class="primary">שמירה ונגינה</button><button type="button" onclick="modal.close()">ביטול</button></nav></form>`)
 const f=$('form')
 $('#txt').onchange=async e=>{const file=e.target.files[0];try{f.elements.text.value=await extract(file)}catch{return alert("לא ניתן לקרוא את הקובץ. יש לבחור PDF עם טקסט או קובץ טקסט.")};if(!f.elements.title.value)f.elements.title.value=file.name.replace(/\.[^.]+$/,'')}
 f.onsubmit=e=>{
 e.preventDefault();let a=Object.fromEntries(new FormData(f)),[m,sec]=a.duration.split(':').map(Number)
 if(!a.text.trim()||!a.title.trim()||!(m*60+sec))return alert('צריך למלא שם, משך ודף אקורדים')
 if(a.mode==='bars'&&!a.text.includes('|'))return alert('יש לסמן תיבות באמצעות |')
 if(i<0)i=list.length
 list[i]={...s,...a,bpm:+a.bpm,meter:+a.meter,seconds:m*60+sec,speed:s.bpm===+a.bpm?s.speed:null}
 save();modal.close();openSong(i)
 }
}
const sharp='C C# D D# E F F# G G# A A# B'.split(' '),flat='C Db D Eb E F Gb G Ab A Bb B'.split(' ')
const pitch=n=>({Cb:11,'B#':0,Fb:4,'E#':5}[n]??Math.max(sharp.indexOf(n),flat.indexOf(n)))
function parse(c){return c.replaceAll('♯','#').replaceAll('♭','b').match(/^([A-G][b#]?)((?:maj|min|m|M|sus|add|dim|aug|alt|no|omit|Δ|ø|°|[0-9b#+()-])*)(?:\/([A-G][b#]?))?$/)}
let names,offset,positions,bars=[],pos=0,running=false,start=0,frame,lock,previous
function chord(c){
 let p=parse(c);if(!p)return esc(c)
 let n=(pitch(p[1])+offset+120)%12,b=p[3]?(pitch(p[3])+offset+120)%12:null
 let label=names[n]+p[2]+(b===null?'':'/'+names[b])
 return '<button class="ch" dir="ltr" data-c="'+label+'">'+label+'</button>'
}
function tokens(l){return l.split(/([\s|,:]+)/).map(chord).join('')}
function line(l){
 const trim=l.trim()
 if(/^\[[^\]]+\]$/.test(trim)&&!parse(trim.slice(1,-1))||/^\{.*\}$/.test(trim)||/^(verse|chorus|intro|outro|bridge|solo|pre-chorus)\b/i.test(trim))return '<div class="section">'+esc(trim.replace(/^[\[{]|[\]}]$/g,''))+'</div>'
 if(song.mode==='bars'&&l.includes('|'))return '<div>'+l.split('|').filter(v=>v.trim()).map(v=>'<span class="bar">'+tokens(v.trim())+'</span>').join('')+'</div>'
 let parts=l.split(/(\[[^\]]+\])/g)
 if(parts.some(t=>t.startsWith('[')&&parse(t.slice(1,-1))))return '<div>'+parts.map(t=>t.startsWith('[')&&parse(t.slice(1,-1))?chord(t.slice(1,-1)):esc(t)).join('')+'</div>'
 let words=trim.split(/[\s|,:]+/).filter(Boolean)
 let isChord=words.some(parse)&&words.every(t=>parse(t)||/^(x\d+|N.C.|[-%./]+|\d+x|\[.*\])$/i.test(t))
 return isChord?'<div class="line">'+tokens(l)+'</div>':'<div dir="auto" style="white-space:pre-wrap;overflow-wrap:anywhere">'+(esc(l)||'<br>')+'</div>'
}
function diagram(c,j=0){
 let [,root,q,b]=parse(c),n=pitch(root)
 q=({m:'minor',min:'minor',M:'major',M7:'maj7',sus:'sus4','+':'aug','°':'dim',min7:'m7','ø':'m7b5'}[q]||q||'major')
 let variants=shapes[n][q]
 if(b){
 let bass=pitch(b)
 let exact=q==='major'&&(shapes[n]['/'+sharp[bass]]||shapes[n]['/'+flat[bass]])
 variants=exact||variants?.filter(([base,f])=>{let i=f.findIndex(v=>v>=0);return ([4,9,2,7,11,4][i]+(f[i]?base+f[i]-1:0))%12===bass})
 }
 let content='<p>אין תרשים מדויק לאקורד הזה במאגר.</p>'
 if(variants?.length){
 const [base,frets,fingers]=variants[j]
 let svg='<svg viewBox="0 0 224 204" fill="white" font-size="15" text-anchor="middle">'
 for(let k=0;k<=5;k++){
 let x=40+k*32,y=32+k*32,v=frets[k]
 svg+='<path stroke="#899394" d="M'+x+' 32v160 M40 '+y+'h160"/>'
 if(v<=0)svg+='<text x="'+x+'" y="22">'+(v?'×':'○')+'</text>'
 }
 frets.forEach((v,k)=>{if(v>0){let x=40+k*32,y=16+v*32;svg+='<circle fill="#baff68" cx="'+x+'" cy="'+y+'" r="13"/><text x="'+x+'" y="'+(y+5)+'" fill="#101415">'+(fingers[k]||'')+'</text>'}})
 content=svg+'<text x="15" y="53">'+base+'</text></svg><div dir="ltr">'+frets.map(v=>v<0?'×':v?v+base-1:0).join(' · ')+'</div><small>משמאל לימין מהמיתר העבה לדק · המספרים בעיגולים הם האצבעות</small>'+(variants.length>1?'<nav><button id="alt">אצבוע נוסף ('+(j+1)+'/'+variants.length+')</button></nav>':'')
 }
 chart.innerHTML='<button class="close" onclick="chart.close()">✕</button><h2 dir="ltr">'+c+'</h2>'+content
 if($('#alt'))$('#alt').onclick=()=>diagram(c,(j+1)%variants.length)
 if(!chart.open)chart.showModal()
}
function page(text){
 let lines=text.replaceAll('\t','    ').split(/\r?\n/),html=''
 let cols=Math.max(16,Math.floor(($('#sheet').clientWidth-14)/((song.size||20)*.84*.608)))
 for(let i=0;i<lines.length;i++){
 let l=lines[i],markup=line(l)
 if(!markup.startsWith('<div class="line">')){html+=markup;continue}
 let next=lines[i+1]||'',lyrics=''
 if(next.trim()&&line(next).startsWith('<div dir="auto"')&&!/[א-ת]/.test(next)){lyrics=next;i++}
 while(l.length||lyrics.length){
 let end=Math.max(l.length,lyrics.length),cut=Math.min(cols,end)
 if(end>cols){
 while(cut>cols*.45&&((l[cut]&&l[cut-1]&&l[cut]!==' '&&l[cut-1]!==' ')||(lyrics[cut]&&lyrics[cut-1]&&lyrics[cut]!==' '&&lyrics[cut-1]!==' ')))cut--
 if(cut<=cols*.45){cut=cols;while(l[cut]&&l[cut-1]&&l[cut]!==' '&&l[cut-1]!==' ')cut++}
 }
 let top=l.slice(0,cut),bottom=lyrics.slice(0,cut),row='',last=0,used=0
 for(let match of top.matchAll(/[^\s|,:]+/g)){
 let c=match[0],tag=chord(c),gap=top.slice(last,match.index),width=tag.replace(/<[^>]+>/g,'').length
 row+=esc(gap.trim()?gap:' '.repeat(Math.max(last?1:0,match.index-used)))+tag
 used=Math.max(match.index,used+(last?1:0))+width;last=match.index+c.length
 }
 if(top.trim())html+='<div class="line">'+row+esc(top.slice(last))+'</div>'
 if(bottom.trim())html+='<div class="line">'+esc(bottom)+'</div>'
 l=l.slice(cut);lyrics=lyrics.slice(cut)
 }
 }
 return html
}
function easy(){
 const roots=song.text.split(/[\s|,\[\]]+/).map(parse).filter(Boolean)
 if(!roots.length)return
 let best=-Infinity
 for(let k=0;k<=7;k++){
 let score=-k*.15
 for(let [,r,q] of roots){
 let root=sharp[(pitch(r)+(song.shift||0)+24-k)%12]
 if((/^m(?!aj)/.test(q)?['A','E','D']:['C','A','G','E','D']).includes(root))score++
 }
 if(score>best){best=score;song.capo=k}
 }
 render()
}
function stage(i){
 stop();song=list[i];pos=0;window.scrollTo(0,0)
 main.innerHTML=`<header><button onclick="history.back()">סט ›</button><strong dir="auto" id="pageTitle">${esc(song.title)}</strong><button onclick="edit(${i})">עריכה</button></header>
 <div class="row tools" dir="ltr"><button id="minus" aria-label="הורדת חצי טון">−</button><b class="green" id="shift"></b><button id="plus" aria-label="העלאת חצי טון">＋</button>
 <select aria-label="סימני היתק" id="spell"><option value="auto">♯/♭</option><option value="sharp">♯</option><option value="flat">♭</option></select>
 <select id="capo" aria-label="קאפו">${Array.from({length:12},(_,k)=>'<option value="'+k+'">Capo '+k+'</option>').join('')}</select>
 <button id="font">Aa</button><button onclick="easy()">קאפו נוח</button><button id="reset">איפוס</button></div>
 <div id="sheet" dir="ltr"><article></article></div>
 <footer><div dir="ltr"><span id="time"></span><input id="seek" aria-label="מיקום" type="range" min="0" max="10000" value="0"></div>
 <div dir="ltr"><button id="rewind" aria-label="להתחלה">↤</button><button class="primary" id="play">▶ גלילה</button><button style="white-space:nowrap" id="bpm"></button><button id="next">הבא</button></div></footer>`
 $('#sheet').onclick=e=>{if(e.target.dataset.c)diagram(e.target.dataset.c)}
 $('#minus').onclick=()=>{song.shift=Math.max(-11,(song.shift||0)-1);render()}
 $('#plus').onclick=()=>{song.shift=Math.min(11,(song.shift||0)+1);render()}
 $('#spell').onchange=e=>{song.spell=e.target.value;render()}
 $('#capo').onchange=e=>{song.capo=+e.target.value;render()}
 $('#font').onclick=()=>{song.size=({20:24,24:28,28:16,16:20})[song.size||20];render()}
 $('#reset').onclick=()=>{Object.assign(song,{shift:0,capo:0,spell:'auto',size:20,speed:null});render()}
 $('#rewind').onclick=()=>{stop();pos=0;paint()}
 $('#play').onclick=toggle
 $('#next').onclick=()=>{stop();openSong((i+1)%list.length)}
 $('#seek').oninput=e=>{pos=e.target.value/10000;sync();paint()}
 $('#bpm').onclick=tempo
 let sheet=$('#sheet')
 sheet.addEventListener('wheel',stop);sheet.addEventListener('touchmove',stop)
 sheet.onscroll=()=>{if(!running&&Math.abs(sheet.scrollTop-previous)>1){pos=sheet.scrollTop/Math.max(1,sheet.scrollHeight-sheet.clientHeight);paint(false)}}
 render()
}
function render(){
 offset=(song.shift||0)-(song.capo||0)
 let first=song.text.split(/[\s|\[\]]+/).map(parse).find(Boolean)
 let tonic=first?(pitch(first[1])+offset+120+(/^m(?!aj)/.test(first[2])?3:0))%12:0
 names=song.spell==='flat'||song.spell!=='sharp'&&[1,3,5,8,10].includes(tonic)?flat:sharp
 $('#shift').textContent=(song.shift>0?'+':'')+(song.shift||0)
 $('#spell').value=song.spell||'auto';$('#capo').value=song.capo||0
 $('#bpm').textContent=(song.speed||song.bpm)+' BPM'
 $('#sheet').style.fontSize=(song.size||20)+'px'
 $('article').innerHTML=page(song.text)
 bars=[...document.querySelectorAll('.bar')];save();resize();sync()
}
function resize(){if(!song)return
 $('#sheet').style.setProperty('--top',$('#sheet').getBoundingClientRect().top+'px');paint()}
window.addEventListener('resize',()=>{if(song)render()})
function duration(){return (bars.length?bars.length*song.meter*60:song.seconds*song.bpm)/(song.speed||song.bpm)}
function sync(){start=performance.now()-pos*duration()*1000}
function paint(scroll=true){
 let sheet=$('#sheet'),y=(sheet.scrollHeight-sheet.clientHeight)*pos
 if(bars.length){
 let k=Math.min(bars.length-1,Math.floor(pos*bars.length)),bar=bars[k]
 if(!bar.classList.contains('active')){$('.active')?.classList.remove('active');bar.classList.add('active')}
 y=bar.offsetTop-sheet.offsetTop-sheet.clientHeight*.22
 }
 if(scroll){sheet.scrollTop=y;previous=sheet.scrollTop}
 $('#seek').value=pos*10000;$('#time').textContent=fmt(pos*duration())+' / '+fmt(duration())
}
function tick(){if(!running)return;pos=Math.min(1,(performance.now()-start)/1000/duration());paint();if(pos>=1)stop();else frame=requestAnimationFrame(tick)}
function stop(){
 running=false;cancelAnimationFrame(frame);lock?.release();lock=null
 if($('#play'))$('#play').textContent='▶ גלילה'
}
async function toggle(){
 if(running)return stop()
 if(pos>=1)pos=0
 running=true;$('#play').textContent='Ⅱ עצירה';sync();tick()
 try{let l=await navigator.wakeLock.request('screen');if(running)lock=l;else l.release()}catch{}
}
function tempo(){
 popup('<h2>קצב גלילה</h2><div class="row" dir="ltr"><button id="slow">−</button><input id="rate" aria-label="BPM" type="number" step=".1" min="20" max="400"><button id="fast">＋</button></div><nav><button id="tap">הקשת קצב</button><button id="orig">מקורי · '+song.bpm+'</button><button class="primary" onclick="modal.close()">סיום</button></nav><p>הקצב נשמר לשיר הזה. קאפו משנה את צורות האקורדים תוך שמירה על גובה הצליל של הלהקה.</p>')
 const rate=$('#rate');rate.value=song.speed||song.bpm
 function set(v){if(v>=20&&v<=400){song.speed=+v;rate.value=v;$('#bpm').textContent=v+' BPM';sync();paint();save()}}
 rate.onchange=()=>set(+rate.value);$('#slow').onclick=()=>set(+rate.value-1);$('#fast').onclick=()=>set(+rate.value+1);$('#orig').onclick=()=>set(song.bpm)
 let taps=[];$('#tap').onclick=()=>{let t=performance.now();if(t-taps.at(-1)>3000)taps=[];taps.push(t);if(taps.length>6)taps.shift();if(taps.length>1)set(Math.round(60000*(taps.length-1)/(t-taps[0])))}
}
document.onkeydown=e=>{if(song&&!modal.open&&!chart.open&&e.code==='Space'&&e.target.tagName!=='SELECT'){e.preventDefault();toggle()}}
home()
async function extract(file){
 if(!/\.pdf$/i.test(file.name))return file.text()
 const pdf=await import('./pdf.min.js')
 pdf.GlobalWorkerOptions.workerSrc='./pdf.worker.min.js'
 const doc=await pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise
 let lines=[]
 try{
 for(let p=1;p<=doc.numPages;p++){
 const page=await doc.getPage(p),rows=[]
 for(let item of (await page.getTextContent()).items){
 if(!item.str?.trim())continue
 let x=item.transform[4],y=item.transform[5],row=rows.find(r=>Math.abs(r.y-y)<2.5)
 if(!row){row={y,items:[]};rows.push(row)}
 row.items.push({x,s:item.str,w:item.width})
 }
 let all=rows.flatMap(r=>r.items),left=Math.min(...all.map(t=>t.x))
 let widths=all.filter(t=>t.s.length>4).map(t=>t.w/t.s.length).sort((a,b)=>a-b)
 let step=Math.max(3,widths[Math.floor(widths.length/2)]||6)
 for(let row of rows.sort((a,b)=>b.y-a.y)){
 let l='',end=left
 for(let {x,s,w} of row.items.sort((a,b)=>a.x-b.x)){
 l+=' '.repeat(Math.min(100,Math.max(x-end>2?1:0,Math.round((x-left)/step)-l.length)))+s;end=x+w
 }
 lines.push(l.trimEnd())
 }
 }
 }finally{await doc.destroy()}
 if(!lines.length)throw Error('scan')
 return lines.join('\n')
}
async function batch(files){
 if(!files.length)return
 popup('<h2>ייבוא דפים</h2><p>פענוח מקומי במכשיר…</p><div id="items"></div>')
 let items=$('#items'),found=[]
 const norm=s=>s.toLowerCase().replace(/[^a-z0-9א-ת]/g,'')
 for(let file of files){
 if(!modal.open||!items.isConnected)return
 let block=document.createElement('div');items.append(block)
 try{
 let t=await extract(file);if(!t.trim())throw Error()
 let title=file.name.replace(/\.[^.]+$/,''),idx=list.findIndex(s=>norm(s.title)&&norm(title).includes(norm(s.title)))
 block.innerHTML=`<label dir="auto">${esc(file.name)}</label><select style="width:100%"><option value="-2">דילוג</option><option value="-1">שיר חדש</option>${list.map((s,i)=>'<option value="'+i+'">'+esc(s.title)+(s.text?' · החלפת דף קיים':'')+'</option>').join('')}</select><details><summary>בדיקה ועריכה</summary><textarea dir="ltr">${esc(t)}</textarea></details>`
 block.querySelector('select').value=idx>=0&&list[idx].text?-2:idx;found.push({block,title})
 }catch{block.textContent=file.name+' — לא הצלחתי לקרוא טקסט. לקובץ סרוק דרוש זיהוי תווים.'}
 }
 if(!items.isConnected)return
 $('#modal p').textContent='בדקו את ההתאמה ואת יישור האקורדים. רק הטקסט נשמר.'
 let done=document.createElement('button');done.className='primary';done.textContent='שמירה לסט';items.append(done)
 done.onclick=()=>{
 let seen=new Set(),out=list.slice()
 for(let {block,title} of found){
 let i=+block.querySelector('select').value,text=block.querySelector('textarea').value
 if(i===-2||!text.trim())continue
 if(i===-1)out.push({title,artist:'',bpm:100,seconds:180,meter:4,text})
 else{if(seen.has(i))return alert('נבחר אותו שיר פעמיים');seen.add(i);out[i]={...list[i],text,mode:'page'}}
 }
 list=out;save();modal.close();home()
 }
}
