'use strict'
const device=(()=>{
 const k='setlist-device-v1',saved=JSON.parse(localStorage.getItem(k)||'{}')
 const system=window.matchMedia('(prefers-color-scheme: light)')
 function apply(){
  const light=saved.theme==='light'||saved.theme==='system'&&system.matches
  document.documentElement.dataset.theme=light?'light':'dark'
  const meta=document.querySelector('meta[name="theme-color"]')
  if(meta)meta.content=light?'#f5f7f3':'#101415'
 }
 apply();system.addEventListener('change',apply)
 const keyFor=s=>(band.active()?band.id():'self')+'/'+plans.trk(s)
 const def=()=>saved.font||20
 const size=s=>{
  const n=saved.sizes?.[keyFor(s)]
  return Math.max(s.fit?s.minSize||15:13,n===0?def():n||saved.font||s.size||20)
 }
 function persist(){localStorage.setItem(k,JSON.stringify(saved))}
 function chordPreference(id){
  const label=document.createElement('label')
  label.className='check singerChoice'
  label.innerHTML='<input type="checkbox" id="'+id+'"><span>'+tr('Hide chords','הסתרת אקורדים')+'<small>'+tr('All songs on this device','כל השירים במכשיר זה')+'</small></span>'
  const input=label.firstChild
  input.checked=!!saved.hideChords
  input.onchange=()=>{
   saved.hideChords=input.checked
   persist()
   if(song)applySingerView(true)
  }
  return label
 }
 function setSize(s,n){
  saved.sizes??={}
  if(n==null||n===def())saved.sizes[keyFor(s)]=0
  else saved.sizes[keyFor(s)]=n
  persist()
 }
 function setup(){
  const panel=$('#settings')
  $('#privateConfig').hidden=band.active()
  $('#bandConfig').hidden=!band.active()
  const body=panel.querySelector('.preferences')
  body.innerHTML='<h3>'+tr('Appearance','תצוגה')+'</h3><label>'+tr('Theme','ערכת צבעים')+'<select id="theme"><option value="dark">'+tr('Dark','כהה')+'</option><option value="light">'+tr('Light','בהיר')+'</option><option value="system">'+tr('System','לפי המכשיר')+'</option></select></label>'+
   '<label>'+tr('Language','שפה')+'<select class="lang"><option value="en">English</option><option value="he">עברית</option></select></label>'+
   '<h3>'+tr('Charts on this device','דפי שירים במכשיר זה')+'</h3>'+
   '<label id="capoPref">'+tr('Capo in list','קאפו ברשימה')+'<select id="listCapo"><option value="changes">'+tr('Changes only','רק שינויים')+'</option><option value="always">'+tr('Always','תמיד')+'</option><option value="never">'+tr('Never','אף פעם')+'</option></select></label>'+
   '<label for="defaultSize">'+tr('Default text size','גודל טקסט רגיל')+'<output dir="ltr"></output></label><input type="range" id="defaultSize" min="13" max="44">'+
   '<div id="fontSample" dir="auto">'+tr('One, two, three, four','אחת, שתיים, שלוש, ארבע')+'</div><button id="allSizes">'+tr('Apply to all songs','החלה על כל השירים')+'</button>'
  const picker=$('#capoPref')
  panel.querySelector('.lang').value=he?'he':'en'
  panel.querySelector('.lang').onchange=language
  picker.before(chordPreference('hideChordsDevice'))
  const labels=$('#listCapo')
  labels.value=saved.capoLabels||'changes';picker.hidden=!!saved.hideChords
  labels.onchange=()=>{saved.capoLabels=labels.value;persist()}
  $('#hideChordsDevice').addEventListener('change',()=>picker.hidden=!!saved.hideChords)
  panel.addEventListener('close',()=>{if(panel.isConnected&&!song&&$('#tracks')){for(const el of document.querySelectorAll('.capoHint,.listNote,.libraryRow .ugLink'))el.remove();displayTracks()}})
  const theme=$('#theme'),range=$('#defaultSize')
  theme.value=saved.theme||'dark';range.value=def()
  theme.onchange=()=>{saved.theme=theme.value;apply();persist()}
  function sample(){
   body.querySelector('output').textContent=range.value+' px'
   $('#fontSample').style.fontSize=range.value+'px'
  }
  sample()
  range.oninput=()=>{saved.font=+range.value;sample();persist()}
  $('#allSizes').onclick=()=>{
   if(!confirm(tr('Reset individual song sizes on this device?','לאפס גדלים לשירים במכשיר?')))return
   saved.sizes={};saved.font=+range.value;persist();$('#allSizes').textContent=tr('Applied','בוצע')
  }
 }
 return {size,def,setSize,setup,chordPreference,capoLabels:()=>saved.hideChords?'never':saved.capoLabels||'changes',lyricsOnly:()=>!!saved.hideChords}
})()

