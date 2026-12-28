'use strict'
// Source chord names stay independent of each player's display capo and transposition.
function arrangeChart(i){
 stop()
 const track=list[i],initial=track.body||track.text
 let draft=initial,undo=[],redo=[],drag=null,view='chords'
 const d=document.createElement('dialog')
 d.className='studio';d.dir=document.documentElement.dir
 document.body.append(d)
 d.innerHTML='<div class="studioHead row"><button id="discard">✕</button><strong dir="auto">'+esc(track.title)+'</strong><button class="primary" id="commit">'+(band.active()?tr('Save to band','שמירה ללהקה'):tr('Save','שמירה'))+'</button></div><div class="row editorNav"><button id="switchText">'+tr('Edit text','עריכת טקסט')+'</button><button id="undo" aria-label="Undo">↶</button><button id="redo" aria-label="Redo">↷</button><small dir="ltr">'+tr('Chart capo ','קאפו מקור ')+(track.sourceCapo||0)+'</small></div><div id="paper" dir="ltr"></div><textarea id="rawEdit" aria-label="ChordPro" dir="ltr" spellcheck="false" hidden></textarea><div id="dock"></div>'
 const q=s=>d.querySelector(s),paper=q('#paper'),raw=q('#rawEdit'),dock=q('#dock')
 const marks=[]
 function paintEditor(){
  marks.length=0
  let base=0,tab=false
  paper.innerHTML=draft.split('\n').map(line=>{
   const start=base;base+=line.length+1
   if(line==='{start_of_tab}'){tab=true;return '<details class="edTab"><summary>'+tr('Tab · use Edit text to change','טאב · לשינויים בחרו עריכת טקסט')+'</summary><pre dir="ltr">'}
   if(tab&&line==='{end_of_tab}'){tab=false;return '</pre></details>'}
   if(tab)return esc(line)+'\n'
   if(/^\{.*\}$/.test(line)){
    return '<div class="edSection" dir="auto">'+esc(line.replace(/^\{comment: (.+)\}$/,'$1'))+'</div>'
   }
   let html=''
   const segment=(s,x)=>s?'<span class="edText" data-pos="'+x+'">'+esc(s)+'</span>':''
   for(const part of line.matchAll(/\s+|\S+/gu)){
    const word=part[0],at=start+part.index
    if(!word.trim()){html+=segment(word,at);continue}
    let pos=0,unit=''
    for(const m of word.matchAll(token)){
     if(!isChord(m[1]))continue
     unit+=segment(word.slice(pos,m.index),at+pos)
     const idx=marks.push({start:at+m.index,end:at+m.index+m[0].length,name:m[1]})-1
     unit+='<span class="edSlot"><button type="button" dir="ltr" class="edMark" data-idx="'+idx+'">'+esc(m[1])+'</button></span>'
     pos=m.index+m[0].length
    }
    html+='<span class="edWord">'+unit+segment(word.slice(pos),at+pos)+'</span>'
   }
   return '<div class="edLine" dir="'+(/[א-ת]/.test(line)?'rtl':'ltr')+'" data-start="'+start+'" data-end="'+(start+line.length)+'">'+html+'<span class="edEnd" data-pos="'+(start+line.length)+'">&#8203;</span></div>'
  }).join('')
  buttons()
  dock.innerHTML='<small>'+tr('Drag a chord to a letter. Tap a chord to change it or tap a lyric to add one. Edits use the original chart shapes.','גררו אקורד לאות. לחצו על אקורד לשינוי או על מילה להוספה. העריכה באקורדים המקוריים.')+'</small>'
 }
 function buttons(){q('#undo').disabled=!undo.length;q('#redo').disabled=!redo.length}
 function change(v){
  if(v===draft)return
  undo.push(draft);if(undo.length>70)undo.shift()
  redo=[];draft=v;paintEditor()
 }
 function transfer(from,to){
  if(!from.length)return
  to.push(draft);draft=from.pop();paintEditor()
 }
 function editingText(){
  const on=view==='text'
  if(on){change(raw.value.replace(/\r/g,''));view='chords';paintEditor()}
  else{raw.value=draft;view='text';dock.innerHTML='<small>'+tr('Keep chord names inside brackets. Each line is a chart row.','שמרו על אקורדים בסוגריים מרובעים. כל שורה מוצגת בנפרד.')+'</small>'}
  raw.hidden=on;paper.hidden=!on;q('#undo').hidden=q('#redo').hidden=!on
  q('#switchText').textContent=on?tr('Edit text','עריכת טקסט'):tr('Chords','אקורדים')
 }
 q('#switchText').onclick=editingText
 q('#undo').onclick=()=>transfer(undo,redo)
 q('#redo').onclick=()=>transfer(redo,undo)
 const caret=document.createElement('i'),ghost=document.createElement('span')
 caret.className='edCaret';ghost.className='edGhost';caret.hidden=ghost.hidden=true
 d.append(caret,ghost)
 // Measure real glyph boundaries, including wrapped lines and RTL runs.
 const segmenter=Intl.Segmenter?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null
 function locate(x,y){
  const lines=[...paper.querySelectorAll('.edLine')],range=document.createRange()
  const box=paper.getBoundingClientRect()
  if(y<box.top||y>box.bottom||!lines.length){caret.hidden=true;return null}
  let best=null,min=Infinity
  for(const line of lines){
   const r=line.getBoundingClientRect()
   if(y<r.top-5||y>r.bottom+5)continue
   for(const s of line.querySelectorAll('[data-pos]')){
    const text=s.firstChild
    const stops=s.classList.contains('edEnd')?[0]:segmenter?Array.from(segmenter.segment(text.data),v=>v.index).concat(text.length):Array.from({length:text.length+1},(_,i)=>i)
    for(const off of stops){
     range.setStart(text,off);range.collapse(true)
     const a=range.getBoundingClientRect()
     if(!a.height)continue
     const cost=Math.abs(a.left-x)+3*Math.abs(y-a.top-a.height/2)
     if(cost<min){min=cost;best={index:+s.dataset.pos+off,x:a.left,y:a.top,h:a.height}}
    }
   }
  }
  caret.hidden=!best
  if(best)Object.assign(caret.style,{left:best.x+'px',top:(best.y-5)+'px',height:(best.h+10)+'px'})
  return best
 }
 function select(mark,at){
  
  paper.querySelectorAll('.chosen').forEach(b=>b.classList.remove('chosen'))
  if(mark){caret.hidden=true;q('[data-idx="'+marks.indexOf(mark)+'"]').classList.add('chosen')}
  dock.innerHTML='<form id="edForm" class="row" dir="ltr"><input id="chName" aria-label="Chord" placeholder="F#m7" maxlength="24" autocomplete="off" autocapitalize="off" value="'+esc(mark?.name||'')+'"><button class="primary">'+(mark?tr('Change','שינוי'):tr('Add','הוספה'))+'</button>'+(mark?'<button type="button" id="del">'+tr('Remove','מחיקה')+'</button>':'')+'</form><div class="quickChords" dir="ltr">'+[...new Set(marks.map(m=>m.name))].map(n=>'<button data-name="'+esc(n)+'">'+esc(n)+'</button>').join('')+'</div>'
  const inp=q('#chName')
  q('#edForm').onsubmit=e=>{
   e.preventDefault()
   const n=inp.value.trim().replace(/^[a-g]/,c=>c.toUpperCase())
   if(!isChord(n)){inp.setCustomValidity(tr('Enter a chord such as F#m7 or D/F#','הקלידו אקורד למשל F#m7'));inp.reportValidity();return}
   change(draft.slice(0,mark?.start??at)+'['+n+']'+draft.slice(mark?.end??at))
  }
  inp.oninput=()=>inp.setCustomValidity('')
  q('.quickChords').onclick=e=>{if(e.target.dataset.name){inp.value=e.target.dataset.name;inp.setCustomValidity('');q('#edForm').requestSubmit()}}
  if(mark)q('#del').onclick=()=>change(draft.slice(0,mark.start)+draft.slice(mark.end))
  if(!mark)inp.focus({preventScroll:true})
 }
 paper.onpointerdown=e=>{suppress=0
  const b=e.target.closest('.edMark')
  if(!b||!e.isPrimary||e.button!==0)return
  drag={b,id:e.pointerId,x:e.clientX,y:e.clientY,m:marks[+b.dataset.idx],active:false}
  b.setPointerCapture(e.pointerId)
 }
 paper.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  if(!drag.active&&Math.hypot(drag.x-e.clientX,drag.y-e.clientY)<5)return
  drag.active=true;drag.b.classList.add('moving')
  ghost.textContent=drag.m.name;ghost.hidden=false
  Object.assign(ghost.style,{left:e.clientX+'px',top:e.clientY+'px'})
  const r=paper.getBoundingClientRect()
  if(e.clientY<r.top+27)paper.scrollTop-=9
  if(e.clientY>r.bottom-27)paper.scrollTop+=9
  drag.at=locate(e.clientX,e.clientY)
 }
 let suppress=0
 function end(e){
  if(!drag||drag.id!==e.pointerId)return
  const {b,m,active,at}=drag
  drag=null;ghost.hidden=caret.hidden=true;b.classList.remove('moving')
  if(!active)return
  suppress=performance.now()+300
  if(e.type==='pointercancel'||!at||at.index>=m.start&&at.index<=m.end)return
  const rest=draft.slice(0,m.start)+draft.slice(m.end),k=at.index>m.end?at.index-(m.end-m.start):at.index
  change(rest.slice(0,k)+draft.slice(m.start,m.end)+rest.slice(k))
 }
 paper.onpointerup=paper.onpointercancel=end
 paper.onclick=e=>{
  if(performance.now()<suppress)return
  const b=e.target.closest('.edMark')
  if(b)return select(marks[+b.dataset.idx])
  if(!e.target.closest('.edLine'))return
  const hit=locate(e.clientX,e.clientY)
  if(hit)select(null,hit.index)
 }
 paper.onscroll=()=>{if(!drag)caret.hidden=true}
 function discard(){if((view==='text'?raw.value:draft)===initial||confirm(tr('Discard your changes?','לוותר על השינויים?')))d.close()}
 d.oncancel=e=>{e.preventDefault();discard()}
 q('#discard').onclick=discard
 d.onclose=()=>d.remove()
 q('#commit').onclick=()=>{
  if(view==='text')editingText()
  if(!draft.trim()||draft.length>49000)return alert(tr('Enter a chart of 1–49,000 characters.','אורך הדף חייב להיות בין 1 ל־49,000 תווים.'))
  if(draft!==initial){
   if(band.active()){if(!band.revise(track,draft))return}
   else{
    if(!track.original)track.original=track.text
    track.body=track.text=draft;track.edited=true;save()
   }
  }
  d.close()
  if(song===track)render();else home()
 }
 paintEditor();d.showModal()
 if(song===track)paper.scrollTop=pos*(paper.scrollHeight-paper.clientHeight)
}
