'use strict'
function fitRows(){
 if(!song||!$('#sheet'))return
 const rows=[...document.querySelectorAll('#sheet .vocal,#sheet .changes:not(.measures .changes)')]
 const size=song.size||20,min=Math.min(size,song.minSize||15)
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
  if(song.fit)song.size=Math.max(song.size||20,song.minSize)
  sizeAt(song.size||20,$('#sheet').clientHeight*.32,true)
 }
 fit.onchange=floor.onchange=adjust
 $('#ask').onclick=()=>insight(song)
 $('#editSong').hidden=!plans.can()
 $('#editSong').onclick=()=>{$('#panel').close();arrangeChart(i)}
 $('#sourceEdit').hidden=band.active()
 $('#sourceEdit').onclick=()=>{$('#panel').close();edit(i)}
 $('#downloadChart').onclick=()=>exportSong(i)
}
function insight(track){
 const capo=track.capo||0,shift=track.shift||0
 const sounds=new Set(),shapes=new Set()
 for(const [,r,q,b] of chartChords(track)){
  const show=(d)=>names[(pitch(r)+d+120)%12]+q+(b?'/'+names[(pitch(b)+d+120)%12]:'')
  const d=(track.sourceCapo||0)+shift
  sounds.add(show(d));shapes.add(show(d-capo))
 }
 const unordered=s=>[...s].sort().join(', ')
 const question='I’m playing guitar on “'+track.title+'” by '+track.artist+'. My chart is transposed '+shift+' semitones, capo '+capo+'. Guitar shapes (unordered): '+unordered(shapes)+'. Sounding chords (unordered): '+unordered(sounds)+'. What is the likely concert key? Explain any ambiguity. Give me one safe scale, a useful fretboard position relative to the capo, and two target notes for tricky chord changes. Keep it short for rehearsal. No lyrics, riffs or melody.'+(he?' Answer in Hebrew.':'')
 popup('<h2>'+tr('Ask about this song','שאלה על השיר')+'</h2><p>'+tr('Edit before sending. Only the question below goes to ChatGPT when you open it.','אפשר לערוך לפני השליחה. רק השאלה הבאה תועבר ל־ChatGPT בפתיחה.')+'</p><textarea dir="auto" id="question"></textarea><nav><button id="copyQ">'+tr('Copy','העתקה')+'</button><button class="primary" id="askNow">'+tr('Ask ChatGPT','שליחה ל־ChatGPT')+'</button></nav>')
 $('#question').value=question
 $('#copyQ').onclick=async()=>{try{await navigator.clipboard.writeText($('#question').value);$('#copyQ').textContent=tr('Copied','הועתק')}catch{$('#question').select()}}
 $('#askNow').onclick=()=>{if($('#question').value.trim())window.open('https://chatgpt.com/?q='+encodeURIComponent($('#question').value),'_blank','noopener,noreferrer')}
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
 const ask=document.createElement('button')
 ask.id='ask';ask.textContent=tr('Ask ChatGPT','שאלה ל־ChatGPT')
 old.append(ask)
 const shapes=$('#shapesList')
 const shapeList=document.createElement('details')
 shapeList.innerHTML='<summary>'+tr('All shapes','כל האצבועים')+'</summary>'
 shapeList.append(shapes)
 p.append(shapeList)
 p.insertBefore(p.querySelector('.media'),old)
}

