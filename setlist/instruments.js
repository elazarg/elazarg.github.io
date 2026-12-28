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
 const concert=()=>['bass','keys'].includes(role())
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
   box.querySelector('small').textContent=toggle.disabled?tr('Sync your band profile and list your instruments separated by commas.','סנכרנו את פרופיל הלהקה ורשמו כלים מופרדים בפסיקים.'):tr('Choose from your profile in the expanded song controls. Saved only on this device.','בחרו כלי מהפרופיל בפקדי השיר המורחבים. הבחירה נשמרת רק במכשיר זה.')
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
  return override==null?id==='voice'||id==='drums':override==='1'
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
  if(id==='drums')$('#details').textContent=song.bpm+' BPM · '+song.meter+tr(' beats per bar',' פעימות בתיבה')
  $('#panel').classList.toggle('drums',id==='drums')
 }
 function tones(c){
  const parsed=parse(c)
  if(!parsed)return ''
  const [,root,q,slash]=parsed
  const bass=slash||root
  if(role()==='bass')return tr('Bass note','צליל בס')+' · '+bass
  const intervals=({'':[0,4,7],m:[0,3,7],maj7:[0,4,7,11],m7:[0,3,7,10],7:[0,4,7,10],sus2:[0,2,7],sus4:[0,5,7],dim:[0,3,6],aug:[0,4,8],add9:[0,4,7,14],m7b5:[0,3,6,10]})[q]
  const notes=intervals?intervals.map((n,i)=>i?names[(pitch(root)+n)%12]:root).join(' · '):tr('Root','יסוד')+' '+root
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
 return {role,concert,preference,panel,lyrics,setLyrics,adapt,tones,insight}
})()
