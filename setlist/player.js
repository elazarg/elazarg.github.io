'use strict'
// Rehearsal position is per tab. Rate, like type size, belongs to this device.
function localTrackKey(track){
 return (band.active()?band.id():'self')+'/'+plans.trk(track)
}
const positionKey=track=>'setlist-line/'+localTrackKey(track)
function rememberLine(){
 if(!song||!$('#sheet')||!hasPage(song))return
 const box=$('#sheet'),key=positionKey(song)
 try{
  if(pos<.001||pos>=.998){sessionStorage.removeItem(key);return}
  const lines=[...box.querySelectorAll('.vocal,.part,.changes')].filter(el=>el.offsetHeight>0)
  const n=lines.findIndex(el=>el.offsetTop+el.offsetHeight>box.scrollTop)
  sessionStorage.setItem(key,JSON.stringify({pos,n,offset:n<0?0:(box.scrollTop-lines[n].offsetTop)/lines[n].offsetHeight,count:lines.length}))
 }catch{}
}
function restoreLine(){
 if(!hasPage(song))return
 try{
  const last=JSON.parse(sessionStorage.getItem(positionKey(song)))
  if(!last)return
  const box=$('#sheet'),lines=[...box.querySelectorAll('.vocal,.part,.changes')].filter(el=>el.offsetHeight>0)
  const row=lines[last.n]
  pos=last.pos
  if(row&&!bars.length&&last.count===lines.length)pos=Math.max(0,Math.min(1,(row.offsetTop+row.offsetHeight*last.offset)/Math.max(1,box.scrollHeight-box.clientHeight)))
  paint();sync();highlightSection()
  $('#pausedTitle').textContent=tr('Resumed · ','המשך · ')+song.title
 }catch{}
}
window.addEventListener('pagehide',rememberLine)
document.addEventListener('visibilitychange',()=>{if(document.hidden)rememberLine()})
function scrollRate(){
 const v=Number(localStorage.getItem('setlist-rate/'+localTrackKey(song)))
 return v>0?v:song.speed?song.speed/song.bpm:1
}
function rateLabel(){return scrollRate().toFixed(2)+'×'}
function changeRate(value){
 if(!isFinite(value)||value<=0)return
 const rate=Math.min(4,Math.max(.1,value))
 localStorage.setItem('setlist-rate/'+localTrackKey(song),String(rate))
 $('#bpm').textContent=rateLabel()
 sync();paint()
}
function tempo(){
 popup('<h2>'+tr('Scroll speed','מהירות גלילה')+'</h2><p>'+tr('Chart tempo','קצב השיר')+' · '+song.bpm+' BPM</p><div dir="ltr" class="row speedStep"><button id="slow" aria-label="Slower">−</button><strong id="mult"></strong><button id="fast" aria-label="Faster">+</button></div><p><small>'+tr('Only your scrolling changes.','רק הגלילה שלך משתנה.')+'</small></p><nav><button id="orig">'+tr('Reset to 1×','איפוס ל־1×')+'</button><button class="primary" id="doneRate">'+tr('Done','סיום')+'</button></nav><details><summary>'+tr('Tap tempo or enter BPM','הקשה או הזנת BPM')+'</summary><label>'+tr('Scroll tempo','קצב גלילה')+'<input type="number" dir="ltr" id="rate" min="1" max="1600" step=".1"></label><button id="tap">'+tr('Tap tempo','הקשת קצב')+'</button></details>')
 const update=v=>{
  if(v)changeRate(v)
  $('#mult').textContent=rateLabel()
  $('#rate').value=+(song.bpm*scrollRate()).toFixed(1)
 }
 update()
 $('#slow').onclick=()=>update(scrollRate()-.05)
 $('#fast').onclick=()=>update(scrollRate()+.05)
 $('#orig').onclick=()=>update(1)
 $('#doneRate').onclick=()=>modal.close()
 $('#rate').onchange=e=>update(+e.target.value/song.bpm)
 let taps=[]
 $('#tap').onclick=()=>{
  const t=performance.now()
  if(t-taps.at(-1)>3000)taps=[]
  taps.push(t);if(taps.length>6)taps.shift()
  if(taps.length>1)update(60000*(taps.length-1)/(t-taps[0])/song.bpm)
 }
}
function ideaPage(){
 const cue=noteRow(song)[2]
 return '<section class="ideaPage"><h2 dir="auto">'+esc(song.title)+'</h2><p dir="auto">'+esc(song.artist)+'</p>'+(cue?'<div class="cueCard" dir="auto">'+esc(cue)+'</div>':'<p>'+tr('No chart yet','עדיין אין דף')+'</p>')+recommendation(song)+'</section>'
}
function playerUI(i){
 const panel=$('#panel'),next=plans.next(i,1),isPage=hasPage(song)
 main.classList.toggle('ideaStage',!isPage)
 const strip=document.createElement('div')
 strip.id='pausedBar'
 strip.innerHTML='<button id="toSongs">'+tr('‹ Songs','שירים ›')+'</button><span id="pausedTitle" dir="auto">'+esc(song.title)+'</span><button id="upNext">'+tr('Next ›','הבא ‹')+'</button>'
 $('#sheet').before(strip)
 $('#toSongs').onclick=()=>history.back()
 $('#upNext').onclick=()=>openSong(next)
 $('#upNext').title=tr('Next · ','הבא · ')+list[next].title
 $('#upNext').setAttribute('aria-label',$('#upNext').title)
 $('#upNext').disabled=next===i
 $('#menu').innerHTML=icon('sliders')
 $('#bpm').setAttribute('aria-label',tr('Scroll speed','מהירות גלילה'))
 $('#bpm').title=song.bpm+' BPM'
 const extra=$('#extras'),title=extra.querySelector('summary')
 const quick=$('#editSong').parentElement,notes=panel.querySelector('.songNotes')
 title.textContent=tr('More','עוד')
 title.setAttribute('aria-label',tr('More · Capo, layout & chart','עוד · קאפו, תצוגה ודף'))
 quick.classList.add('quickActions')
 const insights=panel.querySelector('#insights')
 quick.prepend(insights)
 extra.append(notes,$('#editSong'),panel.querySelector('.shapeList'))
 extra.insertBefore(panel.querySelector('.shortCue'),extra.querySelector('.extrasRow'))
 extra.insertBefore($('#details'),extra.querySelector('.extrasRow'))
 extra.addEventListener('toggle',()=>{if(extra.open){stop();panel.scrollTop=extra.offsetTop-60}})
 const easy=panel.querySelector('.easyRow')
 easy.firstElementChild.dataset.label=tr('Shift','שינוי סולם')
 easy.lastElementChild.dataset.label=tr('Text size','גודל טקסט')
 const shift=$('#shift')
 shift.title=tr('Personal shift in semitones','שינוי אישי בחצאי טונים')
 $('#font').title=tr('Reset text size','איפוס גודל')
 extra.querySelector('#editSong').textContent=tr('Edit chart','עריכת דף')
 if(!hasGuitar(song)){
  panel.classList.add('noGuitar')
  if(isPage&&plans.can()){
   const attach=document.createElement('button')
   attach.textContent=tr('Add chords','הוספת אקורדים')
   attach.onclick=()=>{panel.close();edit(i)}
   quick.append(attach)
  }
 }
 if(!isPage){
  $('#editSong').hidden=true
  $('#play').hidden=$('#bpm').hidden=$('.progress').hidden=true
  const idea=document.createElement('button')
  idea.className='primary ideaControl'
  idea.textContent=plans.can()?tr('Add chart','הוספת דף'):tr('Insights','תובנות')
  idea.onclick=()=>plans.can()?edit(i):insights.click()
  $('#play').before(idea)
  $('#rewind').hidden=$('#jump').hidden=true
 }
 for(const b of [$('#next'),$('#prev')])b.disabled=next===i
 if(!plans.can())$('#editSong').hidden=true
}