const symbols={
 music:'M9 17V5l11-2v12M9 9l11-2M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M20 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',
 library:'M4 4v16M8 4v16M12 4v16M16 5l4 14',
 access:'M15 20v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 10h6m-3-3v6',
 refresh:'M20 4v6h-6M4 20v-6h6M20 10a8.2 8.2 0 0 0-15-3M4 14a8.2 8.2 0 0 0 15 3',
 sliders:'M3 7h6m4 0h8M3 17h11m4 0h3M9 4v6m9 4v6',
 add:'M12 5v14M5 12h14',
 order:'M3 6h9M3 12h9M3 18h9M18 4v16m-3-13 3-3 3 3m-6 10 3 3 3-3',
 lists:'M4 5h10M4 10h10M4 15h6M17 17V4l4 1M17 17a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0',
 band:'M15 21v-2a6 5 0 0 0-12 0v2M12.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4a3.5 3.5 0 0 1 0 7M21 21v-2q0-4-4-5',
 settings:'M9 4l.8-2h4.4l.8 2 2.3 1.3 2.2-.3 2.1 3.7-1.4 1.8v3l1.4 1.8-2.1 3.7-2.2-.3-2.3 1.3-.8 2H9.8L9 20l-2.3-1.3-2.2.3-2.1-3.7 1.4-1.8v-3L2.4 8.7 4.5 5l2.2.3ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 heart:'M12 20C0 12 2 4 7 4q3 0 5 3 2-3 5-3c5 0 7 8-5 16Z'
}
function icon(name){return '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+symbols[name]+'"/></svg>'}
function currentTab(){
 return main.querySelector('[role=tab][aria-selected=true]')?.getAttribute('aria-controls').slice(0,-4)||'songs'
}
function selectTab(name,refresh=true){
 const dest=$('#'+name+'View')
 if(!dest)return
 const prev=currentTab()
 if(refresh&&prev===name)return
 if(refresh&&prev==='songs')listTop=$('#tracks').scrollTop
 for(const button of main.querySelectorAll('[role=tab]')){
  const view=document.getElementById(button.getAttribute('aria-controls'))
  const selected=view===dest
  button.setAttribute('aria-selected',String(selected))
  button.tabIndex=selected?0:-1
  if(!selected&&view.id!=='songsView'){
   if(!view.hidden)view.dataset.top=view.scrollTop
   view.replaceChildren()
  }
  view.hidden=!selected
 }
 if(name==='sets')plans.render()
 else if(name==='band')groupPage(refresh)
 else $('#tracks').scrollTop=listTop
 if(name!=='songs')dest.scrollTop=Number(dest.dataset.top)||0
}
function libraryUI(){
 const hero=$('.hero'),logo=$('.brand'),add=$('.hero>button')
 logo.lastChild.remove()
 logo.append($('#status'))
 logo.after(hero)
 if(!band.active()){
  const info=document.createElement('div'),count=hero.querySelector('small:not(.collectionName)')
  info.className='privateInfo'
  count.before(info)
  info.append(count,$('#drive'))
 }
 $('#more').innerHTML=icon('settings')
 // These actions belong to Songs. Tab labels and destinations never change.
 add.remove()
 if(plans.can()){
  if(plans.active()){
   add.id='arrangeSet'
   add.className='miniAdd'
   add.setAttribute('aria-label',tr('Arrange setlist','סידור רשימה'))
   add.innerHTML=icon('order')+'<span>'+tr('Arrange','סידור')+'</span>'
   $('#searchToggle').before(add)
  }
  const plus=document.createElement('button')
  plus.id='newSong';plus.className='miniAdd';plus.innerHTML=icon('add')
  plus.setAttribute('aria-label',plans.active()?tr('Add song to library','הוספת שיר לספרייה'):tr('Add song','הוספת שיר'))
  plus.title=plus.getAttribute('aria-label')
  $('#searchToggle').before(plus);plus.onclick=()=>edit(-1)
 }
 const tabs=[...main.querySelectorAll('[role=tab]')]
 for(const [i,button] of tabs.entries()){
  button.onclick=()=>selectTab(button.getAttribute('aria-controls').slice(0,-4))
  button.onkeydown=e=>{
   const step=he?-1:1
   const at={ArrowRight:i+step,ArrowLeft:i-step,Home:0,End:tabs.length-1}[e.key]
   if(at==null)return
   e.preventDefault()
   const target=tabs[(at+tabs.length)%tabs.length]
   target.click();target.focus({preventScroll:true})
  }
 }
 if(plans.hasDraft())$('#plans').classList.add('draftAvailable')
 displayTracks()
 device.setup()
}
// Keep touch gestures on controls. Editing and native text entry still support copy/paste.
document.addEventListener('contextmenu',e=>{
 if(!e.target.closest('input,textarea,[contenteditable],audio,a[href]'))e.preventDefault()
})

function displayTracks(){
 const mode=device.capoLabels()
 let prev=0
 for(const title of document.querySelectorAll('#tracks .song[data-track]')){
  const i=+title.dataset.track,s=list[i],cue=noteRow(s)[2]
  const row=title.parentNode,more=row.querySelector('.trackMore'),trackInfo=title.children[1]
  const guitar=hasGuitar(s),capo=+(s.capo??s.sourceCapo??0)
  const label=guitar&&mode!=='never'&&(mode==='always'||capo!==prev)
  if(guitar)prev=capo
  row.classList.add('libraryRow')
  const pending=title.querySelector('.pending')
  title.querySelector('.tempo')?.remove()
  trackInfo.querySelector('small').textContent=[s.artist,hasPage(s)?s.bpm+' BPM':''].filter(Boolean).join(' · ')
  if(pending)trackInfo.append(pending)
  if(!guitar)more.insertAdjacentHTML('beforebegin',recommendation(s,true))
  const hint=label?(capo?'Capo '+capo:tr('No capo','ללא קאפו')):''
  if(hint){
   const info=document.createElement('span');info.className='capoHint';info.textContent=hint
   title.append(info)
  }
  more.innerHTML=cue?'<svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none"><path d="M7 5l5 5-5 5"/></svg>':'•••'
  if(cue)more.setAttribute('aria-label','TL;DR · '+s.title)
  more.classList.toggle('hasNote',!!cue)
  if(!hasPage(s)){
   title.classList.add('songIdea')
   if(cue){const text=document.createElement('small');text.className='listNote';text.dir='auto';text.textContent=cue;trackInfo.append(text)}
   else if(!s.artist)trackInfo.querySelector('small').textContent=tr('No chart yet','עדיין אין דף')
  }
 }
}
