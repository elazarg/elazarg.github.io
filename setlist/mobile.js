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
 attachTools(s,modal)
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
  if(!e.isPrimary||e.button!==0)return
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
 $('#more').onclick=()=>sheetDialog('#settings')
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
 if(!song)return
 $('#extras').open=false
 sheetDialog('#panel')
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
 $('#menu').onclick=menu
 $('#backSet').onclick=()=>{panel.close();history.back()}

 $('#next').onclick=()=>{panel.close();stop();openSong(plans.next(i,1))}
 $('#prev').onclick=()=>{panel.close();stop();openSong(plans.next(i,-1))}
 $('#rewind').onclick=()=>{panel.close();stop();pos=0;paint()}
 $('#jump').onclick=()=>{panel.close();sheetDialog('#jumpList')}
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
 sheet.onclick=e=>{
  if(pinch||performance.now()<ignoreUntil)return
  const ch=e.target.closest('.ch')
  if(ch)diagram(ch.dataset.c)
  else if(e.target.closest('.part'))sheetDialog('#jumpList')
 }
}
function sizeAt(size,y,persist){
 const sheet=$('#sheet')
 size=Math.min(44,Math.max(song.fit?song.minSize||15:13,Math.round(size)))
 const elements=[...sheet.querySelectorAll('.vocal,.part,.changes')]
 const anchor=elements.find(el=>el.offsetTop+el.offsetHeight>sheet.scrollTop+y)
 const delta=anchor?anchor.offsetTop-sheet.scrollTop:0
 device.setSize(song,size)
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
 $('#jump').disabled=!$('.part')
}
function highlightSection(){
 const sheet=$('#sheet')
 const idx=[...sheet.querySelectorAll('.part')].findLastIndex(h=>h.offsetTop-sheet.scrollTop<=sheet.clientHeight*.26)
 const next=$('#parts').children[Math.max(idx,0)]
 if(next&&!next.classList.contains('current')){
 $('#parts .current')?.classList.remove('current');next.classList.add('current')
 }
}
