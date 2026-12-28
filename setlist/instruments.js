'use strict'
// Only the available instruments belong to the shared profile. Song choices
// never enter a song object, an exported chart, or the sync queue.
const instruments=(()=>{
 const labels=()=>({
  guitar:tr('Guitar','גיטרה'),bass:tr('Bass','בס'),keys:tr('Keyboards','קלידים'),
  voice:tr('Vocals','שירה'),drums:tr('Drums','תופים')
 })
 const aliases={guitar:'guitar','lead guitar':'guitar','rhythm guitar':'guitar','גיטרה':'guitar',
  bass:'bass','bass guitar':'bass','בס':'bass',piano:'keys',keyboard:'keys',keyboards:'keys',keys:'keys','קלידים':'keys','פסנתר':'keys',
  singer:'voice',voice:'voice',vocals:'voice',vocal:'voice','שירה':'voice',drums:'drums',drummer:'drums','תופים':'drums'}
 const options=r=>[...new Set((r?.[3]||'').split(/[,;/\n]+/).map(v=>aliases[v.trim().toLowerCase()]).filter(v=>typeof v==='string'))]
 const prefix=()=>'setlist-instrument/'+band.id()+'/'+band.myProfile()?.[0]+'/'
 const enabled=()=>!!band.myProfile()&&localStorage.getItem(prefix()+'enabled')==='1'
 const key=s=>prefix()+s.uid
 function role(s=song){
  if(!s||!enabled())return ''
  const id=localStorage.getItem(key(s))
  return options(band.myProfile()).includes(id)?id:''
 }
 const concert=()=>['bass','keys','drums'].includes(role())
 // Selection and ability are independent. A practice view can be picked before learning the part.
 const artwork={
  voice:'<circle cx="16" cy="8" r="5"/><path d="m12 5 7 7M11 9 3 19l2 2 10-8"/>',
  drums:'<ellipse cx="12" cy="12" rx="9" ry="3"/><path d="M3 12v6c3 4 15 4 18 0v-6M6 15l3 5 3-5 3 5 3-5M4 2l7 8m9-8-6 8"/>',
  keys:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M7 6v12m5-12v12m5-12v12"/><path stroke-width="3" d="M7 6v6m5-6v6m5-6v6"/>',
  guitar:'<path d="M14 10c-2-4-6-3-6 0-1 2-5 0-6 5-1 6 7 10 10 4 1-4 1-2 4-4 2-2 0-4-2-5Zm0 0 6-7 2 2-7 6"/><circle cx="10" cy="14" r="1.6"/>',
  bass:'<path d="m10 14 9-11 3 1-2 3-10 9M8 16l2 2M11 11q-4-5-4 0c-1 3-5 1-5 5 0 6 7 8 10 4l5-7q-4 3-4 0"/>'
 }
 function strip(s,row){
  if(!enabled())return
  const ids=options(band.myProfile())
  if(!ids.length)return
  const group=document.createElement('div')
  group.className='instrumentStrip'
  group.setAttribute('role','group')
  group.setAttribute('aria-label',s.title)
  const status=document.createElement('small')
  status.setAttribute('role','status')
  for(const id of ids){
   const btn=document.createElement('button'),name=labels()[id],ability=key(s)+'/can/'+id
   btn.dataset.role=id
   btn.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7">'+artwork[id]+'</svg>'
   function update(){
    const can=localStorage.getItem(ability)==='1'
    btn.classList.toggle('canPlay',can)
    btn.setAttribute('aria-pressed',String(role(s)===id))
    btn.setAttribute('aria-label',name+(can?tr(', I can play this',', אני יודע לנגן'):''))
    btn.title=name+tr(' · Hold or Shift+Enter to toggle “I can play this”',' · לחיצה ארוכה לסימון יכולת נגינה')
    btn.setAttribute('aria-keyshortcuts','Shift+Enter')
   }
   function mark(){
    const can=localStorage.getItem(ability)!=='1'
    if(can)localStorage.setItem(ability,'1')
    else localStorage.removeItem(ability)
    update()
    status.textContent=name+(can?tr(' ✓ Can play',' ✓ מנגן'):tr(' · Unmarked',' · הוסר'))
   }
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
    localStorage.setItem(key(s),role(s)===id?'':id)
    const top=$('#songsView').scrollTop
    refreshTracks()
    $('#songsView').scrollTop=top
    const next=row.querySelector('.instrumentStrip')
    next.lastChild.textContent=labels()[role(s)]||tr('Default','ברירת מחדל')
    if(!e.detail)next.querySelector('[data-role="'+id+'"]').focus({preventScroll:true})
   }
   update();group.append(btn)
  }
  status.textContent=labels()[role(s)]||''
  group.append(status);row.append(group)
 }
 function preference(){
  if(!band.active()||guest.active())return
  const box=document.createElement('details')
  box.id='experiments'
  box.innerHTML='<summary>'+tr('Experiments','ניסויים')+'</summary><label class="singerChoice"><input id="useInstrument" type="checkbox">'+tr('Instrument per song','כלי נגינה לכל שיר')+'</label><small></small>'
  const toggle=box.querySelector('input')
  function load(){
   const me=band.myProfile()
   toggle.disabled=!options(me).length
   toggle.checked=enabled()
   box.querySelector('small').textContent=toggle.disabled?tr('Sync your band profile and list your instruments separated by commas.','סנכרנו את פרופיל הלהקה ורשמו כלים מופרדים בפסיקים.'):tr('Tap an icon under a song to pick it or tap again to reset. Hold to mark ✓ I can play this. Saved on this device.','לחיצה על כלי מתחת לשיר לבחירה או לאיפוס. לחיצה ארוכה לסימון ✓ יכולת נגינה. נשמר במכשיר זה.')
  }
  box.ontoggle=load
  toggle.onchange=()=>localStorage.setItem(prefix()+'enabled',toggle.checked?'1':'0')
  $('#info').before(box)
  load()
 }
 function panel(){
  if(!enabled())return
  const choices=options(band.myProfile())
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
    if(slash<0)continue
    const note=document.createElement('em')
    note.className='lowNote';note.textContent=c.slice(slash+1)
    el.replaceChildren(c.slice(0,slash+1),note)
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
   id==='guitar'?[tr('Capo ','קאפו ')+(s.capo||0),songShapes().join(' · ')]:
   songShapes().map(c=>c+'   '+tones(c))
  return '<section class="readNote"><strong>'+esc(labels()[id])+'</strong><p dir="ltr">'+lines.filter(Boolean).map(esc).join('<br>')+'</p></section>'
 }
 return {strip,role,concert,preference,panel,lyrics,setLyrics,adapt,tones,insight}
})()
