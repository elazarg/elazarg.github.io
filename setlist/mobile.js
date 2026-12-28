'use strict'
let listTop=0
function mediaLinks(s){
 const q=encodeURIComponent(s.artist.split(' · ')[0]+' '+s.title)
 return '<div class="media" dir="ltr"><a target="_blank" rel="noopener noreferrer" href="https://open.spotify.com/search/'+q+'">Spotify ↗</a><a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/results?search_query='+q+'">YouTube ↗</a></div>'
}
function songActions(i){
 const s=list[i],can=plans.can(),chart=hasPage(s)
 const link=hasGuitar(s)&&band.active()?'':recommendation(s)
 const play=chart?'<button class="primary" id="startSong">'+tr('Play','נגינה')+'</button>':noteRow(s)[2]?'<button id="startSong">'+tr('Show cue','הצגת רמז')+'</button>':''
 const editButton=can?'<button id="adjust" '+(!chart?'class="primary"':'')+'>'+(hasGuitar(s)?tr('Edit chart','עריכת דף'):chart?tr('Add chords','הוספת אקורדים'):tr('Add chart','הוספת דף'))+'</button><button id="toPlan">'+tr('Add to setlist','הוספה לרשימה')+'</button>':''
 popup('<h2 dir="auto">'+esc(s.title)+'</h2><p class="subtitle" dir="auto">'+esc(s.artist)+'</p>'+mediaLinks(s)+'<nav>'+play+editButton+'</nav>'+link)
 if(!guest.active())attachTools(s,modal)
 if($('#startSong'))$('#startSong').onclick=()=>{
  modal.close()
  if(chart)return openSong(i)
  listTop=$('#tracks').scrollTop;history.pushState({},'','#stage');stage(i)
 }
 if($('#adjust'))$('#adjust').onclick=()=>{if(!hasGuitar(s))edit(i);else{modal.close();arrangeChart(i)}}
 if($('#toPlan'))$('#toPlan').onclick=()=>plans.include(s)
}
function hold(target,fn){
 let start,timer,swallow=0
 const cancel=()=>{clearTimeout(timer);start=null}
 target.addEventListener('contextmenu',e=>{e.preventDefault();if(e.pointerType==='mouse'&&performance.now()>swallow)fn(e.target,e.clientY)})
 target.addEventListener('pointerdown',e=>{
  cancel()
  if(!e.isPrimary||e.button!==0||e.target.closest('.rolePicker,.instrumentStrip'))return
  start=[e.clientX,e.clientY]
  timer=setTimeout(()=>{
   swallow=performance.now()+800
   fn(e.target,e.clientY)
   navigator.vibrate?.(20)
  },510)
 })
 target.addEventListener('pointermove',e=>{if(start&&Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>9)cancel()})
 for(const ev of ['pointerup','pointercancel','pointerleave','scroll'])target.addEventListener(ev,cancel)
 target.addEventListener('click',e=>{if(performance.now()<swallow){e.preventDefault();e.stopImmediatePropagation();swallow=0}},true)
}
function sheetDialog(id){
 const d=$(id)
 d.showModal();d.scrollTop=0
 d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)d.close()}}
}
function homeTools(){
 const tracks=$('#tracks')
 tracks.scrollTop=listTop
 tracks.onscroll=()=>{listTop=tracks.scrollTop}
 hold(tracks,t=>{let b=t.closest('.song');if(b)songActions(+b.dataset.track)})
 $('#more').onclick=()=>{
  const settings=$('#settings')
  for(const section of settings.querySelectorAll('details'))section.open=false
  sheetDialog('#settings')
  settings.querySelector('.settingsBody').scrollTop=0
 }
 const search=$('#songFilter')
 $('#searchToggle').onclick=()=>{
  search.hidden=!search.hidden
  if(search.hidden){search.value='';search.oninput()}else search.focus()
 }
 search.oninput=()=>{
  for(const row of tracks.children)row.hidden=!row.textContent.toLowerCase().includes(search.value.trim().toLowerCase())
 }
 search.onkeydown=e=>{if(e.key==='Escape')$('#searchToggle').click()}

}
function menu(){
 if(!song||$('#panel').open)return
 $('#panel').openControls()
}
function goToLine(node,play=false){
 const sheet=$('#sheet')
 stop()
 if(bars.length){
  const bar=node.closest('.bar')||bars.find(b=>b.offsetTop>=node.offsetTop)||bars.at(-1)
  pos=bars.indexOf(bar)/bars.length
 }else{
  const top=node.getBoundingClientRect().top-sheet.getBoundingClientRect().top+sheet.scrollTop
  pos=Math.max(0,Math.min(.99999,(top-8)/Math.max(1,sheet.scrollHeight-sheet.clientHeight)))
 }
 paint()
 if(play)toggle()
}
function bindStage(i){
 const sheet=$('#sheet'),panel=$('#panel')
 bindSongSheet(panel)
 $('#backSet').onclick=()=>{panel.close();history.back()}

 $('#rewind').onclick=()=>{panel.close();stop();pos=0;paint()}
 $('#fontDown').onclick=()=>sizeAt((device.size(song))-2,sheet.clientHeight*.32,true)
 $('#fontUp').onclick=()=>sizeAt((device.size(song))+2,sheet.clientHeight*.32,true)
 $('#font').onclick=()=>sizeAt(device.def(),sheet.clientHeight*.32,true)
 $('#shapesList').onclick=e=>{if(e.target.dataset.c)diagram(e.target.dataset.c)}
 hold(sheet,(target,y)=>{
  if(!hasPage(song))return
  const change=target.closest('.ch')
  if(change){diagram(change.dataset.c);return}
  const node=target.closest('.vocal,.part,.bar,.changes,.unit')||document.elementFromPoint(sheet.clientWidth/2,y)?.closest('.vocal,.part,.bar,.changes')
  if(node)goToLine(node,true);else menu()
 })
 let pinch=null,ignoreUntil=0
 const gap=t=>Math.hypot(t[1].clientX-t[0].clientX,t[1].clientY-t[0].clientY)
 sheet.addEventListener('touchstart',e=>{
  if(e.touches.length!==2)return
  e.preventDefault()
  const [a,b]=e.touches
  pinch={gap:Math.max(1,gap(e.touches)),size:device.size(song),y:(a.clientY+b.clientY)/2-sheet.getBoundingClientRect().top,playing:running}
  stop()
 },{passive:false})
 sheet.addEventListener('touchmove',e=>{
  if(!pinch||e.touches.length!==2){if(running)stop();return}
  e.preventDefault();sizeAt(pinch.size*gap(e.touches)/pinch.gap,pinch.y,false)
 },{passive:false})
 function finish(e){
  if(!pinch||e.touches.length>=2)return
  const resume=pinch.playing;pinch=null;ignoreUntil=performance.now()+450;save()
  if(resume)toggle()
 }
 sheet.addEventListener('touchend',finish);sheet.addEventListener('touchcancel',finish)
 sheet.addEventListener('wheel',e=>{
  if(e.ctrlKey){e.preventDefault();sizeAt((device.size(song))-Math.sign(e.deltaY),e.clientY-sheet.getBoundingClientRect().top,true)}
  else stop()
 },{passive:false})
 let lastTap=null,contact=null
 // Mobile browsers can retarget a lyric touch to the nearest chord button.
 sheet.addEventListener('pointerdown',e=>{
  contact=null
  if(!e.isPrimary){lastTap=null;return}
  if(e.pointerType==='touch'){
   const hit=document.elementFromPoint(e.clientX,e.clientY)
   if(hit?.closest('.word'))contact={target:hit,x:e.clientX,y:e.clientY}
  }
 })
 sheet.addEventListener('pointercancel',()=>{lastTap=contact=null})
 sheet.onclick=e=>{
  if(pinch||performance.now()<ignoreUntil)return
  const target=contact?.target||e.target,x=contact?.x??e.clientX,y=contact?.y??e.clientY
  contact=null
  const ch=target.closest('.ch')
  if(ch||target.closest('.part,button,a,summary,input')||!hasPage(song)){
   lastTap=null
   if(ch)diagram(ch.dataset.c)
   else if(target.closest('.part'))sheetDialog('#jumpList')
   return
  }
  const now=performance.now()
  if(lastTap&&now-lastTap.time<340&&Math.hypot(x-lastTap.x,y-lastTap.y)<32){
   lastTap=null
   const input=$('#fit')
   input.checked=!input.checked
   input.onchange(y-sheet.getBoundingClientRect().top)
   const hint=document.createElement('div')
   hint.className='fitHint';hint.setAttribute('role','status')
   hint.textContent=song.fit?tr('Fit rows on','התאמה מופעלת'):tr('Fit rows off','התאמה כבויה')
   sheet.append(hint);setTimeout(()=>hint.remove(),950)
  }else lastTap={time:now,x,y}
 }
}
function sizeAt(size,y,persist,resizeFont=true){
 const sheet=$('#sheet')
 size=Math.min(44,Math.max(13,Math.round(size)))
 const elements=[...sheet.querySelectorAll('.vocal,.part,.changes')]
 const anchor=elements.find(el=>el.offsetTop+el.offsetHeight>sheet.scrollTop+y)
 const delta=anchor?anchor.offsetTop-sheet.scrollTop:0
 if(resizeFont)device.setSize(song,size)
 sheet.style.fontSize=size+'px'
 $('#font').textContent=size+' px'
 fitRows()
 if(anchor)sheet.scrollTop=anchor.offsetTop-delta
 if(!bars.length)pos=sheet.scrollTop/Math.max(1,sheet.scrollHeight-sheet.clientHeight)
 previous=sheet.scrollTop;paint(false);sync()
 if(persist)save()
}
function refreshPanel(){
 $('#font').textContent=(device.size(song))+' px'
 $('#details').innerHTML=setupLine()
 $('#riffs').replaceChildren(...document.querySelectorAll('#sheet .riff'))
 $('#shapesList').innerHTML=songShapes().map(n=>'<button data-c="'+esc(n)+'">'+esc(n)+'</button>').join('')
}
function highlightSection(){
 const sheet=$('#sheet')
 const idx=[...sheet.querySelectorAll('.part')].findLastIndex(h=>h.offsetTop-sheet.scrollTop<=sheet.clientHeight*.26)
 const next=$('#parts').children[Math.max(idx,0)]
 if(next&&!next.classList.contains('current')){
 $('#parts .current')?.classList.remove('current');next.classList.add('current')
 }
}

