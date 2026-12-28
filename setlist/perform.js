'use strict'
function fitRows(){
 if(!song||!$('#sheet'))return
 const rows=[...document.querySelectorAll('#sheet .vocal,#sheet .changes:not(.measures .changes)')]
 const size=device.size(song),min=Math.min(size,song.minSize||13)
 for(const row of rows){row.style.fontSize='';row.classList.toggle('measuring',!!song.fit)}
 if(!device.lyricsOnly())alignCues()
 if(!song.fit)return
 const limits=rows.map(row=>[min,size])
 // Measure the actual font and inline chord positions rather than estimating by character count.
 for(let n=0;n<6;n++){
  // scrollWidth rounds off fractional pixels and includes chord hit targets.
  const widths=rows.map(r=>{
   const box=r.getBoundingClientRect()
   if(!box.width)return true
   if(!r.classList.contains('vocal'))return r.scrollWidth<=r.clientWidth
   const end=r.lastElementChild?.getBoundingClientRect()
   return !end||(r.dir==='rtl'?end.left>=box.left:end.right<=box.right)
  })
  const next=rows.map((row,i)=>{
   const x=limits[i],current=parseFloat(row.style.fontSize)||size
   if(widths[i])x[0]=current
   else x[1]=Math.max(min,current-1)
   return Math.ceil((x[0]+x[1])/2)
  })
  for(const [i,r] of rows.entries())r.style.fontSize=next[i]+'px'
 }
 for(const row of rows)row.classList.remove('measuring')
 // Check the final flex layout too, including hidden chord-only units.
 const wrapped=rows.filter(row=>{
  if(parseFloat(row.style.fontSize)<=min||!row.classList.contains('vocal'))return false
  const words=[...row.children].filter(el=>el.offsetHeight)
  return words.length>1&&words.at(-1).offsetTop+words.at(-1).offsetHeight>words[0].offsetTop+words[0].offsetHeight+2
 })
 for(const row of wrapped)row.style.fontSize=Math.max(min,parseFloat(row.style.fontSize)-1)+'px'
}
function applySingerView(preserve=false){
 const sheet=$('#sheet'),hidden=device.lyricsOnly()
 const original=sheet.scrollTop
 const anchor=preserve&&!bars.length&&original>0&&[...sheet.querySelectorAll('.vocal,.part')].find(n=>n.offsetTop+n.offsetHeight>original+sheet.clientHeight*.18)
 const delta=anchor?anchor.offsetTop-original:0
 sheet.classList.toggle('lyricsOnly',hidden)
 $('#panel').classList.toggle('singerPanel',hidden)
 $('#onlyLyrics').checked=hidden
 $('#showChords').hidden=!hidden
 $('#showShapes').hidden=hidden
 // Keep the actual chart in place for editing, section jumps and timed bar playback.
 const empty=$('#emptyVocals')
 if(empty)empty.remove()
 if(hidden&&hasPage(song)&&!sheet.querySelector('.vocal')){
  const note=document.createElement('div')
  note.id='emptyVocals'
  note.innerHTML='<p>'+tr('This chart has no lyrics.','אין מילים בדף הזה.')+'</p><button>'+tr('Show chords','הצגת אקורדים')+'</button>'
  note.querySelector('button').onclick=()=>$('#onlyLyrics').click()
  sheet.querySelector('article').prepend(note)
 }
 if(!preserve)return
 fitRows()
 if(!bars.length){
  const max=sheet.scrollHeight-sheet.clientHeight
  sheet.scrollTop=anchor?anchor.offsetTop-delta:pos*max
  pos=max>0?sheet.scrollTop/max:pos
 }
 paint();sync();highlightSection()
}
function performanceOptions(i){
 const fit=$('#fit'),floor=$('#floor')
 fit.checked=!!song.fit;floor.value=song.minSize||13
 function adjust(y){
  floor.value=Math.max(12,Math.min(32,Math.round(+floor.value||13)))
  song.minSize=+floor.value;song.fit=fit.checked
  sizeAt(device.size(song),typeof y==='number'?y:$('#sheet').clientHeight*.32,true,false)
 }
 fit.onchange=floor.onchange=adjust
 attachTools(song,$('#panel'),true)
 $('#editSong').hidden=!plans.can()
 $('#editSong').onclick=()=>{$('#panel').close();arrangeChart(i)}
 $('#sourceEdit').hidden=band.active()
 $('#sourceEdit').onclick=()=>{$('#panel').close();edit(i)}
 $('#downloadChart').onclick=()=>exportSong(i)
}
function panelUI(){
 const p=$('#panel'),tools=$('.tools'),sizes=$('.sizes')
 const more=document.createElement('section')
 more.id='extras'
 more.hidden=true
 more.innerHTML='<div class="row extrasRow"></div><div class="row fitOptions"><label class="check"><input type="checkbox" id="fit">'+tr('Fit rows to screen','התאמת שורות למסך')+'</label><label>'+tr('Min px','מינימום')+' <input type="number" min="12" max="32" id="floor"></label></div><nav><button id="sourceEdit">'+tr('Song details','פרטי שיר')+'</button><button id="downloadChart">ChordPro ↓</button></nav>'
 const old=$('#editSong').parentNode
 const meta=old.querySelector('small')
 const help=p.lastElementChild
 p.append(more)
 more.append(meta,$('#riffs'),help)
 more.prepend(device.chordPreference('onlyLyrics'))
 const restore=document.createElement('button')
 restore.id='showChords';restore.textContent=tr('Show chords','הצגת אקורדים')
 restore.onclick=()=>$('#onlyLyrics').click()
 $('#showShapes').after(restore)
 more.querySelector('.extrasRow').append($('#spell'),$('#capo'),tools.querySelector('[onclick="easy()"]'),$('#reset'))
 old.append($('#rewind'))
 const easyRow=document.createElement('div')
 easyRow.className='easyRow'
 easyRow.append(tools,sizes)
 p.insertBefore(easyRow,old)
 tools.setAttribute('aria-label',tr('Transpose','שינוי סולם'))
 $('#minus').title=tr('Transpose down','הנמכת סולם');$('#plus').title=tr('Transpose up','העלאת סולם')
 const shapes=$('#shapesList')
 const shapeList=document.createElement('details')
 shapeList.className='shapeList'
 shapeList.innerHTML='<summary>'+tr('All shapes','כל האצבועים')+'</summary>'
 shapeList.append(shapes)
 p.append(shapeList)
 p.insertBefore(p.querySelector('.media'),old)
}

