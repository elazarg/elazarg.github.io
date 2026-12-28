'use strict'
function fitRows(){
 if(!song||!$('#sheet'))return
 const rows=[...document.querySelectorAll('#sheet .vocal,#sheet .changes:not(.measures .changes)')]
 const size=device.size(song),min=Math.min(size,song.minSize||15)
 for(const row of rows){row.style.fontSize='';row.classList.toggle('measuring',!!song.fit)}
 alignCues()
 if(!song.fit)return
 const limits=rows.map(row=>[min,size])
 // Measure the actual font and inline chord positions rather than estimating by character count.
 for(let n=0;n<6;n++){
  const widths=rows.map(r=>r.scrollWidth<=r.clientWidth)
  const next=rows.map((row,i)=>{
   const x=limits[i],current=parseFloat(row.style.fontSize)||size
   if(widths[i])x[0]=current
   else x[1]=Math.max(min,current-1)
   return Math.ceil((x[0]+x[1])/2)
  })
  for(const [i,r] of rows.entries())r.style.fontSize=next[i]+'px'
 }
 for(const row of rows)row.classList.remove('measuring')
}
function performanceOptions(i){
 const fit=$('#fit'),floor=$('#floor')
 fit.checked=!!song.fit;floor.value=song.minSize||15
 function adjust(){
  floor.value=Math.max(12,Math.min(32,Math.round(+floor.value||15)))
  song.minSize=+floor.value;song.fit=fit.checked
  sizeAt(device.size(song),$('#sheet').clientHeight*.32,true)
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
 const p=$('#panel'),nav=p.querySelector('nav'),tools=$('.tools'),sizes=$('.sizes')
 const more=document.createElement('details')
 more.id='extras'
 more.innerHTML='<summary>'+tr('Capo, layout & chart','קאפו, תצוגה ודף')+'</summary><div class="row extrasRow"></div><div class="row fitOptions"><label class="check"><input type="checkbox" id="fit">'+tr('Fit rows to screen','התאמת שורות למסך')+'</label><label>'+tr('Min px','מינימום')+' <input type="number" min="12" max="32" id="floor"></label></div><nav><button id="sourceEdit">'+tr('Song details','פרטי שיר')+'</button><button id="downloadChart">ChordPro ↓</button></nav>'
 const old=$('#editSong').parentNode
 const meta=old.querySelector('small')
 const help=p.lastElementChild
 p.append(more)
 more.append(meta,$('#riffs'),help)
 more.querySelector('.extrasRow').append($('#spell'),$('#capo'),tools.querySelector('[onclick="easy()"]'),$('#reset'))
 nav.append($('#rewind'))
 const easyRow=document.createElement('div')
 easyRow.className='easyRow'
 easyRow.append(tools,sizes)
 p.insertBefore(easyRow,nav)
 tools.setAttribute('aria-label',tr('Transpose','שינוי סולם'))
 $('#minus').title=tr('Transpose down','הנמכת סולם');$('#plus').title=tr('Transpose up','העלאת סולם')
 const shapes=$('#shapesList')
 const shapeList=document.createElement('details')
 shapeList.innerHTML='<summary>'+tr('All shapes','כל האצבועים')+'</summary>'
 shapeList.append(shapes)
 p.append(shapeList)
 p.insertBefore(p.querySelector('.media'),old)
}