// The dialog owns the gesture. The lyrics keep their own scroll position.
function bindSongSheet(panel){
 const handle=$('#sheetHandle'),extra=$('#extras'),launcher=$('#menu')
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let drag=null,expanded=false,animation,ignoreClick=false
 function motion(keyframes,finish){
  animation?.cancel()
  if(reduce.matches){finish?.();return}
  animation=panel.animate(keyframes,{duration:180,easing:'cubic-bezier(.22,.8,.3,1)'})
  animation.onfinish=()=>finish?.()
 }
 function settle(full,animate=true){
  const from=panel.getBoundingClientRect().height
  expanded=full
  panel.style.height=''
  panel.classList.remove('dragging')
  extra.hidden=!full
  extra.inert=!full
  handle.setAttribute('aria-expanded',String(full))
  handle.title=full?tr('Collapse controls','צמצום כלים'):tr('Expand controls','הרחבת כלים')
  handle.setAttribute('aria-label',handle.title)
  panel.scrollTop=0
  const to=panel.getBoundingClientRect().height
  if(animate&&to!==from)motion([{height:from+'px'},{height:to+'px'}])
 }
 function dismiss(){
  if(!panel.open)return
  motion([{transform:'translateY(0)'},{transform:'translateY(100%)'}],()=>panel.close())
 }
 panel.openControls=()=>{
  animation?.cancel()
  sheetDialog('#panel')
  settle(false,false)
  motion([{transform:'translateY(100%)'},{transform:'translateY(0)'}])
 }
 panel.addEventListener('close',()=>{
  animation?.cancel()
  drag=null
  settle(false,false)
 })
 launcher.onclick=menu
 handle.onclick=()=>settle(!expanded)
 // Capture the pointer on the grip so it can leave the dialog while pulling.
 function begin(y,id,launch=false){
  animation?.cancel()
  drag={id,y,last:y,ms:performance.now(),speed:0,launch,active:false}
 }
 function move(y){
  const d=drag,delta=d.y-y
  if(!d.active){
   if(Math.abs(delta)<7||d.launch&&delta<0)return
   d.active=true
   if(d.launch){panel.openControls();animation?.cancel()}
   panel.classList.add('dragging')
   d.start=d.launch?0:panel.offsetHeight
   extra.hidden=false
   extra.inert=true
   panel.style.height='auto'
   d.max=panel.offsetHeight
   panel.scrollTop=0
  }
  const now=performance.now()
  if(now>d.ms)d.speed=(d.last-y)/(now-d.ms)
  d.last=y;d.ms=now
  panel.style.height=Math.max(1,Math.min(d.max,d.start+delta))+'px'
 }
 function end(cancelled){
  const d=drag
  drag=null
  if(!d?.active)return
  ignoreClick=true
  setTimeout(()=>ignoreClick=false,350)
  panel.classList.remove('dragging')
  extra.inert=false
  const dy=d.y-d.last
  const flick=performance.now()-d.ms<100&&Math.abs(d.speed)>.55
  if(cancelled){if(d.launch)panel.close();else settle(expanded);return}
  if(d.launch){settle(dy>230||dy>95&&flick);return}
  if(Math.abs(dy)<(flick?16:42)){settle(expanded);return}
  if(dy>0)settle(true)
  else if(expanded&&-dy<d.start*.52)settle(false)
  else dismiss()
 }
 for(const el of [handle,launcher]){
  el.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||drag)return
   ignoreClick=false
   el.setPointerCapture(e.pointerId)
   begin(e.clientY,e.pointerId,el===launcher)
  })
  el.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)move(e.clientY)})
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
   el.addEventListener(type,e=>{if(drag?.id===e.pointerId)end(type!=='pointerup')})
  }
  el.addEventListener('click',e=>{
   if(ignoreClick&&e.detail){e.preventDefault();e.stopImmediatePropagation();ignoreClick=false}
  },true)
 }
 // Native scrolling wins in the expanded contents. At the top, pull down to collapse.
 panel.addEventListener('touchstart',e=>{
  if(drag?.id==='body')end(true)
  if(drag||e.touches.length!==1||panel.scrollTop>0||e.target.closest('.panelhead,input,select,textarea,a'))return
  begin(e.touches[0].clientY,'body')
 },{passive:true})
 panel.addEventListener('touchmove',e=>{
  if(drag?.id!=='body')return
  const y=e.touches[0].clientY
  if(!drag.active&&(expanded||panel.scrollHeight>panel.clientHeight+1)&&y<drag.y){drag=null;return}
  if(!e.cancelable){end(true);return}
  if(Math.abs(y-drag.y)>=7||drag.active){e.preventDefault();move(y)}
 },{passive:false})
 for(const type of ['touchend','touchcancel'])panel.addEventListener(type,()=>{
  if(drag?.id==='body')end(type==='touchcancel')
 })
}
