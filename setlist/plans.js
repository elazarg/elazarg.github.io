'use strict'
const plans=(()=>{
 const trk=s=>band.active()?s.uid:Number.isInteger(s.id)?'track-'+s.id:s.uid||(s.uid=crypto.randomUUID())
 const storage=()=> 'setlist-now-'+(band.active()?band.id():'private')
 const all=()=>band.active()?band.plans():driveSync.plans()
 const items=()=>all().filter(x=>!x.deleted).sort((a,b)=>b.rev-a.rev)
 const active=()=>items().find(p=>p.id===localStorage.getItem(storage()))
 const playable=()=>{
  const p=active()
  return p?p.songs.map(id=>list.findIndex(s=>trk(s)===id)).filter(i=>i>=0):list.map((s,i)=>i)
 }
 const can=()=>!band.active()||band.canEdit()
 const library=()=>band.active()?tr('Band songs','שירי הלהקה'):tr('My library','הספרייה שלי')
 const total=seq=>fmt(seq.reduce((s,i)=>s+(list[i]?.seconds||0),0))
 function next(i,step){
  const seq=playable().filter(k=>list[k].text)
  if(!seq.length)return i
  const j=seq.indexOf(i)
  return seq[(j+step+seq.length)%seq.length]
 }
 function choose(id){
  if(id)localStorage.setItem(storage(),id);else localStorage.removeItem(storage())
  listTop=0;modal.close();home()
 }
 function decorate(){
  const plan=active(),seq=playable(),h=$('h1')
  h.innerHTML='<button id="choosePlan" aria-label="'+esc(tr('Setlists','רשימות שירים'))+'"><span dir="auto">'+esc(plan?.name||library())+'</span><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="m5 8 5 5 5-5"/></svg></button>'
  $('#choosePlan').onclick=show
  $('#plans').onclick=show
  if(!plan)return
  const origin=document.createElement('small')
  origin.className='collectionName';origin.textContent=library()
  h.before(origin)
  $('#tracks').replaceChildren(...seq.map((i,j)=>{
   const b=$('.song[data-track="'+i+'"]').parentElement
   b.querySelector('.num').textContent=String(j+1).padStart(2,'0')
   return b
  }))
  $('#tracks').scrollTop=listTop
  if(!seq.length)$('#tracks').textContent=tr('No songs in this set yet.','הרשימה ריקה.')
  const small=$('.hero small:not(.collectionName)')
  if(small)small.textContent=seq.length+(seq.length===1?tr(' song · ',' שיר · '):tr(' songs · ',' שירים · '))+total(seq)
  const b=$('.hero > button')
  b.hidden=!can();b.textContent=tr('Arrange','סידור');b.onclick=()=>compose(plan)
  if(plan.lineup?.length){
   const names=document.createElement('div')
   names.className='lineup';names.textContent=plan.lineup.join(' · ');names.dir='auto'
   $('.hero').after(names)
  }
 }
 function show(){
  const choices=items()
  popup('<h2>'+tr('Setlists','רשימות שירים')+'</h2><div class="planChoices"></div><nav>'+(can()?'<button class="primary" id="newPlan">'+tr('New setlist','רשימה חדשה')+'</button>':'')+'<button id="lineups">'+tr('Who’s playing?','מי מנגן?')+'</button></nav>')
  const container=$('.planChoices')
  for(const p of [null,...choices]){
   const row=document.createElement('div')
   row.className='row'
   const seq=p?p.songs.map(id=>list.findIndex(s=>trk(s)===id)).filter(i=>i>=0):list.map((s,i)=>i)
   row.innerHTML='<button class="pickPlan" aria-pressed="'+(active()?.id===p?.id)+'"><strong dir="auto">'+esc(p?.name||tr('All songs','כל השירים'))+'</strong><small>'+seq.length+(seq.length===1?tr(' song · ',' שיר · '):tr(' songs · ',' שירים · '))+total(seq)+(p?.lineup?.length?' · '+esc(p.lineup.join(', ')):'')+'</small></button>'
   row.firstChild.onclick=()=>choose(p?.id)
   if(p&&can()){
    const b=document.createElement('button');b.textContent=tr('Edit','עריכה');b.onclick=()=>compose(p);row.append(b)
   }
   container.append(row)
  }
  if($('#newPlan'))$('#newPlan').onclick=()=>compose()
  $('#lineups').onclick=band.active()?groupPage:roster
 }
 const rosterKey=()=>storage()+'-players'
 function members(){return JSON.parse(localStorage.getItem(rosterKey())||'{"names":[],"today":[]}')}
 function roster(){
  const saved=members()
  const names=[...new Set([...saved.names,...items().flatMap(p=>p.lineup||[])])]
  popup('<h2>'+tr('Who’s playing?','מי מנגן?')+'</h2><p>'+tr('Choose a lineup for new setlists on this device. No invitations are sent.','בחרו הרכב לרשימות חדשות במכשיר. לא נשלחות הזמנות.')+'</p><div id="players"></div><form id="playerForm" class="row"><input id="playerName" maxlength="50" placeholder="'+tr('Name','שם')+'"><button>'+tr('Add','הוספה')+'</button></form><nav><button id="savePlayers" class="primary">'+tr('Done','סיום')+'</button></nav>')
  const add=n=>{const l=document.createElement('label');l.className='check';l.innerHTML='<input type="checkbox" '+(saved.today.includes(n)?'checked':'')+'>'+esc(n);$('#players').append(l)}
  names.forEach(add)
  $('#playerForm').onsubmit=e=>{e.preventDefault();const v=$('#playerName').value.trim();if(v&&!names.includes(v)){names.push(v);saved.today.push(v);add(v)}$('#playerName').value=''}
  $('#savePlayers').onclick=()=>{
   const today=names.filter((v,i)=>$('#players').children[i].firstChild.checked)
   localStorage.setItem(rosterKey(),JSON.stringify({names,today}));show()
  }
 }
 function compose(p,first,initial){
  const seq=initial?initial.slice():p?p.songs.slice():first?[trk(first)]:[]
  popup('<h2>'+tr('Arrange set','סידור סט')+'</h2><input id="planName" dir="auto" maxlength="80" placeholder="'+tr('Set name','שם הרשימה')+'" value="'+esc(p?.name||'')+'"><details id="team"><summary>'+tr('Lineup','הרכב')+'</summary><input id="planPeople" maxlength="350" dir="auto" value="'+esc((p?.lineup||members().today).join(', '))+'" placeholder="'+tr('Names separated by commas','שמות מופרדים בפסיקים')+'"></details><div class="planStats row"><small id="planTotal"></small><button id="allSongs">'+tr('Add all','הוספת הכל')+'</button></div><div id="order"></div><input type="search" id="findTrack" placeholder="'+tr('Find songs to add','חיפוש להוספה')+'"><div id="choices"></div><div class="row planFoot"><button id="plansBack">'+tr('Cancel','ביטול')+'</button>'+(p?'<button id="morePlan">•••</button>':'')+'<button id="savePlan" class="primary">'+(band.active()?tr('Save to band','שמירה ללהקה'):tr('Save set','שמירה'))+'</button></div><div id="extraPlan" hidden><nav><button id="duplicate">'+tr('Save as a copy','שמירת עותק')+'</button><button id="deletePlan">'+tr('Delete setlist','מחיקת רשימה')+'</button></nav></div>')
  modal.scrollTop=0
  const ids=list.map(trk),order=$('#order')
  function choices(){
   const term=$('#findTrack').value.trim().toLowerCase()
   $('#choices').innerHTML=list.map((s,i)=>seq.includes(ids[i])||!(s.title+' '+s.artist).toLowerCase().includes(term)?'':'<button data-i="'+i+'"><span>＋</span> '+esc(s.title)+' <small>'+esc(s.artist)+'</small></button>').join('')
  }
  function draw(){
   order.innerHTML=seq.map((id,i)=>'<div class="row pickRow" data-i="'+i+'"><button class="handle" aria-label="Drag to reorder">⠿</button><span dir="auto">'+esc(list[ids.indexOf(id)]?.title||tr('Unavailable song','שיר לא זמין'))+'</span><button data-m="-1" aria-label="Move up" '+(!i?'disabled':'')+'>↑</button><button data-m="1" aria-label="Move down" '+(i===seq.length-1?'disabled':'')+'>↓</button><button data-m="0" aria-label="Remove">×</button></div>').join('')
   $('#planTotal').textContent=seq.length+(seq.length===1?tr(' song · ',' שיר · '):tr(' songs · ',' שירים · '))+total(seq.map(id=>ids.indexOf(id)))
   choices()
  }
  function move(i,to){const [id]=seq.splice(i,1);if(to>=0)seq.splice(to,0,id);draw()}
  order.onclick=e=>{if(e.target.dataset.m!==undefined){const i=+e.target.parentNode.dataset.i,m=+e.target.dataset.m;move(i,m?i+m:-1)}}
  let drag
  order.onpointerdown=e=>{
   if(!e.target.closest('.handle'))return
   const row=e.target.parentNode
   drag={row,i:+row.dataset.i,to:+row.dataset.i};row.classList.add('moving');order.setPointerCapture(e.pointerId)
  }
  order.onpointermove=e=>{
   if(!drag)return
   const rect=modal.getBoundingClientRect()
   if(e.clientY<rect.top+55)modal.scrollTop-=12
   if(e.clientY>rect.bottom-80)modal.scrollTop+=12
   const r=document.elementFromPoint(e.clientX,e.clientY)?.closest('.pickRow')
   if(r){order.querySelector('.target')?.classList.remove('target');r.classList.add('target');drag.to=+r.dataset.i}
  }
  order.onpointerup=()=>{if(drag){move(drag.i,drag.to);drag=null}}
  order.onpointercancel=()=>{drag=null;draw()}
  $('#choices').onclick=e=>{const b=e.target.closest('button');if(b){seq.push(ids[+b.dataset.i]);draw()}}
  $('#allSongs').onclick=()=>{seq.push(...ids.filter(id=>!seq.includes(id)));draw()}
  $('#findTrack').oninput=choices
  $('#plansBack').onclick=show
  function commit(copy=false,deleted=false){
   const name=$('#planName').value.trim()+(copy?tr(' copy',' עותק'):'')
   if(!name){$('#planName').focus();return}
   const lineup=$('#planPeople').value.split(',').map(s=>s.trim()).filter(Boolean)
   const plan={id:copy||!p?crypto.randomUUID():p.id,name,songs:seq,lineup,rev:Math.max(Date.now(),(p?.rev||0)+1),change:crypto.randomUUID(),deleted}
   if(JSON.stringify(plan).length>48000)return alert('This setlist is too long.')
   if(band.active())band.plan(plan);else driveSync.plan(plan)
   choose(deleted?null:plan.id)
  }
  $('#savePlan').onclick=()=>commit()
  if(p){
   $('#morePlan').onclick=()=>{$('#extraPlan').hidden=!$('#extraPlan').hidden;$('#extraPlan').scrollIntoView()}
   $('#duplicate').onclick=()=>commit(true)
   $('#deletePlan').onclick=()=>{if(confirm(tr('Delete this setlist? Songs stay in the library.','למחוק את הרשימה? השירים יישארו בספרייה.')))commit(false,true)}
  }
  draw()
 }
 function include(s){
  const options=items().filter(p=>!p.songs.includes(trk(s)))
  popup('<h2>'+tr('Add to setlist','הוספה לרשימה')+'</h2><p>'+esc(s.title)+'</p><div class="planChoices">'+options.map((p,i)=>'<button class="pickPlan" data-add="'+i+'">'+esc(p.name)+'</button>').join('')+'</div><nav><button id="newPlan" class="primary">'+tr('New setlist','רשימה חדשה')+'</button></nav>')
  $('#newPlan').onclick=()=>compose(null,s)
  for(const b of modal.querySelectorAll('[data-add]'))b.onclick=()=>{const p=options[+b.dataset.add];compose({...p,songs:p.songs.concat(trk(s))})}
 }
 return {trk,members,rosterKey,show,compose,include,decorate,playable,active,next,can,library}
})()
function mergePlans(...sources){
 const map=new Map()
 for(const p of sources.flat()){
  if(!p||typeof p.name!=='string'||typeof p.id!=='string'||!Number.isSafeInteger(p.rev)||typeof p.change!=='string'||!Array.isArray(p.songs)||!p.songs.every(s=>typeof s==='string')||!Array.isArray(p.lineup)||!p.lineup.every(n=>typeof n==='string'))continue
  const old=map.get(p.id)
  if(!old||p.rev>old.rev||p.rev===old.rev&&p.change>old.change)map.set(p.id,p)
 }
 return Array.from(map.values())
}
