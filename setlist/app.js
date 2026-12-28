'use strict'
const he=localStorage.getItem('setlist-language')==='he'
const tr=(en,il)=>he?il:en
document.documentElement.lang=he?'he':'en'
document.documentElement.dir=he?'rtl':'ltr'
function language(){localStorage.setItem('setlist-language',he?'en':'he');location.reload()}
const $=s=>document.querySelector(s), main=$('main'), modal=$('#modal'), chart=$('#chart')
// A legal ChordPro comment keeps chartless songs readable by older sync clients.
const pendingChart='{comment: Chart pending}'
function hasPage(s){return !!s?.text?.trim()&&s.text!==pendingChart}
function hasGuitar(s){return hasPage(s)&&(chartChords(s).length>0||s.body?.includes('{start_of_tab}'))}
const defaults=[
 ['Dangerous Woman','Ariana Grande',134,236,3],['Supergirl','Reamonn',116,246],['Umbrella','Rihanna',87,276],['Wild Horses','The Rolling Stones',70.5,343],['Let It Go','Idina Menzel · Frozen',137,225],["How Far I’ll Go","Auliʻi Cravalho · Moana",84,163]
].map(([title,artist,bpm,seconds,meter=4],id)=>({title,artist,bpm,seconds,meter,id}))
const key='setlist-v1', esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const fmt=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
let list=JSON.parse(localStorage.getItem(key)||'null')||defaults.map(s=>({...s})), song, offline=false, installEvent
function save(){try{if(band.active())return band.save();driveSync.capture();localStorage.setItem(key,JSON.stringify(list));driveSync.persist()}catch{alert(tr('Storage full. Export a backup before closing.','השמירה נכשלה. יש לייצא גיבוי לפני סגירה.'))}}
function status(){if($('#status')){const t=offline?tr('Offline ready','זמין אופליין'):tr('Not cached','ללא אישור מטמון');$('#status').textContent=offline?'●':'○';$('#status').title=t;$('#status').setAttribute('aria-label',t);if($('#offlineDetail'))$('#offlineDetail').textContent=t}}
if('serviceWorker' in navigator && location.protocol!='file:'){
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{offline=true;status()}).catch(console.warn)
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e})
function popup(html){modal.innerHTML='<button class="close" aria-label="'+tr('Close','סגירה')+'" onclick="modal.close()">✕</button>'+html;modal.showModal();modal.scrollTop=0}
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
 const i=defaults.findIndex((d,k)=>picks[k]&&d.title===s.title&&d.artist===s.artist)
 const url=i>=0?'https://tabs.ultimate-guitar.com/tab/'+picks[i][0]:'https://www.ultimate-guitar.com/search.php?search_type=title&value='+encodeURIComponent((s.artist.split(' · ')[0]+' '+s.title.replaceAll('’',"'")).trim())
 const label=(i>=0?'Ultimate Guitar · V'+picks[i][1]:tr('Search Ultimate Guitar','חיפוש ב־Ultimate Guitar'))+' · '+s.title
 return '<a class="ugLink" dir="ltr" target="_blank" rel="noopener noreferrer" aria-label="'+esc(label)+'" title="'+esc(label)+'" href="'+esc(url)+'">'+(compact?'UG ↗':i>=0?'Ultimate Guitar · V'+picks[i][1]+' ↗':tr('Search Ultimate Guitar ↗','חיפוש ב־Ultimate Guitar ↗'))+'</a>'
}
function home(tab=currentTab(),resetSearch=false){
 const scroll=$('#'+tab+'View')?.scrollTop||0
 const search=$('#songFilter')
 takes.stop()
 rememberLine();stop();song=null;window.scrollTo(0,0)
 main.className='library'
 main.innerHTML=`<nav class="libraryActions" role="tablist" aria-label="${tr('Library navigation','ניווט')}">
 <button role="tab" id="songsTab" aria-controls="songsView">${icon('music')}${tr('Songs','שירים')}</button>
 <button role="tab" id="plans" aria-controls="setsView">${icon('lists')}${tr('Setlists','רשימות')}</button>
 <button role="tab" id="share" aria-controls="bandView">${icon('band')}${tr('Band','להקה')}</button>
 </nav>
 <section id="songsView" role="tabpanel" tabindex="0" aria-labelledby="songsTab"><header><div class="brand row" dir="ltr"><img src="192.png" alt="">SETLIST</div><span id="status" class="green"></span><button id="searchToggle" aria-label="${tr('Search songs','חיפוש שירים')}"><svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" fill="none" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg></button><button id="drive" onclick="driveSync.click()">Drive</button><button id="more" aria-label="${tr('Settings','הגדרות')}">•••</button></header>
 <div class="hero row"><div><h1>${tr('My library','הספרייה שלי')}</h1><small>${list.length}${tr(' songs · ',' שירים · ')}${list.filter(hasGuitar).length}${tr(' ready',' עם אקורדים')}</small></div><button class="primary" onclick="edit(-1)">${tr('＋ New song','＋ שיר חדש')}</button></div>
 <input id="songFilter" hidden type="search" placeholder="${tr('Search title or artist','חיפוש לפי שם או אמן')}"><section id="tracks">${list.map((s,i)=>`<div class="row" dir="ltr"><button style="min-width:0" dir="ltr" class="song" data-track="${i}" onclick="openSong(${i})"><span class="num">${String(i+1).padStart(2,'0')}</span><span><b>${esc(s.title)}</b><small>${esc(s.artist)}</small></span><span class="tempo">${s.speed||s.bpm} BPM<small dir="auto">${s.text?tr('<span class="green">Play ▶</span>','<span class="green">לנגינה ◀</span>'):tr('Add chart','＋ אקורדים')}</small></span></button><button class="trackMore" aria-label="${tr('Options for ','אפשרויות עבור ')+esc(s.title)}" onclick="songActions(${i})">•••</button></div>`).join('')}
 </section></section>
 <section id="setsView" role="tabpanel" tabindex="0" aria-labelledby="plans" hidden></section>
 <section id="bandView" role="tabpanel" tabindex="0" aria-labelledby="share" hidden></section>
 <input hidden id="files" multiple type="file" accept="${formats}" onchange="batch([...this.files]);this.value=''">
 <dialog id="settings" aria-labelledby="settingsHeading">
 <div class="settingsHead"><h2 id="settingsHeading">${tr('Settings','הגדרות')}</h2><span id="offlineDetail"></span><button class="close" aria-label="${tr('Close','סגירה')}" onclick="$('#settings').close()">✕</button></div>
 <section class="preferences"></section>
 <section class="configLinks" id="bandConfig"><h3>${tr('Band','להקה')}</h3><button onclick="$('#settings').close();band.open()">${tr('Band access & sync','גישה וסנכרון ללהקה')}</button></section>
 <section class="configLinks" id="privateConfig"><h3>${tr('Personal library','הספרייה שלי')}</h3>
 <button onclick="$('#settings').close();driveSync.click()">Google Drive <span id="driveStatus"></span></button>
 <button onclick="backup()">${tr('Export set','ייצוא סט')}</button>
 <button onclick="$('#settings').close();$('#load').click()">${tr('Restore set','ייבוא סט')}</button></section>
 <input hidden id="load" type="file" accept=".json">
 <div id="info" class="configLinks"><h3>Setlist</h3><button onclick="$('#settings').close();install()">${tr('Install Setlist','התקנת האפליקציה')}</button>
 <p><a href="privacy.html" target="_blank" rel="noopener">Setlist · Privacy policy</a></p><details><summary>${tr('Credits & licenses','מקורות ורישיונות')}</summary><p>${tr('Estimated tempo and length from SongBPM. Some songs use half-time.','קצב ומשך משוערים לפי SongBPM. בחלק מהשירים הקצב מוצג בחצי מהירות ספירה.')}</p>${defaults.map(s=>`<p><a href="${sources[s.id]}" target="_blank" rel="noopener">${s.title}</a></p>`).join('')}<a href="pdf-license.txt">PDF.js · Apache 2.0</a> · <a href="ocr-license.txt">Tesseract · Apache 2.0</a> · <a href="fflate-license.txt">fflate · MIT</a> · <a href="chords-license.txt">Guitar shapes · David Rubert · MIT</a></details></div></dialog>`
 homeTools();status();driveSync.show();band.home();plans.decorate();libraryUI()
 if(!resetSearch&&search&&!search.hidden&&tab!=='songs'){
  const next=$('#songFilter');next.hidden=false;next.value=search.value;next.oninput()
 }
 selectTab(tab,false)
 $('#'+tab+'View').scrollTop=scroll
 $('#load').onchange=async e=>{
 if(band.active())return
 try{const a=JSON.parse(await e.target.files[0].text())
 if(!Array.isArray(a)||!a.length||!a.every(s=>typeof s.title==='string'&&typeof s.artist==='string'&&(!s.text||typeof s.text==='string')&&['bpm','seconds','meter'].every(k=>Number.isFinite(s[k])&&s[k]>0)&&['speed','shift','capo','size','id'].every(k=>s[k]==null||Number.isFinite(s[k]))))throw Error()
 if(confirm(tr('Replace your set with this backup? Export your current set first.','להחליף את הסט המקומי בסט מהקובץ? מומלץ לייצא גיבוי קודם.'))){list=a.map(s=>{let copy={...s};if(!copy.edited){delete copy.body;delete copy.meta;delete copy.format;}return copy});migrate();save();home()}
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
function openSong(i){if($('#tracks'))listTop=$('#tracks').scrollTop;if(!hasPage(list[i])&&!song)return songActions(i); if(!song)history.pushState({},'','#stage');stage(i)}
window.onpopstate=()=>{modal.close();chart.close();home()}
function edit(i){
 const fresh=i<0,s=list[i]||{title:'',artist:'',bpm:100,seconds:180,meter:4}
 if(band.active()&&(!band.canEdit()||hasGuitar(s)))return
 stop()
 const adding=!fresh&&!hasPage(s)
 const heading=fresh?tr('Add song','הוספת שיר'):adding?tr('Add chart','הוספת אקורדים'):tr('Song details','פרטי שיר')
 const cue=!hasPage(s)&&!fresh?noteRow(s)[2]:''
 popup(`<h2>${heading}</h2>
 <form id="entry">
 <div class="row"><label>${tr('Title','שם השיר')}<input dir="auto" required maxlength="400" name="title" value="${esc(s.title)}"></label><label>${tr('Artist','מבצע')}<input name="artist" maxlength="400" dir="auto" value="${esc(s.artist)}"></label></div>
 ${fresh?'<label>TL;DR <small>'+tr('Optional · a quick cue or a few chords','לא חובה · רמז או כמה אקורדים')+'</small><input dir="auto" name="cue" maxlength="160" placeholder="'+tr('What should we remember?','מה חשוב לזכור?')+'"></label>':cue?'<p class="inlineNote" dir="auto">'+esc(cue)+'</p>':''}
 ${fresh?'<small>'+tr('A title is enough. Add the chart now or later.','מספיק שם. אפשר להוסיף אקורדים עכשיו או בהמשך.')+'</small>':!hasGuitar(s)?recommendation(s):''}
 <nav>${s.text?'<button type="button" id="exportCho">ChordPro ↓</button>':'<button type="button" id="paste">'+tr("Paste chart","הדבקת דף")+'</button>'}<button type="button" id="pickFile">${tr("Open file","פתיחת קובץ")}</button></nav>
 <label>${tr('Chart','דף אקורדים')}${fresh?' · '+tr('optional','לא חובה'):''}<textarea name="text" dir="ltr" spellcheck="false" ${fresh?'':'required'} placeholder="${tr('Paste lyrics, chords or ChordPro','הדביקו מילים, אקורדים או ChordPro')}">${esc(s.text)}</textarea></label>
 <details id="entrySetup"><summary>${tr('Tempo, length & chart capo','קצב, משך וקאפו')}</summary>
 <div class="row"><label>BPM<input type="number" name="bpm" required min="20" max="400" step=".1" value="${s.bpm}"></label><label>${tr('Length (m:ss)','משך (דק׳:שנ׳)')}<input dir="ltr" name="duration" required pattern="[0-9]+:[0-5][0-9]" value="${fmt(s.seconds)}"></label><label>${tr('Beats / bar','פעימות בתיבה')}<input type="number" name="meter" min="1" max="16" required value="${s.meter}"></label></div>
 <label>${tr('Chart capo','קאפו במקור')}<select name="baseCapo"><option value="">${tr('From source','לפי המקור')}</option>${Array.from({length:12},(_,k)=>'<option value="'+k+'" '+(s.baseCapo===String(k)?'selected':'')+'>'+k+'</option>').join('')}</select></label>
 <select name="mode"><option value="page">${tr('Scroll by length','גלילה לפי משך')}</option><option value="bars" ${s.mode==='bars'?'selected':''}>${tr('Bars by BPM','תיבות לפי BPM')}</option></select>
 <small>${tr('Use | between timed bars. Set the source capo if the chart omits it.','לתזמון לפי תיבות הפרידו ב־|. הגדירו קאפו אם חסר במקור.')}</small></details>
 <input hidden type="file" id="txt" accept="${formats}">
 <div class="stickyActions row"><button class="primary">${band.active()?fresh?tr('Add to band','הוספה ללהקה'):tr('Save to band','שמירה ללהקה'):tr('Save song','שמירה')}</button></div></form>
 <nav id="alternateAdds"></nav>`)
 const f=$('#entry'),el=f.elements
 if(band.active()&&!fresh)el.title.readOnly=el.artist.readOnly=true
 f.addEventListener('invalid',e=>{if(e.target.closest('details'))$('#entrySetup').open=true},true)
 if(fresh){
  if(band.active()){
   $('#alternateAdds').innerHTML='<button id="copyPrivate">'+tr('Copy from my library','העתקה מהספרייה שלי')+'</button>'
   $('#copyPrivate').onclick=band.addPrivate
  }else{
   $('#alternateAdds').innerHTML='<button id="importSongs">'+tr('Import multiple files','ייבוא קבצים מרובים')+'</button>'
   $('#importSongs').onclick=()=>{modal.close();$('#files').click()}
  }
 }
 if($('#exportCho'))$('#exportCho').onclick=()=>exportSong(i)
 if($('#paste'))$('#paste').onclick=async()=>{
  try{const value=await navigator.clipboard.readText();if(f.isConnected&&value.trim())fillText(value)}
  catch{el.text.focus()}
 }
 $('#pickFile').onclick=()=>$('#txt').click()
 $('#txt').onchange=async e=>{
  const file=e.target.files[0];if(!file)return
  const btn=$('#pickFile');btn.textContent=tr('Reading…','פענוח…')
  const submit=f.querySelector('.primary');submit.disabled=true
  try{
   const text=await readFile(file)
   if(!f.isConnected)return
   fillText(text,file.name)
   if(scanned.has(file))btn.textContent=tr('Review scan','בדיקת סריקה')
  }catch{alert(tr('Cannot read file. Try text or an image.','לא ניתן לפענח את הקובץ.'))}
  finally{submit.disabled=false;if(!scanned.has(file))btn.textContent=tr('Open file','פתיחת קובץ')}
 }
 f.onsubmit=e=>{
  e.preventDefault()
  const a=Object.fromEntries(new FormData(f)),[m,sec]=a.duration.split(':').map(Number)
  const reminder=(a.cue||'').trim();delete a.cue
  a.title=a.title.trim();a.artist=a.artist.trim();a.text=a.text.trim()
  if(!a.title||!(m*60+sec)||(!fresh&&!a.text))return alert(tr('Check title, duration and chart.','בדקו את השם, משך השיר והדף.'))
  if(a.text&&a.mode==='bars'&&!a.text.includes('|'))return alert(tr('Separate timed bars with |','יש לסמן תיבות באמצעות |'))
  if(band.active()&&a.text.length>49000)return alert(tr('Chart exceeds 49,000 characters.','הדף ארוך מדי.'))
  const next={...s,...a,bpm:+a.bpm,meter:+a.meter,seconds:m*60+sec,speed:s.bpm===+a.bpm?s.speed:null}
  if(fresh){
   i=-1
   const j=list.findIndex(v=>v.title.toLowerCase()===a.title.toLowerCase()&&v.artist.toLowerCase()===a.artist.toLowerCase()&&!hasPage(v))
   if(j>=0){
    if(!confirm(tr('A song with this name is waiting for a chart. Use that entry?','קיים שיר ללא אקורדים. להשתמש בו?')))return
    if(reminder&&noteRow(list[j])[2]&&reminder!==noteRow(list[j])[2]&&!confirm(tr('Replace its existing short cue?','להחליף את הרמז הקיים?')))return
    i=j;Object.assign(next,{id:list[j].id,uid:list[j].uid,insights:list[j].insights})
   }
  }
  if(!a.text){
   Object.assign(next,{text:'',body:'',listed:true,mode:'page'})
  }else{
   try{
    const baseChanged=(s.baseCapo||'')!==a.baseCapo
    if(baseChanged||adding)delete next.capo
    if(!s.edited||s.text!==a.text||baseChanged){
     prepare(next,a.text,!s.text||s.text!==a.text||baseChanged);delete next.edited
     if(!hasPage(next)||next.body===pendingChart)throw Error()
    }
   }catch{return alert(tr('Empty chart','דף ריק'))}
  }
  if(band.active()){
   if(i<0)return band.add([next],reminder)
   if(a.text&&!band.revise(list[i],next.body,next))return
   if(reminder){const row=noteRow(list[i]);row[2]=reminder;if(!band.updateRow('Insights',row))return}
   modal.close();if(song)stage(i);else home();return
  }
  if(i<0)i=list.length
  if(reminder){const row=noteRow(next);row[2]=reminder;next.insights=row}
  list[i]=next;save();modal.close()
  if(fresh&&plans.active()&&!plans.playable().includes(i))plans.choose()
  if(next.text)openSong(i)
  else{home();$('#tracks .song[data-track="'+i+'"]')?.scrollIntoView({block:'nearest'})}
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
 if(offset%12===0&&(!song.spell||song.spell==='auto'))label=p[1]+p[2]+(p[3]?'/'+p[3]:'')
 return '<button class="ch" dir="ltr" data-c="'+label+'">'+label+'</button>'
}
function easy(){chooseCapo(song);song.personalCapo=true;render()}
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
 if(song&&song!==list[i])takes.stop()
 rememberLine();stop();song=list[i];pos=0;window.scrollTo(0,0)
 main.className='stage'
 main.innerHTML=`<dialog id="panel" aria-labelledby="pageTitle">
 <div class="row panelhead"><button id="backSet">${tr('‹ Songs','שירים ›')}</button><button id="sheetHandle" aria-expanded="false" aria-controls="extras"><strong dir="auto" id="pageTitle">${esc(song.title)}</strong></button><button aria-label="Close" onclick="$('#panel').close()">✕</button></div>
 <div id="details"></div>
 <div class="row sizes" dir="ltr"><button id="fontDown">A−</button><button id="font">20 px</button><button id="fontUp">A+</button><button id="rewind">↤ ${tr('Start','התחלה')}</button></div>
 <div class="row tools" dir="ltr"><button id="minus" aria-label="${tr('Down one semitone','הורדת חצי טון')}">−</button><b class="green" id="shift"></b><button id="plus" aria-label="${tr('Up one semitone','העלאת חצי טון')}">＋</button>
 <select aria-label="${tr('Accidentals','סימני היתק')}" id="spell"><option value="auto">♯/♭</option><option value="sharp">♯</option><option value="flat">♭</option></select>
 <select id="capo" aria-label="${tr('Capo','קאפו')}">${Array.from({length:12},(_,k)=>'<option value="'+k+'">Capo '+k+'</option>').join('')}</select>
 <button onclick="easy()">${tr('Easy capo','קאפו נוח')}</button><button id="reset">${tr('Reset','איפוס')}</button></div>
 <div class="row"><button id="showShapes">${tr('Shapes','אצבועים')}</button><button id="editSong">${tr('Edit','עריכה')}</button><small>${fmt(song.seconds)} · ${song.meter} ${tr('beats/bar','פעימות בתיבה')}</small></div>
 <div id="shapesList" dir="ltr"></div><div id="riffs"></div>
 ${mediaLinks(song)}
 <small>${tr('Pinch to resize. Hold a lyric to scroll from that line. Tap a chord for fingering or a section heading to jump.','צבטו לשינוי גודל. לחיצה ארוכה על מילה מתחילה גלילה ממנה. לחצו על אקורד לאצבוע או על כותרת לניווט.')}</small>
 </dialog><dialog id="jumpList"><button class="close" onclick="$('#jumpList').close()">✕</button><h2>${tr('Sections','חלקים')}</h2><div id="parts" dir="ltr"></div></dialog>
 <div id="sheet" dir="ltr"><article></article></div>
 <footer dir="ltr"><div><button id="play" aria-label="${tr('Start or pause scrolling','גלילה ועצירה')}" class="primary">▶</button><div class="progress"><input id="seek" aria-label="${tr('Position','מיקום')}" type="range" min="0" max="10000" value="0"><span id="time"></span></div><button id="bpm"></button><button id="menu" aria-label="${tr('Song controls','כלי שיר')}">•••</button></div></footer>`
 panelUI();performanceOptions(i);playerUI(i)
 $('#showShapes').onclick=()=>{
 const names=songShapes()
 const special=names.find(c=>c.includes('/')||c.includes('m7b5'))||names.find(c=>/sus|add|#|b|^B|^F|^Cm/.test(c))
 if(names.length)diagram(special||names[0])
 }
 $('#minus').onclick=()=>{song.shift=Math.max(-11,(song.shift||0)-1);render()}
 $('#plus').onclick=()=>{song.shift=Math.min(11,(song.shift||0)+1);render()}
 $('#spell').onchange=e=>{song.spell=e.target.value;render()}
 $('#capo').onchange=e=>{song.capo=+e.target.value;song.personalCapo=true;render()}
 $('#reset').onclick=()=>{Object.assign(song,{shift:0,personalCapo:false,capo:song.sourceCapo||0,spell:'auto',speed:null});device.setSize(song,null);changeRate(1);render()}
 $('#play').onclick=toggle
 $('#seek').oninput=e=>{pos=e.target.value/10000;sync();paint()}
 $('#bpm').onclick=tempo
 let sheet=$('#sheet')
 bindStage(i)
 sheet.addEventListener('scroll',highlightSection)
 sheet.onscroll=()=>{if(!running&&Math.abs(sheet.scrollTop-previous)>1){pos=sheet.scrollTop/Math.max(1,sheet.scrollHeight-sheet.clientHeight);paint(false)}}
 render();restoreLine()
}
function render(){
 offset=(song.sourceCapo||0)+(song.shift||0)-(song.capo||0)
 let first=chartChords(song)[0]
 let tonic=first?(pitch(first[1])+offset+120+(/^m(?!aj)/.test(first[2])?3:0))%12:0
 names=song.spell==='flat'||song.spell!=='sharp'&&[1,3,5,8,10].includes(tonic)?flat:sharp
 $('#shift').textContent=(song.shift>0?'+':'')+(song.shift||0)
 $('#spell').value=song.spell||'auto';$('#capo').value=song.capo||0
 $('#bpm').textContent=rateLabel()
 $('#sheet').style.fontSize=device.size(song)+'px'
 $('article').innerHTML=hasPage(song)?page():ideaPage();refreshPanel()
 applySingerView()
 $('#showShapes').disabled=!$('article .ch')
 fitRows()
 const sections=[...document.querySelectorAll('.part')]
 $('#parts').innerHTML=sections.map((v,i)=>'<button data-index="'+i+'"><span>'+String(i+1).padStart(2,'0')+'</span> '+esc(v.querySelector('b').textContent)+'</button>').join('')
 $('#parts button')?.classList.add('current')
 $('#parts').onclick=e=>{const b=e.target.closest('button');if(!b)return
 $('#jumpList').close();goToLine(sections[+b.dataset.index])}
 bars=[...document.querySelectorAll('.bar')];save();resize();sync()
}
function resize(){if(!song||!$('#sheet'))return
 paint();highlightSection()}
window.addEventListener('resize',()=>{if(song){fitRows();resize()}})
function duration(){return (bars.length?bars.length*song.meter*60/song.bpm:song.seconds)/scrollRate()}
function sync(){start=performance.now()-pos*duration()*1000}
function paint(scroll=true){
 let sheet=$('#sheet'),y=(sheet.scrollHeight-sheet.clientHeight)*pos
 if(bars.length){
 let k=Math.min(bars.length-1,Math.floor(pos*bars.length)),bar=bars[k]
 if(!bar.classList.contains('active')){$('.active')?.classList.remove('active');bar.classList.add('active')}
 y=bar.offsetTop-sheet.clientHeight*.22
 }
 if(scroll){sheet.scrollTop=y;previous=sheet.scrollTop}
 $('#seek').value=pos*10000;$('#time').textContent=fmt(pos*duration())+' / '+fmt(duration())
}
function tick(){if(!running)return;pos=Math.min(1,(performance.now()-start)/1000/duration());paint();if(pos>=1)stop();else frame=requestAnimationFrame(tick)}
// Preserve the screen position of the current lyric when the header changes height.
function playLayout(playing){
 const sheet=$('#sheet')
 if(!sheet)return
 const y=sheet.scrollTop,top=sheet.getBoundingClientRect().top
 main.classList.toggle('scrolling',playing)
 if(bars.length||pos<=0||pos>=1)return
 const max=sheet.scrollHeight-sheet.clientHeight
 if(max>0){
  sheet.scrollTop=y+sheet.getBoundingClientRect().top-top
  previous=sheet.scrollTop
  pos=previous/max
 }
}
function stop(){
 if(running)playLayout(false)
 main.classList.remove('scrolling');running=false;cancelAnimationFrame(frame);lock?.release();lock=null
 if($('#play'))$('#play').textContent='▶'
}
async function toggle(){
 if(!hasPage(song))return
 if(running)return stop()
 if(pos>=1)pos=0
 playLayout(true);running=true;$('#play').textContent='Ⅱ';sync();tick()
 try{let l=await navigator.wakeLock.request('screen');if(running)lock=l;else l.release()}catch{}
}
document.onkeydown=e=>{if(song&&!$('dialog[open]')&&e.code==='Space'&&!['SELECT','INPUT','BUTTON'].includes(e.target.tagName)){e.preventDefault();toggle()}}
migrate();home();driveSync.init();band.init()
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
