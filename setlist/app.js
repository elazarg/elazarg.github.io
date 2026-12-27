'use strict'
const he=localStorage.getItem('setlist-language')==='he'
const tr=(en,il)=>he?il:en
document.documentElement.lang=he?'he':'en'
document.documentElement.dir=he?'rtl':'ltr'
function language(){localStorage.setItem('setlist-language',he?'en':'he');location.reload()}
const $=s=>document.querySelector(s), main=$('main'), modal=$('#modal'), chart=$('#chart')
const defaults=[
 ['Dangerous Woman','Ariana Grande',134,236,3],['Supergirl','Reamonn',116,246],['Umbrella','Rihanna',87,276],['Wild Horses','The Rolling Stones',70.5,343],['Let It Go','Idina Menzel · Frozen',137,225],["How Far I’ll Go","Auliʻi Cravalho · Moana",84,163]
].map(([title,artist,bpm,seconds,meter=4],id)=>({title,artist,bpm,seconds,meter,id}))
const key='setlist-v1', esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const fmt=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
let list=JSON.parse(localStorage.getItem(key)||'null')||defaults, song, offline=false, installEvent
function save(){try{localStorage.setItem(key,JSON.stringify(list))}catch{alert(tr('Storage full. Export a backup before closing.','השמירה נכשלה. יש לייצא גיבוי לפני סגירה.'))}}
function status(){if($('#status'))$('#status').textContent=offline?tr('● Offline ready','● זמין אופליין'):tr('○ Not cached','○ ללא אישור מטמון')}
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
 main.innerHTML=`<header><span id="status" class="green"></span><button class="lang" onclick="language()">${he?"English":"עברית"}</button><div class="brand row" dir="ltr"><img src="192.png" alt="">SETLIST</div></header>
 <div class="hero row"><div><h1>${tr('My set','הסט שלי')}</h1><small>${list.length}${tr(' songs · ',' שירים · ')}${list.filter(s=>s.text).length}${tr(' ready',' עם אקורדים')}</small></div><button class="primary" onclick="edit(-1)">${tr('＋ New song','＋ שיר חדש')}</button></div>
 ${list.map((s,i)=>`<div class="row" dir="ltr"><button style="min-width:0" dir="ltr" class="song" onclick="openSong(${i})"><span class="num">${String(i+1).padStart(2,'0')}</span><span><b>${esc(s.title)}</b><small>${esc(s.artist)}</small></span><span class="tempo">${s.speed||s.bpm} BPM<small dir="auto">${s.text?tr('<span class="green">Play ▶</span>','<span class="green">לנגינה ◀</span>'):tr('Add chart','＋ אקורדים')}</small></span></button>${recommendation(s,true)}</div>`).join('')}
 <input hidden id="files" multiple type="file" accept="${formats}" onchange="batch([...this.files]);this.value=''"><nav><button class="primary" onclick="$('#files').click()">${tr('Import charts','ייבוא PDF / טקסט')}</button><button onclick="install()">${tr('Install','התקנה')}</button><button onclick="backup()">${tr('Export set','ייצוא סט')}</button><button onclick="$('#load').click()">${tr('Restore set','ייבוא סט')}</button></nav>
 <small>UG ↗ ${tr('opens the selected chart. Import PDF, image, Word, text or ChordPro.','פותח ישירות את העיבוד הנבחר ב־Ultimate Guitar.')}</small><input hidden id="load" type="file" accept=".json">
 <div id="info"><small>${tr('Charts stay on this device. Export your set to back it up or move it to your phone. Check scanned charts for recognition errors.','הדפים וההגדרות נשמרים בדפדפן הזה. להעברה לטלפון או לגיבוי, ייצאו את הסט וייבאו אותו באפליקציה המותקנת.')}</small>
 <details><summary>${tr('Credits & licenses','מקורות ורישיונות')}</summary><p>${tr('Estimated tempo and length from SongBPM. Some songs use half-time.','קצב ומשך משוערים לפי SongBPM. בחלק מהשירים הקצב מוצג בחצי מהירות ספירה.')}</p>${defaults.map(s=>`<p><a href="${sources[s.id]}" target="_blank" rel="noopener">${s.title}</a></p>`).join('')}<a href="pdf-license.txt">PDF.js · Apache 2.0</a> · <a href="ocr-license.txt">Tesseract · Apache 2.0</a> · <a href="fflate-license.txt">fflate · MIT</a> · <a href="chords-license.txt">Guitar shapes · David Rubert · MIT</a></details></div>`
 status()
 $('#load').onchange=async e=>{
 try{const a=JSON.parse(await e.target.files[0].text())
 if(!Array.isArray(a)||!a.length||!a.every(s=>typeof s.title==='string'&&typeof s.artist==='string'&&(!s.text||typeof s.text==='string')&&['bpm','seconds','meter'].every(k=>Number.isFinite(s[k])&&s[k]>0)&&['speed','shift','capo','size','id'].every(k=>s[k]==null||Number.isFinite(s[k]))))throw Error()
 if(confirm(tr('Replace your set with this backup? Export your current set first.','להחליף את הסט המקומי בסט מהקובץ? מומלץ לייצא גיבוי קודם.'))){list=a.map(s=>{let copy={...s};delete copy.body;delete copy.meta;delete copy.format;return copy});migrate();save();home()}
 }catch{alert(tr('Choose a Setlist JSON backup.','נדרש קובץ JSON שיוצא מהשירון'))}}
}
function backup(){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(list,null,2)],{type:'application/json'}));a.download='setlist.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function install(){
 if(installEvent){installEvent.prompt();installEvent=null;return}
 popup(he?'<h2>התקנה בטלפון</h2><p>ב־iPhone פתחו ב־Safari ובחרו שיתוף ← הוספה למסך הבית.</p><p>באנדרואיד פתחו ב־Chrome ובחרו בתפריט ⋮ התקנת אפליקציה או הוספה למסך הבית.</p><p>פתחו מהסמל עם אינטרנט, המתינו לסימון הירוק ״זמין אופליין״ ואז בדקו במצב טיסה. כדאי לייבא את הסט אחרי ההתקנה.</p>':'<h2>Install Setlist</h2><p>On iPhone, open Safari → Share → Add to Home Screen.</p><p>On Android, open Chrome → ⋮ → Install app or Add to Home screen.</p><p>Launch once online and wait for Offline ready. Import your backup on the installed app.</p>')
}
if(location.hash==='#stage')history.replaceState({},'',location.pathname)
function openSong(i){if(!list[i].text)return edit(i); if(!song)history.pushState({},'','#stage');stage(i)}
window.onpopstate=()=>{modal.close();chart.close();home()}
function edit(i){
 stop()
 const s=list[i]||{title:'',artist:'',bpm:100,seconds:180,meter:4}
 popup(`<h2>${esc(s.title)||tr('New song','שיר חדש')}</h2>${recommendation(s)||(s.title?'<a target="_blank" rel="noreferrer" href="https://www.ultimate-guitar.com/search.php?search_type=title&amp;value='+encodeURIComponent(s.artist.split(' · ')[0]+' '+s.title.replaceAll('’',"'"))+'">'+tr('Search Ultimate Guitar ↗','חיפוש ב־Ultimate Guitar ↗')+'</a>':'')}<nav>${s.text?'<button type="button" id="exportCho">ChordPro ↓</button>':'<button type="button" id="paste" class="primary">'+tr("Paste & play","הדבקה ונגינה")+'</button>'}<button type="button" id="pickFile">${tr("Open file","פתיחת קובץ")}</button></nav><form>
 <div class="row"><label>${tr('Title','שם השיר')}<input dir="auto" required name="title" value="${esc(s.title)}"></label><label>${tr('Artist','מבצע')}<input name="artist" dir="auto" value="${esc(s.artist)}"></label></div>
 <div class="row"><label>BPM<input type="number" name="bpm" required min="20" max="400" step=".1" value="${s.bpm}"></label><label>${tr('Length (m:ss)','משך (דק׳:שנ׳)')}<input dir="ltr" name="duration" required pattern="[0-9]+:[0-5][0-9]" value="${fmt(s.seconds)}"></label><label>${tr('Beats / bar','פעימות בתיבה')}<input type="number" name="meter" min="1" max="16" required value="${s.meter}"></label></div>
 <label>${tr('Source chart','דף אקורדים')}<textarea name="text" dir="ltr" spellcheck="false" required placeholder="${tr('Paste a chord sheet or ChordPro','הדביקו דף אקורדים או ChordPro')}">${esc(s.text)}</textarea></label>
 <select name="mode"><option value="page">${tr('Scroll by length','גלילה לפי משך')}</option><option value="bars" ${s.mode==='bars'?'selected':''}>${tr('Bars by BPM','תיבות לפי BPM')}</option></select><input hidden type="file" id="txt" accept="${formats}">
 <p>${tr('For bar timing use | between bars and write repeats in full. Use [Verse] or [Chorus] on separate lines.','במצב תיבות, הפרידו תיבות בסימן | וכתבו כותרות כמו [Verse] בשורה נפרדת. כל תיבה נמשכת לפי מספר הפעימות שהוגדר. יש לכתוב חזרות במלואן.')}</p>
 <nav><button class="primary">${tr('Format & play','שמירה ונגינה')}</button><button type="button" onclick="modal.close()">${tr('Cancel','ביטול')}</button></nav></form>`)
 const f=$('form')
 if($('#exportCho'))$('#exportCho').onclick=()=>exportSong(i)
 if($('#paste'))$('#paste').onclick=()=>pasteInto(i)
 $('#pickFile').onclick=()=>$('#txt').click()
 $('#txt').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 const btn=$('#pickFile');btn.textContent=tr('Reading…','קורא…')
 try{
 let text=await readFile(file)
 if(!f.isConnected)return
 fillText(text,file.name)
 if(scanned.has(file))btn.textContent=tr('Review scan','בדיקת סריקה')
 else if(!s.text&&i>=0&&chartChords(prepare({},text,true)).length)f.requestSubmit()
 }catch{alert(tr('Cannot read file. Try text or an image.','לא ניתן לפענח את הקובץ.'))}
 finally{if(!scanned.has(file))btn.textContent=tr('Open file','פתיחת קובץ')}
 }
 f.onsubmit=e=>{
 e.preventDefault();let a=Object.fromEntries(new FormData(f)),[m,sec]=a.duration.split(':').map(Number)
 if(!a.text.trim()||!a.title.trim()||!(m*60+sec))return alert(tr('Enter a title, duration and chart.','צריך למלא שם, משך ודף אקורדים'))
 if(a.mode==='bars'&&!a.text.includes('|'))return alert(tr('Separate bars using |','יש לסמן תיבות באמצעות |'))
 if(i<0)i=list.length
 let next={...s,...a,bpm:+a.bpm,meter:+a.meter,seconds:m*60+sec,speed:s.bpm===+a.bpm?s.speed:null}
 try{prepare(next,a.text,!s.text||s.text!==a.text)}catch{return alert(tr("Empty chart","דף ריק"))}
 list[i]=next;save();modal.close();openSong(i)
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
function diagram(c,j=0){
 let [,root,q,b]=parse(c),n=pitch(root)
 q=({m:'minor',min:'minor',M:'major',M7:'maj7',sus:'sus4','+':'aug','°':'dim',min7:'m7','ø':'m7b5'}[q]||q||'major')
 let variants=shapes[n][q]
 if(b){
 let bass=pitch(b)
 let exact=q==='major'&&(shapes[n]['/'+sharp[bass]]||shapes[n]['/'+flat[bass]])
 variants=exact||variants?.filter(([base,f])=>{let i=f.findIndex(v=>v>=0);return ([4,9,2,7,11,4][i]+(f[i]?base+f[i]-1:0))%12===bass})
 }
 let content=tr('<p>No exact diagram available.</p>','<p>אין תרשים מדויק לאקורד הזה במאגר.</p>')
 if(variants?.length){
 const [base,frets,fingers]=variants[j]
 let svg='<svg viewBox="0 0 224 204" fill="white" font-size="15" text-anchor="middle">'
 for(let k=0;k<=5;k++){
 let x=40+k*32,y=32+k*32,v=frets[k]
 svg+='<path stroke="#899394" d="M'+x+' 32v160 M40 '+y+'h160"/>'
 if(v<=0)svg+='<text x="'+x+'" y="22">'+(v?'×':'○')+'</text>'
 }
 frets.forEach((v,k)=>{if(v>0){let x=40+k*32,y=16+v*32;svg+='<circle fill="#baff68" cx="'+x+'" cy="'+y+'" r="13"/><text x="'+x+'" y="'+(y+5)+'" fill="#101415">'+(fingers[k]||'')+'</text>'}})
 content=svg+'<text x="15" y="53">'+base+'</text></svg><div dir="ltr">'+frets.map(v=>v<0?'×':v?v+base-1:0).join(' · ')+'</div><small>'+tr('Low E to high E · Numbers show fingers','משמאל לימין מהמיתר העבה לדק · המספרים בעיגולים הם האצבעות')+'</small>'+(variants.length>1?'<nav><button id="alt">'+tr('Next shape','אצבוע נוסף')+' ('+(j+1)+'/'+variants.length+')</button></nav>':'')
 }
 chart.innerHTML='<button class="close" onclick="chart.close()">✕</button><h2 dir="ltr">'+c+'</h2>'+content
 if($('#alt'))$('#alt').onclick=()=>diagram(c,(j+1)%variants.length)
 if(!chart.open)chart.showModal()
}
function easy(){chooseCapo(song);render()}
function chooseCapo(song){
 const roots=chartChords(song)
 if(!roots.length)return
 let best=-Infinity
 for(let k=0;k<=7;k++){
 let score=-k*.15-(k===song.sourceCapo?0:.25)
 for(let [,r,q] of roots){
 let root=sharp[(pitch(r)+(song.sourceCapo||0)+(song.shift||0)+24-k)%12]
 if((/^m(?!aj)/.test(q)?['A','E','D']:['C','A','G','E','D']).includes(root))score++
 }
 if(score>best){best=score;song.capo=k}
 }
}
function stage(i){
 stop();song=list[i];pos=0;window.scrollTo(0,0)
 main.innerHTML=`<header><button onclick="history.back()">${tr('‹ Set','סט ›')}</button><strong dir="auto" id="pageTitle">${esc(song.title)}</strong><button onclick="edit(${i})">${tr('Edit','עריכה')}</button></header>
 <div class="row tools" dir="ltr"><button id="minus" aria-label="${tr('Down one semitone','הורדת חצי טון')}">−</button><b class="green" id="shift"></b><button id="plus" aria-label="${tr('Up one semitone','העלאת חצי טון')}">＋</button>
 <select aria-label="${tr('Accidentals','סימני היתק')}" id="spell"><option value="auto">♯/♭</option><option value="sharp">♯</option><option value="flat">♭</option></select>
 <select id="capo" aria-label="${tr('Capo','קאפו')}">${Array.from({length:12},(_,k)=>'<option value="'+k+'">Capo '+k+'</option>').join('')}</select>
 <button id="font">Aa</button><button onclick="easy()">${tr('Easy capo','קאפו נוח')}</button><button id="reset">${tr('Reset','איפוס')}</button></div>
 <div id="parts" dir="ltr"></div><div id="sheet" dir="ltr"><article></article></div>
 <footer><div dir="ltr"><span id="time"></span><input id="seek" aria-label="${tr('Position','מיקום')}" type="range" min="0" max="10000" value="0"></div>
 <div dir="ltr"><button id="rewind" aria-label="${tr('Start','להתחלה')}">↤</button><button class="primary" id="play">${tr('▶ Scroll','▶ גלילה')}</button><button style="white-space:nowrap" id="bpm"></button><button id="next">${tr('Next','הבא')}</button></div></footer>`
 $('#sheet').onclick=e=>{if(e.target.dataset.c)diagram(e.target.dataset.c)}
 $('#minus').onclick=()=>{song.shift=Math.max(-11,(song.shift||0)-1);render()}
 $('#plus').onclick=()=>{song.shift=Math.min(11,(song.shift||0)+1);render()}
 $('#spell').onchange=e=>{song.spell=e.target.value;render()}
 $('#capo').onchange=e=>{song.capo=+e.target.value;render()}
 $('#font').onclick=()=>{song.size=({20:24,24:28,28:16,16:20})[song.size||20];render()}
 $('#reset').onclick=()=>{Object.assign(song,{shift:0,capo:song.sourceCapo||0,spell:'auto',size:20,speed:null});render()}
 $('#rewind').onclick=()=>{stop();pos=0;paint()}
 $('#play').onclick=toggle
 $('#next').onclick=()=>{stop();openSong((i+1)%list.length)}
 $('#seek').oninput=e=>{pos=e.target.value/10000;sync();paint()}
 $('#bpm').onclick=tempo
 let sheet=$('#sheet')
 function highlight(){
 const all=[...sheet.querySelectorAll('.part')]
 const i=all.findLastIndex(h=>h.offsetTop-sheet.offsetTop-sheet.scrollTop<=sheet.clientHeight*.26)
 const next=$('#parts').children[Math.max(i,0)]
 if(next&&!next.classList.contains('current')){
 $('#parts .current')?.classList.remove('current');next.classList.add('current')
 $('#parts').scrollLeft=Math.max(0,next.offsetLeft-105)
 }
 }
 sheet.addEventListener('scroll',highlight)
 sheet.addEventListener('wheel',stop);sheet.addEventListener('touchmove',stop)
 sheet.onscroll=()=>{if(!running&&Math.abs(sheet.scrollTop-previous)>1){pos=sheet.scrollTop/Math.max(1,sheet.scrollHeight-sheet.clientHeight);paint(false)}}
 render()
}
function render(){
 offset=(song.sourceCapo||0)+(song.shift||0)-(song.capo||0)
 let first=chartChords(song)[0]
 let tonic=first?(pitch(first[1])+offset+120+(/^m(?!aj)/.test(first[2])?3:0))%12:0
 names=song.spell==='flat'||song.spell!=='sharp'&&[1,3,5,8,10].includes(tonic)?flat:sharp
 $('#shift').textContent=(song.shift>0?'+':'')+(song.shift||0)
 $('#spell').value=song.spell||'auto';$('#capo').value=song.capo||0
 $('#bpm').textContent=(song.speed||song.bpm)+' BPM'
 $('#sheet').style.fontSize=(song.size||20)+'px'
 $('article').innerHTML=page()
 alignCues()
 const sections=[...document.querySelectorAll('.part')]
 $('#parts').innerHTML=sections.map((v,i)=>'<button data-index="'+i+'">'+esc(v.querySelector('b').textContent)+'</button>').join('')
 $('#parts button')?.classList.add('current')
 $('#parts').onclick=e=>{if(!e.target.matches('button'))return
 let dest=sections[+e.target.dataset.index],sheet=$('#sheet')
 stop();sheet.scrollTop=dest.offsetTop-sheet.offsetTop
 pos=sheet.scrollTop/Math.max(1,sheet.scrollHeight-sheet.clientHeight);previous=sheet.scrollTop;paint(false)}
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
 if($('#play'))$('#play').textContent=tr('▶ Scroll','▶ גלילה')
}
async function toggle(){
 if(running)return stop()
 if(pos>=1)pos=0
 running=true;$('#play').textContent=tr('Ⅱ Pause','Ⅱ עצירה');sync();tick()
 try{let l=await navigator.wakeLock.request('screen');if(running)lock=l;else l.release()}catch{}
}
function tempo(){
 popup(`<h2>${tr('Scroll tempo','קצב גלילה')}</h2><div class="row" dir="ltr"><button id="slow">−</button><input id="rate" aria-label="BPM" type="number" step=".1" min="20" max="400"><button id="fast">＋</button></div><nav><button id="tap">${tr('Tap tempo','הקשת קצב')}</button><button id="orig">${tr('Original ·','מקורי ·')} ${song.bpm}</button><button class="primary" onclick="modal.close()">${tr('Done','סיום')}</button></nav><p>${tr('Tempo is saved for this song. Capo changes chord shapes while keeping concert pitch.','הקצב נשמר לשיר הזה. קאפו משנה את צורות האקורדים תוך שמירה על גובה הצליל של הלהקה.')}</p>`)
 const rate=$('#rate');rate.value=song.speed||song.bpm
 function set(v){if(v>=20&&v<=400){song.speed=+v;rate.value=v;$('#bpm').textContent=v+' BPM';sync();paint();save()}}
 rate.onchange=()=>set(+rate.value);$('#slow').onclick=()=>set(+rate.value-1);$('#fast').onclick=()=>set(+rate.value+1);$('#orig').onclick=()=>set(song.bpm)
 let taps=[];$('#tap').onclick=()=>{let t=performance.now();if(t-taps.at(-1)>3000)taps=[];taps.push(t);if(taps.length>6)taps.shift();if(taps.length>1)set(Math.round(60000*(taps.length-1)/(t-taps[0])))}
}
document.onkeydown=e=>{if(song&&!modal.open&&!chart.open&&e.code==='Space'&&e.target.tagName!=='SELECT'){e.preventDefault();toggle()}}
migrate();home()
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
 if(!rows.length){scanned.add(file);lines.push(await scanPage(page));continue}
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
