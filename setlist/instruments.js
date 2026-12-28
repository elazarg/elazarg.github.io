'use strict'
// Only the available instruments belong to the shared profile. Song choices
// never enter a song object, an exported chart, or the sync queue.
const instruments=(()=>{
 const labels=()=>({
  guitar:tr('Rhythm guitar','גיטרת קצב'),lead:tr('Lead guitar','גיטרה מובילה'),bass:tr('Bass','בס'),keys:tr('Keyboards','קלידים'),
  voice:tr('Vocals','שירה'),drums:tr('Drums','תופים')
 })
 const aliases={guitar:'guitar','lead guitar':'lead',lead:'lead',rhythm:'guitar','גיטרה מובילה':'lead','גיטרת קצב':'guitar','rhythm guitar':'guitar','גיטרה':'guitar',
  bass:'bass','bass guitar':'bass','בס':'bass',piano:'keys',keyboard:'keys',keyboards:'keys',keys:'keys','קלידים':'keys','פסנתר':'keys',
  singer:'voice',voice:'voice',vocals:'voice',vocal:'voice','שירה':'voice',drums:'drums',drummer:'drums','תופים':'drums'}
 const options=r=>[...new Set((r?.[3]||'').split(/[,;/\n]+/).map(v=>aliases[v.trim().toLowerCase()]).filter(v=>typeof v==='string'))]
 const prefix=()=>'setlist-instrument/'+band.id()+'/'+band.myProfile()?.[0]+'/'
 const enabled=()=>!!band.myProfile()&&localStorage.getItem(prefix()+'enabled')==='1'
 const key=s=>prefix()+s.uid
 function role(s=song){
  if(!s||!enabled())return ''
  const id=localStorage.getItem(key(s))
  return Object.hasOwn(artwork,id)?id:options(band.myProfile())[0]||'guitar'
 }
 const concert=()=>['bass','keys','drums'].includes(role())
 // Selection and ability are independent. A practice view can be picked before learning the part.
 const artwork={
  voice:'<circle cx="16" cy="8" r="5"/><path d="m12 5 7 7M11 9 3 19l2 2 10-8"/>',
  drums:'<ellipse cx="12" cy="12" rx="9" ry="3"/><path d="M3 12v6c3 4 15 4 18 0v-6M6 15l3 5 3-5 3 5 3-5M4 2l7 8m9-8-6 8"/>',
  keys:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M7 6v12m5-12v12m5-12v12"/><path stroke-width="3" d="M7 6v6m5-6v6m5-6v6"/>',
  guitar:'<path d="M14 10c-2-4-6-3-6 0-1 2-5 0-6 5-1 6 7 10 10 4 1-4 1-2 4-4 2-2 0-4-2-5Zm0 0 6-7 2 2-7 6"/><circle cx="10" cy="14" r="1.6"/>',
  lead:'<path d="M14 9 20 2l2 2-7 7 2 1-4 2-2 7-2-4-7 4 4-9 6-3-2 4z" fill="currentColor"/><path d="m3 3 2 2m4-4v3M1 9h3"/>',
  bass:'<path stroke-width="2.5" d="M5 10C3 2 17 1 16 10c-.4 5-6 9-12 11"/><circle cx="7" cy="10" r="2" fill="currentColor"/><path stroke-width="3" d="M20 7h.1M20 13h.1"/>'
 }
 function strip(s,row){
  if(!enabled())return
  const ids=['voice','guitar','lead','bass','keys','drums'],profile=options(band.myProfile())
  const group=document.createElement('div'),trigger=document.createElement('button')
  group.className='instrumentStrip';group.hidden=true
  group.id='roles-'+row.querySelector('.song').dataset.track
  group.setAttribute('role','group')
  group.setAttribute('aria-label',s.title)
  trigger.className='rolePicker'
  trigger.setAttribute('aria-controls',group.id)
  trigger.setAttribute('aria-expanded','false')
  const svg=id=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7">'+artwork[id]+'</svg>'
  function expand(open){
   group.hidden=!open
   trigger.setAttribute('aria-expanded',String(open))
   if(open)group.scrollIntoView({block:'nearest'})
  }
  row.querySelector('.trackMore').before(trigger)
  row.append(group)
  function abilityButton(btn,id,select){
   const name=labels()[id],ability=key(s)+'/can/'+id
   btn.dataset.role=id
   btn.innerHTML=svg(id)
   function playable(){
    const stored=localStorage.getItem(ability)
    return stored==null?profile.includes(id):stored==='1'
   }
   function update(){
    const can=playable()
    btn.classList.toggle('canPlay',can)
    if(select)btn.setAttribute('aria-pressed',String(role(s)===id))
    btn.setAttribute('aria-label',(select?'':tr('Choose instrument · ','בחירת כלי · '))+name+(can?tr(', I can play this',', אני יודע לנגן'):''))
    btn.title=name+tr(' · Hold or Shift+Enter to toggle “I can play this”',' · לחיצה ארוכה לסימון יכולת נגינה')
    btn.setAttribute('aria-keyshortcuts','Shift+Enter')
   }
   function mark(){
    localStorage.setItem(ability,playable()?'0':'1')
    for(const item of [trigger,...group.children])if(item.dataset.role===id)item.refreshAbility()
   }
   btn.refreshAbility=update
   let timer,x,y,held=false
   function cancel(){clearTimeout(timer)}
   btn.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return
    held=false;x=e.clientX;y=e.clientY
    btn.setPointerCapture(e.pointerId)
    timer=setTimeout(()=>{if(btn.isConnected){held=true;mark()}},550)
   }
   btn.onpointermove=e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>10){held=true;cancel()}}
   btn.onpointercancel=btn.onpointerup=btn.onlostpointercapture=cancel
   btn.onkeydown=e=>{if(e.shiftKey&&e.key==='Enter'){e.preventDefault();if(!e.repeat)mark()}}
   btn.onclick=e=>{
    if(held&&e.detail){held=false;return}
    if(!select)return expand(group.hidden)
    localStorage.setItem(key(s),id)
    refreshTracks()
    if(!e.detail)row.querySelector('.rolePicker').focus({preventScroll:true})
   }
   update()
  }
  abilityButton(trigger,role(s),false)
  for(const id of ids){
   const btn=document.createElement('button')
   abilityButton(btn,id,true)
   group.append(btn)
  }
  row.onkeydown=e=>{if(e.key==='Escape'&&!group.hidden){expand(false);trigger.focus()}}
 }
 document.addEventListener('click',e=>{
  for(const b of document.querySelectorAll('.rolePicker[aria-expanded=true]')){
   const line=b.parentNode.querySelector('.instrumentStrip')
   if(!b.contains(e.target)&&!line.contains(e.target)){
    line.hidden=true;b.setAttribute('aria-expanded','false')
   }
  }
 })
 function preference(){
  if(!band.active()||guest.active())return
  const box=document.createElement('details')
  box.id='experiments'
  box.innerHTML='<summary>'+tr('Experiments','ניסויים')+'</summary><label class="singerChoice"><input id="useInstrument" type="checkbox">'+tr('Instrument per song','כלי נגינה לכל שיר')+'</label><small></small>'
  const toggle=box.querySelector('input')
  function load(){
   const me=band.myProfile()
   toggle.disabled=!me
   toggle.checked=enabled()
   box.querySelector('small').textContent=toggle.disabled?tr('Sync your band profile and list your instruments separated by commas.','סנכרנו את פרופיל הלהקה ורשמו כלים מופרדים בפסיקים.'):tr('Tap the instrument beside TL;DR to choose. Hold to switch between playable (color) and practice (gray). Your first listed instrument is the default. Saved on this device.','לחצו על הכלי לבחירה. לחיצה ארוכה מחליפה בין נגינה בצבע לתרגול באפור. הכלי הראשון בפרופיל הוא ברירת המחדל. נשמר במכשיר זה.')
  }
  box.ontoggle=load
  toggle.onchange=()=>localStorage.setItem(prefix()+'enabled',toggle.checked?'1':'0')
  $('#info').before(box)
  load()
 }
 function panel(){
  if(!enabled())return
  const choices=Object.keys(artwork)
  if(!choices.length)return
  const field=document.createElement('label')
  field.className='instrumentChoice'
  field.textContent=tr('My instrument','הכלי שלי')
  const select=document.createElement('select')
  select.id='instrument'
  select.add(new Option(tr('Default','ברירת מחדל'),''))
  for(const id of choices)select.add(new Option(labels()[id],id))
  select.value=role()
  select.onchange=()=>{
   const before=pos
   localStorage.setItem(key(song),select.value)
   render()
   if(!bars.length){pos=before;sync();paint()}
  }
  field.append(select)
  $('#extras').prepend(field)
 }
 function lyrics(fallback){
  const id=role()
  if(!id)return fallback
  const override=localStorage.getItem(key(song)+'/lyrics/'+id)
  return override==null?id==='voice':override==='1'
 }
 function setLyrics(value){
  const id=role()
  if(!id)return false
  localStorage.setItem(key(song)+'/lyrics/'+id,value?'1':'0')
  return true
 }
 function adapt(){
  if(!$('#instrument'))return
  const id=role(),pitched=concert()
  $('#panel').classList.toggle('concert',pitched)
  $('#showShapes').textContent=pitched?tr('Notes','צלילים'):tr('Shapes','אצבועים')
  $('.shapeList summary').textContent=pitched?tr('Chords','אקורדים'):tr('All shapes','כל האצבועים')
  $('#onlyLyrics').parentElement.querySelector('small').textContent=id?tr('This instrument and song','לכלי ולשיר הזה'):tr('All songs on this device','כל השירים במכשיר זה')
  if(pitched)$('#details').textContent=tr('Concert pitch · Tap a chord for notes','גובה צליל בפועל · לחצו על אקורד לצלילים')
  if(id==='bass'){
   for(const el of document.querySelectorAll('article .ch')){
    const c=el.dataset.c,slash=c.indexOf('/')
    const start=slash<0?0:slash+1,end=slash<0?parse(c)[1].length:c.length
    const note=document.createElement('em')
    note.className='lowNote';note.textContent=c.slice(start,end)
    el.classList.add('bassChord');el.replaceChildren(c.slice(0,start),note,c.slice(end))
   }
  }
  if(id==='drums'&&hasPage(song)){
   const parts=[...document.querySelectorAll('article .part')]
   const count=document.createElement('div')
   count.className='drumCount';count.dir='ltr'
   count.textContent=song.bpm+' BPM · '+(song.meta?.time||song.meter+tr(' beats per bar',' פעימות בתיבה'))
   $('#details').textContent=count.textContent
   if(song.meter>0&&song.meter<=12){
    for(let i=1;i<=song.meter;i++){
     const beat=document.createElement('i');beat.textContent=i;count.append(beat)
    }
   }
   $('article').prepend(count)
   parts.forEach((part,i)=>{
    const next=parts[i+1]
    if(!next)return
    const cue=document.createElement('small')
    cue.className='nextPart';cue.textContent='→ '+next.querySelector('b').textContent
    part.append(cue)
   })
  }
  $('#panel').classList.toggle('drums',id==='drums')
 }
 function tones(c){
  const parsed=parse(c)
  if(!parsed)return ''
  const [,root,q,slash]=parsed
  const bass=slash||root

  const intervals=({'':[0,4,7],m:[0,3,7],maj7:[0,4,7,11],m7:[0,3,7,10],7:[0,4,7,10],sus2:[0,2,7],sus4:[0,5,7],dim:[0,3,6],aug:[0,4,8],add9:[0,4,7,14],m7b5:[0,3,6,10]})[q]
  const notes=intervals?intervals.map((n,i)=>i?names[(pitch(root)+n)%12]:root).join(' · '):tr('Root','יסוד')+' '+root
  if(role()==='bass')return tr('Bass note','צליל בס')+' · '+bass+'   |   '+c+' · '+notes
  return notes+(slash?'   /   '+tr('Bass ','בס ')+bass:'')
 }
 function insight(s){
  const id=role(s)
  if(!id||s!==song)return ''
  const headings=[...document.querySelectorAll('#sheet .part b')].map(n=>n.textContent.trim()).filter(Boolean)
  const lines=id==='drums'||id==='voice'?[s.bpm+' BPM · '+s.meter+tr(' beats per bar',' פעימות בתיבה'),headings.join(' → ')]:
   ['guitar','lead'].includes(id)?[tr('Capo ','קאפו ')+(s.capo||0),songShapes().join(' · ')]:
   songShapes().map(c=>c+'   '+tones(c))
  return '<section class="readNote"><strong>'+esc(labels()[id])+'</strong><p dir="ltr">'+lines.filter(Boolean).map(esc).join('<br>')+'</p></section>'
 }
 return {strip,role,concert,preference,panel,lyrics,setLyrics,adapt,tones,insight}
})()
