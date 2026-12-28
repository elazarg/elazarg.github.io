'use strict'
const plans=(()=>{
 const trk=s=>band.active()?s.uid:Number.isInteger(s.id)?'track-'+s.id:s.uid||(s.uid=crypto.randomUUID())
 const storage=()=> 'setlist-now-'+(band.active()?band.id():'private')
 const all=()=>guest.active()?guest.plans():band.active()?band.plans():driveSync.plans()
 const items=()=>all().filter(x=>!x.deleted).sort((a,b)=>b.rev-a.rev)
 const active=()=>items().find(p=>p.id===localStorage.getItem(storage()))
 const playable=()=>{
  const p=active()
  return p?p.songs.map(id=>list.findIndex(s=>trk(s)===id)).filter(i=>i>=0):list.map((s,i)=>i)
 }
 const can=()=>!band.active()||band.canEdit()
 const library=()=>guest.active()?tr('Songs','שירים'):band.active()?tr('Band songs','שירי הלהקה'):tr('My library','הספרייה שלי')
 const total=seq=>{
  const known=seq.filter(i=>hasPage(list[i]))
  return known.length?fmt(known.reduce((s,i)=>s+list[i].seconds,0))+(known.length<seq.length?' + ?':''):'—'
 }
 function next(i,step){
  const seq=playable()
  if(!seq.length)return i
  const j=seq.indexOf(i)
  return seq[(j+step+seq.length)%seq.length]
 }
 function choose(id){
  if(id)localStorage.setItem(storage(),id);else localStorage.removeItem(storage())
  listTop=0;modal.close();home('songs')
 }
 function decorate(){
  const plan=active(),seq=playable(),h=$('h1')
  h.innerHTML='<button id="choosePlan" aria-label="'+esc(tr('Setlists','רשימות שירים'))+'"><span dir="auto">'+esc(plan?.name||library())+'</span><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="m5 8 5 5 5-5"/></svg></button>'
  $('#choosePlan').onclick=show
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
 const draftKey=()=>storage()+'-drafts-v1'
 function drafts(){return JSON.parse(localStorage.getItem(draftKey())||'[]')}
 function hasDraft(){return can()&&drafts().length>0}
 function writeDrafts(all){
  try{localStorage.setItem(draftKey(),JSON.stringify(all))}
  catch{alert(tr('Storage full. Could not keep this draft.','אין מקום לשמירת טיוטה.'));return}
  $('#choosePlan')?.classList.toggle('draftAvailable',!!all.length)
 }
 function dropDraft(id){writeDrafts(drafts().filter(d=>d.key!==id))}
 function show(){
  if(modal.open)modal.close()
  if(libraryView()==='sets')render()
  else showLibraryView('sets')
 }
 function render(){
  const choices=items(),view=$('#setsView')
  const y=view.scrollTop
  const libraryChoice=!guest.active()&&band.id()?'<label class="scopeChoice">'+tr('Library','ספרייה')+'<select id="collection" aria-label="'+tr('Song library','ספריית שירים')+'"><option value="band">'+tr('Band songs','שירי הלהקה')+'</option><option value="personal">'+tr('My library','הספרייה שלי')+'</option></select></label>':''
  view.innerHTML='<div class="tabHead"><h2>'+tr('Setlists','רשימות שירים')+'</h2>'+(can()?'<button class="primary" id="newPlan">'+icon('add')+tr('New setlist','רשימה חדשה')+'</button>':'')+'</div>'+libraryChoice+'<div class="planChoices"></div>'+
   (!band.active()?'<button id="lineups">'+icon('band')+tr('Personal lineup','הרכב אישי')+'</button>':'')
  if($('#collection')){
   $('#collection').value=band.active()?'band':'personal'
   $('#collection').onchange=e=>e.target.value==='band'?band.show('sets'):band.leave('sets')
  }
  const container=view.querySelector('.planChoices')
  if(active()&&can()){
   const add=document.createElement('button')
   add.textContent=tr('＋ Add song to library','＋ הוספת שיר לספרייה')
   add.onclick=()=>{showLibraryView('songs');edit(-1)}
   container.after(add)
  }
  if(hasDraft()){
   const local=document.createElement('div')
   local.className='drafts'
   local.innerHTML='<small>'+tr('Drafts on this device','טיוטות במכשיר הזה')+'</small>'
   for(const d of drafts()){
    const el=document.createElement('div');el.className='row'
    el.innerHTML='<button class="resumePlan">'+tr('Resume','המשך')+' · '+esc(d.name||tr('Untitled','ללא שם'))+' ('+d.songs.length+')</button><button class="discardPlan">'+tr('Discard','מחיקה')+'</button>'
    el.firstChild.onclick=()=>{
     let p=items().find(p=>p.id===d.id)
     if(d.id&&p?.rev!==d.rev){
      if(!confirm(tr('The original set changed. Resume as a separate copy?','הרשימה השתנתה. לפתוח עותק נפרד?')))return
      p=null
     }
     compose(p,null,d.songs,d)
    }
    el.lastChild.onclick=()=>{if(confirm(tr('Discard this local draft?','למחוק טיוטה מקומית?'))){dropDraft(d.key);show()}}
    local.append(el)
   }
   container.before(local)
  }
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
  if($('#lineups'))$('#lineups').onclick=roster
  view.scrollTop=y
 }
 const rosterKey=(shared=band.active())=>(shared?'setlist-now-'+band.id():storage())+'-players'
 function members(sharedBand=band.active()){
  const saved=JSON.parse(localStorage.getItem(rosterKey(sharedBand))||'{"names":[],"today":[]}')
  if(!sharedBand||!band.canEdit()&&saved.ids)return saved
  const profiles=band.rows('Members').filter(r=>r[0]&&r[1]&&r[5]!=='archived')
  const shared=profiles.some(r=>['playing','available'].includes(r[5]))
  const selected=profiles.filter(r=>shared?r[5]==='playing':saved.ids?.includes(r[0])||saved.today.includes(r[1]))
  return {names:profiles.map(r=>r[1]),today:selected.map(r=>r[1]),ids:selected.map(r=>r[0])}
 }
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
 function compose(p,first,initial,restored){
  const existing=!restored&&p&&drafts().find(d=>d.id===p.id)
  if(existing){
   const changed=p.rev!==existing.rev
   if(!confirm(changed?tr('The shared set changed. Open your draft as a separate copy?','הרשימה השתנתה. לפתוח עותק נפרד?'):tr('Resume your unsaved changes?','להמשיך את הטיוטה?')))return show()
   const added=(initial||[]).filter(id=>!p.songs.includes(id)&&!existing.songs.includes(id))
   return compose(changed?null:p,null,existing.songs.concat(added),existing)
  }
  const seq=initial?initial.slice():p?p.songs.slice():first?[trk(first)]:[]
  popup('<h2>'+tr('Arrange set','סידור סט')+'</h2><input id="planName" dir="auto" maxlength="80" placeholder="'+tr('Set name','שם הרשימה')+'" value="'+esc(p?.name||'')+'"><details id="team"><summary>'+tr('Lineup','הרכב')+'</summary><input id="planPeople" maxlength="350" dir="auto" value="'+esc((p?.lineup||members().today).join(', '))+'" placeholder="'+tr('Names separated by commas','שמות מופרדים בפסיקים')+'"></details><div class="planStats row"><small id="planTotal"></small><button id="allSongs">'+tr('Add all','הוספת הכל')+'</button></div><div id="order"></div><input type="search" id="findTrack" placeholder="'+tr('Find songs to add','חיפוש להוספה')+'"><div id="choices"></div><div class="row planFoot"><button id="plansBack">'+tr('Cancel','ביטול')+'</button>'+(p?'<button id="morePlan">•••</button>':'')+'<button id="savePlan" class="primary">'+(band.active()?tr('Save to band','שמירה ללהקה'):tr('Save set','שמירה'))+'</button></div><div id="extraPlan" hidden><nav><button id="duplicate">'+tr('Save as a copy','שמירת עותק')+'</button><button id="deletePlan">'+tr('Delete setlist','מחיקת רשימה')+'</button></nav></div>')
  modal.scrollTop=0
  const ids=list.map(trk),order=$('#order'),draftId=restored?.key||p?.id||crypto.randomUUID()
  if(restored){$('#planName').value=restored.name;$('#planPeople').value=restored.people}
  const undo=document.createElement('button')
  undo.textContent=tr('Undo','ביטול שינוי');undo.id='undoPlan';undo.hidden=true
  $('#allSongs').before(undo)
  const historic=[]
  function snapshot(){historic.push(seq.slice());undo.hidden=false}
  undo.onclick=()=>{if(!historic.length)return;seq.splice(0,seq.length,...historic.pop());undo.hidden=!historic.length;draw()}
  let dirty=!!(restored||initial||first)
  function keep(){
   if(!dirty||!$('#planName')||!order.isConnected)return
   const entry={key:draftId,id:p?.id,rev:p?.rev,name:$('#planName').value,people:$('#planPeople').value,songs:seq}
   writeDrafts([entry,...drafts().filter(x=>x.key!==draftId)])
  }
  $('#planName').oninput=$('#planPeople').oninput=()=>{dirty=true;keep()}
  $('#plansBack').textContent=tr('Close','סגירה')
  const hint=document.createElement('small')
  hint.className='draftCaption';hint.textContent=tr('Drafts stay here until you save.','הטיוטות נשארות כאן עד השמירה.')
  $('#planName').after(hint)
  const picks=document.createElement('section')
  picks.id='pickSongs';picks.append($('#findTrack'),$('#choices'));order.after(picks)
  const parts=document.createElement('div')
  parts.className='planTabs row'
  parts.innerHTML='<button id="pickTab">'+tr('Pick songs','בחירת שירים')+'</button><button id="orderTab">'+tr('Order','סידור')+'</button>'
  order.before(parts)
  function view(ordering){
   picks.hidden=ordering;order.hidden=!ordering
   $('#pickTab').setAttribute('aria-pressed',!ordering);$('#orderTab').setAttribute('aria-pressed',ordering)
   $('#allSongs').hidden=ordering||seq.length===ids.length
  }
  $('#pickTab').onclick=()=>view(false);$('#orderTab').onclick=()=>view(true)
  view(!!seq.length)
  function choices(){
   const term=$('#findTrack').value.trim().toLowerCase()
   $('#choices').innerHTML=list.map((s,i)=>seq.includes(ids[i])||!(s.title+' '+s.artist).toLowerCase().includes(term)?'':'<button data-i="'+i+'"><span>＋</span> '+esc(s.title)+' <small>'+esc(s.artist)+'</small></button>').join('')
  }
  function draw(){
   order.innerHTML=seq.map((id,i)=>'<div class="row pickRow" data-i="'+i+'"><button class="handle" aria-label="Drag to reorder">⠿</button><span dir="auto">'+esc(list[ids.indexOf(id)]?.title||tr('Unavailable song','שיר לא זמין'))+'</span><button data-m="-1" aria-label="Move up" '+(!i?'disabled':'')+'>↑</button><button data-m="1" aria-label="Move down" '+(i===seq.length-1?'disabled':'')+'>↓</button><button data-m="0" aria-label="Remove">×</button></div>').join('')
   $('#planTotal').textContent=seq.length+(seq.length===1?tr(' song · ',' שיר · '):tr(' songs · ',' שירים · '))+total(seq.map(id=>ids.indexOf(id)))
   $('#orderTab').textContent=tr('Order','סידור')+' · '+seq.length
   $('#allSongs').hidden=!order.hidden||seq.length===ids.length
   choices();keep()
  }
  function move(i,to){if(i===to){draw();return}snapshot();dirty=true;const [id]=seq.splice(i,1);if(to>=0)seq.splice(to,0,id);draw()}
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
  $('#choices').onclick=e=>{const b=e.target.closest('button');if(b){snapshot();dirty=true;seq.push(ids[+b.dataset.i]);draw();if(seq.length===ids.length)view(true)}}
  $('#allSongs').onclick=()=>{snapshot();dirty=true;seq.push(...ids.filter(id=>!seq.includes(id)));draw();view(true)}
  $('#findTrack').oninput=choices
  $('#plansBack').onclick=()=>modal.close()
  modal.addEventListener('close',()=>{
   if(libraryView()==='sets'&&!modal.open)render()
  },{once:true})
  function commit(copy=false,deleted=false){
   const name=$('#planName').value.trim()+(copy?tr(' copy',' עותק'):'')
   if(!name){$('#planName').focus();return}
   const lineup=$('#planPeople').value.split(',').map(s=>s.trim()).filter(Boolean)
   const plan={id:copy||!p?crypto.randomUUID():p.id,name,songs:seq,lineup,rev:Math.max(Date.now(),(p?.rev||0)+1),change:crypto.randomUUID(),deleted}
   if(JSON.stringify(plan).length>48000)return alert('This setlist is too long.')
   if(band.active()){
    if(!band.plan(plan,p&&!copy?p.change:null))return
   }else driveSync.plan(plan)
   dropDraft(draftId);choose(deleted?null:plan.id)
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
  for(const b of modal.querySelectorAll('[data-add]'))b.onclick=()=>{const p=options[+b.dataset.add];compose(p,null,p.songs.concat(trk(s)))}
 }
 return {hasDraft,trk,members,rosterKey,show,render,compose,include,decorate,playable,active,next,can,library,choose}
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

// The sheet is an append-only log. Replay concurrent edits in sheet order,
// independent of phone clocks. Append-only changes combine without reordering.
function replayPlans(log){
 const heads=new Map(),versions=new Map()
 for(const entry of log){
  const p=mergePlans(entry)[0]
  if(!p||versions.has(p.change))continue
  const current=heads.get(p.id),base=versions.get(p.parent)
  let next=p
  if(current&&p.parent!==undefined&&p.parent!==current.change){
   const appended=x=>base&&base.id===x.id&&!base.deleted&&!x.deleted&&x.name===base.name&&
    JSON.stringify(x.lineup)===JSON.stringify(base.lineup)&&base.songs.every((id,i)=>x.songs[i]===id)
   if(appended(p)&&appended(current)){
    next={...p,songs:[...new Set([...current.songs,...p.songs])]}
   }else{
    // Keep both alternatives selectable, including stale delete requests.
    next={...p,id:p.id+'-'+p.change,deleted:false,name:p.name+(p.deleted?' (before deletion)':' (conflict copy)')}
   }
  }else if(current&&p.parent===undefined&&mergePlans(current,p)[0]===current){
   versions.set(p.change,p);continue
  }
  heads.set(next.id,next);versions.set(p.change,next)
 }
 return [...heads.values()]
}
