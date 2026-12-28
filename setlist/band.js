'use strict'
// The shared document is separate from the appDataFolder used by personal sync.
// Only rows explicitly added to this set are sent. Personal performance settings stay local.
const band=(()=>{
 const pickerKey='AIzaSyAP1pGk3LgjgFEi5e8oEmd8M5Oss-aA7Ww'
 const api='https://sheets.googleapis.com/v4/spreadsheets'
 const drive='https://www.googleapis.com/drive/v3/files/'
 const scope='https://www.googleapis.com/auth/drive.file'
 const headers=['Title','Artist','BPM','Capo','Duration (s)','Beats','Chart · ChordPro','ID','Mode']
 const journal=bandJournal()
 const pace=syncPace()
 let checkedVersion,fullRead=0
 const storage='band-set-v1',validId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{15,150}$/.test(id)
 let snapshot=localStorage.getItem(storage)
 let data=JSON.parse(snapshot||'null')
 const fresh=()=>snapshot===localStorage.getItem(storage)
 function persist(value){
  if(!fresh())throw Error(tr('Another tab changed this band. Reopen the library before saving.','הלהקה השתנתה בחלון אחר. פתחו מחדש לפני השמירה.'))
  const raw=JSON.stringify(value)
  if(raw===snapshot)return
  localStorage.setItem(storage,raw);snapshot=raw
  journal.record(value)
 }
 function reloadTab(){
  if(fresh()||busy||song||modal.open||$('dialog[open]:not(#libraryPanel)'))return
  const raw=localStorage.getItem(storage),latest=JSON.parse(raw||'null')
  if(latest?.id!==data?.id)return location.reload()
  data=latest;snapshot=raw
  if(inBand){list=data.songs;home()}else if(libraryView()==='band')home()
 }
 window.addEventListener('storage',e=>{if(e.key===storage)reloadTab()})
 document.addEventListener('close',reloadTab,true)
 let inBand=false,personal,pickerPromise,access='',until=0,busy=false,notice='',timer,invited=''
 const last='setlist-library', invitation='setlist-invitation'
 const active=()=>inBand||guest.active()
 const pendingCount=()=>data?data.queue.length+(data.changes||[]).length+(data.outbox||[]).length+(data.pendingMeta||[]).length:0
 function updateRow(tab,row){
  if(!data?.canEdit||(!inBand&&tab!=='Members'))return false
  const next={extra:structuredClone(data.extra||{}),pendingMeta:[...data.pendingMeta||[]]}
  try{
   metadata.stage(next,tab,row)
   persist({...data,...next})
   Object.assign(data,next)
  }catch(e){alert(e.message);return false}
  update();if(online())later(0)
  return true
 }
 const conflicts=()=>data?.changes?.some(e=>e.conflict)||data?.pendingMeta?.some(e=>e.conflict)
 function plan(p,parent){
  if(!inBand||!data.canEdit)return
  const pending=data.outbox?.find(x=>x.id===p.id)
  p.parent=pending?pending.parent:parent
  const next={...data,plans:mergePlans(data.plans||[],p),outbox:mergePlans(data.outbox||[],p)}
  try{persist(next)}catch(e){alert(e.message);return false}
  Object.assign(data,next);if(online())later(0)
  return true
 }
 function revise(track,body,details){
  if(!inBand||!data.canEdit)return false
  const old=data.changes||[]
  const prior=old.find(x=>x.id===track.uid)
  // Keep the same song ID when a player supplies a first chart, including while offline.
  const setup=details?{bpm:details.bpm,seconds:details.seconds,meter:details.meter,sourceCapo:details.sourceCapo||0,mode:details.mode}:prior?.setup
  const original=prior?.setup&&prior.original||Object.fromEntries(Object.keys(setup||{}).map(k=>[k,track[k]]))
  const item={id:track.uid,from:prior?.from??track.body,to:body,setup,original}
  const patch={...setup,body,text:body}
  if(details)Object.assign(patch,{baseCapo:String(setup.sourceCapo),capo:setup.sourceCapo})
  const copy={...data,songs:list.map(s=>s===track?{...track,...patch}:s),changes:old.filter(x=>x.id!==track.uid)}
  if(item.from!==body||Object.keys(setup||{}).some(k=>setup[k]!==original[k]))copy.changes.push(item)
  try{persist(copy)}catch(e){alert(e.message);return false}
  data.changes=copy.changes;Object.assign(track,patch)
  if(online())later(0)
  else alert(tr('Saved on this device. Connect to sync with the band.','נשמר במכשיר. התחברו לסנכרון.'))
  return true
 }
 const online=()=>access&&Date.now()<until&&navigator.onLine
 function saveBand(){persist(data)}
 function status(){
  if(conflicts())return tr('Edit conflict · Review','התנגשות · תפריט להקה')
  if(pendingCount()){
   const n=pendingCount()
   if(busy)return tr('Uploading…','מעלה…')
   if(!navigator.onLine)return n+tr(' unsent · Offline',' לא נשלחו · אופליין')
   if(!data.canEdit)return tr('Unsent · Editor access needed','לא נשלח · נדרשת הרשאת עריכה')
   return n+tr(' unsent · ',' לא נשלחו · ')+(online()?tr('Retry upload','נסו שוב'):tr('Connect & sync','חיבור וסנכרון'))
  }
  if(!navigator.onLine)return tr('Offline copy','עותק אופליין')
  if(busy)return tr('Syncing…','מסנכרן…')
  if(notice)return notice
  if(!data&&invited)return ''
  if(!online())return tr('Connect to refresh','התחברו לעדכון')

  return tr('Synced','מסונכרן')
 }
 function update(){
  if(guest.active()&&$('#share')){
   $('#share').disabled=busy
   $('#share').textContent=busy?'…':tr('Sign in','כניסה')
  }
  if($('#memberSync')){
   const button=$('#memberSync'),pending=pendingCount()
   const label=conflicts()?tr('Review','בדיקה'):busy?tr('Syncing…','מסנכרן…'):
    !navigator.onLine?tr('Offline','אופליין'):!online()?tr('Connect','חיבור'):
    pending||notice?tr('Retry sync','נסו שוב'):tr('Synced','מסונכרן')
   button.querySelector('span').textContent=label
   button.classList.toggle('unsent',!!pending&&!busy)
   button.title=status()+' · '+(online()?tr('Refresh','רענון'):tr('Connect','חיבור'))
   button.setAttribute('aria-label',button.title)
   button.disabled=busy
  }
  if($('#bandState'))$('#bandState').textContent=status()+(pendingCount()&&notice?' · '+notice:'')
  const refresh=$('#refreshSet')
  if(refresh){refresh.disabled=busy;refresh.textContent=online()?tr('Sync now','סנכרון כעת'):tr('Connect & sync','חיבור וסנכרון')}
  if(inBand&&$('#bandSub')){
   $('#bandSub').disabled=busy
   $('#bandSub').classList.toggle('unsent',!!pendingCount())
   for(const el of document.querySelectorAll('#tracks .pending')){const id=list[+el.closest('.row').querySelector('.song').dataset.track]?.uid;el.hidden=!data.queue.includes(id)&&!data.changes?.some(e=>e.id===id)}
  }
  if(inBand&&$('#bandSub')){
   const count=plans.playable().length
   $('#bandSub').textContent=(plans.active()?tr('Band · ','להקה · '):'')+count+(count===1?tr(' song · ',' שיר · '):tr(' songs · ',' שירים · '))+status()
  }
 }
 function show(tab='songs'){
  if(!inBand){personal=list;inBand=true}
  localStorage.setItem(last,'band');localStorage.removeItem(invitation);invited=''
  list=data.songs;listTop=0;modal.close();home(tab,true)
  if(online()&&pendingCount())later(0)
  else if(online()&&pace.ready(true))setTimeout(()=>{if(pace.ready(true))poll()},300)
 }
 function leave(tab='songs'){
  if(!inBand)return
  localStorage.setItem(last,'personal');inBand=false;list=personal;personal=null;listTop=0;modal.close();home(tab,true)
 }
 function pack(s,id){
  const body=!hasPage(s)?'{comment: Chart pending '+id+'}':s.body||normalize(s.text).body
  if(!body||body.length>49000)throw Error(tr('Chart is empty or exceeds 49,000 characters.','הדף ריק או ארוך מדי.'))
  return [s.title,s.artist,s.bpm,s.sourceCapo||0,s.seconds,s.meter,body,id,s.mode==='bars'?'bars':'page']
 }
 const waiting=text=>text===pendingChart||/^\{comment: Chart pending [a-zA-Z0-9_-]{15,150}\}$/.test(text)
 function unpack(row){
  const [title,artist,bpm,capo,seconds,meter,text,uid,mode]=row
  if(!validId(uid)||typeof title!=='string'||typeof text!=='string'||text.length>49000||title.length>400||
   ![bpm,capo,seconds,meter].every(v=>Number.isFinite(+v))||+bpm<20||+bpm>400||+capo<0||+capo>11||+seconds<1||+meter<1||+meter>16)return null
  const s={uid,title,artist:String(artist||'').slice(0,400),bpm:+bpm,baseCapo:String(+capo),sourceCapo:+capo,capo:+capo,seconds:+seconds,meter:+meter,text,body:text,format:'ChordPro/3',meta:{},mode:mode==='bars'?'bars':'page'}
  if(waiting(text)||!text.trim()){s.text='';s.body=text;s.baseCapo='';delete s.capo}
  return s
 }
 async function req(url,method='GET',body,optional=false){
  if(!online())throw Error(tr('Connect to Google Drive first.','יש להתחבר ל־Drive.'))
  const r=await fetch(url,{method,cache:'no-store',headers:{Authorization:'Bearer '+access,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(25000)})
  if(r.status===401){sessions.expire('band');access=''}else if(!optional&&data&&(r.status===403||r.status===404)){sessions.forget('band');access=''}
  if(!r.ok)throw Object.assign(Error(r.status===401?tr('Reconnect Drive','התחברו מחדש'):r.status===403||r.status===404?tr('Check sharing access or choose the shared sheet.','בדקו את ההרשאות או בחרו את הקובץ.'):tr('Google Drive error ','שגיאת Google Drive ')+r.status),{status:r.status})
  return r.json()
 }
 function connect(action){
  if(online())return action()
  if(!window.google?.accounts?.oauth2)return alert(tr('Google sign-in is loading. Check your connection and retry.','החיבור לגוגל בטעינה. בדקו את הרשת ונסו שוב.'))
  const receive=res=>{
   if(!res.access_token||!res.scope?.split(' ').includes(scope)){notice=tr('Access was not granted','לא ניתנה הרשאה');update();return}
   access=res.access_token;until=Date.now()+Number(res.expires_in)*1000-30000;notice='';action()
  }
  const fail=()=>{notice=tr('Sign-in cancelled','החיבור בוטל');update()}
  sessions.choose('band',receive,()=>google.accounts.oauth2.initTokenClient({client_id:driveClientId,scope,include_granted_scopes:false,callback:receive,error_callback:fail}).requestAccessToken({prompt:data?'':'select_account'}),fail)
 }
 function operate(fn,quiet=false){
  if(busy)return
  busy=true;notice='';if(!quiet)update()
  return Promise.resolve().then(fn).catch(e=>{if(data)pace.finish(false,true);notice=e.message;update();if(!modal.open&&!inBand&&!data)alert(notice)}).finally(()=>{busy=false;reloadTab();update()})
 }
 async function create(initial){
  const rows=[headers,...initial.map(s=>pack(s,crypto.randomUUID()))]
  if(rows.slice(1).some(r=>!unpack(r)))throw Error('Check missing chart details before sharing.')
  const grid=rows.map((r,j)=>({values:r.map(v=>({userEnteredValue:typeof v==='number'?{numberValue:v}:{stringValue:v},userEnteredFormat:{wrapStrategy:'CLIP',...(j?{}:{textFormat:{bold:true}})}}))}))
  const result=await req(api+'?fields=spreadsheetId','POST',{properties:{title:'Band Set'},sheets:[{properties:{title:'Songs',gridProperties:{frozenRowCount:1,columnCount:9,rowCount:Math.max(100,rows.length+5)}},data:[{rowData:grid}]}]})
  data={id:result.spreadsheetId,songs:rows.slice(1).map(unpack).filter(Boolean),queue:[],canEdit:true,owner:true}
  saveBand();show();await pull()
 }
 // Drive sharing and attendance are independent. A name match only labels a
 // profile. It never authorizes a request or marks someone as having signed in.
 let identityToken='',identity
 async function accountLinks(info,extra,id){
  const users=(info.permissions||[]).filter(p=>p.type==='user'&&p.id&&!p.deleted)
  if(identityToken!==access||!identity){
   identityToken=access
   try{identity=(await req('https://www.googleapis.com/drive/v3/about?fields=user(permissionId,displayName)', 'GET', undefined, true)).user}
   catch(e){identity=null;if(guest.active()||data?.verifiedMember)throw e}
  }
  if(identity?.permissionId&&!users.some(p=>p.id===identity.permissionId))
   users.push({id:identity.permissionId,displayName:identity.displayName,role:info.ownedByMe?'owner':info.capabilities?.canEdit?'writer':'reader'})
  const people=(extra.Members?.rows||[]).filter(r=>r[0]&&r[1]&&r[5]!=='archived')
  const links=[],used=new Set()
  function link(row,u){
   links.push({member:row[0],id:u.id,role:u.role})
   used.add(u.id)
  }
  const previous=data?.id===id?data.accounts||[]:[]
  for(const row of people){
   const u=users.find(p=>!used.has(p.id)&&previous.some(a=>a.member===row[0]&&a.id===p.id))
   if(u)link(row,u)
  }
  const norm=s=>(s||'').trim().normalize('NFKC').toLowerCase()
  const matches=(row,u)=>norm(row[1])===norm(u.displayName)||norm(row[1])===norm(u.displayName).split(/\s+/)[0]
  for(const row of people){
   if(links.some(a=>a.member===row[0]))continue
   const candidates=users.filter(u=>matches(row,u))
   if(candidates.length===1&&!used.has(candidates[0].id)&&people.filter(r=>matches(r,candidates[0])).length===1)link(row,candidates[0])
  }
  return links.sort((a,b)=>a.member.localeCompare(b.member))
 }
 function account(member){
  const a=data?.accounts?.find(a=>a.member===member)
  if(!a)return null
  const role=a.role==='owner'?tr('Owner','בעלים'):a.role==='writer'?tr('Editor','עריכה'):a.role==='commenter'?tr('Commenter','תגובות'):tr('Viewer','צפייה')
  return {role,me:!!access&&identityToken===access&&a.id===identity?.permissionId}
 }
 async function read(id){
  if(!validId(id))throw Error('Invalid spreadsheet ID')
  const info=await req(drive+id+'?fields=id,version,capabilities(canEdit,canShare),ownedByMe,trashed,permissions(id,type,role,displayName,deleted)')
  if(info.trashed)throw Error(tr('This set is in the trash.','הקובץ בסל המחזור.'))
  const res=await req(api+'/'+id+'/values/Songs!A1:I?valueRenderOption=UNFORMATTED_VALUE')
  if(JSON.stringify(res.values?.[0])!==JSON.stringify(headers))throw Error(tr('Choose a Band Set created by Setlist.','בחרו קובץ להקה שנוצר בשירון.'))
  const rows=[],seen=new Set(),positions={}
  const sheets=(await req(api+'/'+id+'?fields=sheets(properties(sheetId,title))')).sheets||[]
  const sheetId=sheets.find(s=>s.properties.title==='Songs')?.properties.sheetId
  const hasPlans=sheets.some(s=>s.properties.title==='Setlists')
  const setRows=hasPlans?(await req(api+'/'+id+'/values/Setlists!A1:A')).values||[]:[]
  const log=setRows.map(([line])=>{try{return JSON.parse(line)}catch{return null}})
  const sharedPlans=replayPlans(log)
  for(const row of res.values.slice(1)){
   if(!row.length)continue
   const item=unpack(row)
   if(!item)throw Error(tr('Invalid song row in the shared sheet.','שורת שיר לא תקינה בקובץ.'))
   if(!seen.has(item.uid)){seen.add(item.uid);positions[item.uid]=res.values.indexOf(row);rows.push(item)}
  }
  const extra=await metadata.read(req,api+'/'+id,sheets)
  const accounts=await accountLinks(info,extra,id)
  if(guest.active()||data?.verifiedMember||await guest.matches(id)){
   const me=identity?.permissionId
   if(!me)throw Error(tr('Could not verify this account. Retry sync.','לא ניתן לאמת את החשבון. נסו לסנכרן שוב.'))
   if(!accounts.some(a=>a.id===me)||info.permissions?.some(p=>p.type==='anyone')||
     info.permissions&&!info.permissions.some(p=>p.type==='user'&&p.id===me&&!p.deleted))throw denied()
  }
  return {myMember:accounts.find(a=>a.id===identity?.permissionId)?.member,version:info.version,accounts,extra,id,receipts:new Set(log.map(p=>p?.change)),songs:rows,queue:[],plans:sharedPlans,hasPlans,sheetId,positions,canEdit:!!info.capabilities?.canEdit,owner:!!info.ownedByMe}
 }
 function denied(){
  sessions.forget('band');access='';identity=null;identityToken=''
  if(data&&!pendingCount()){
   localStorage.removeItem(storage);location.replace(location.pathname)
  }
  return Error(tr('This account isn’t on the band roster. Sign in with your invited Google account.','החשבון אינו ברשימת הלהקה. היכנסו עם החשבון שקיבל הזמנה.'))
 }
 function login(){
  if(busy)return
  connect(()=>operate(reopen))
 }
 async function join(id){
  if(guest.active()&&!await guest.matches(id))throw denied()
  if(data&&data.id!==id)throw Error(tr('Leave your current set first.','צאו מהסט הנוכחי קודם.'))
  if(data?.id===id){invited='';show();return pull()}
  const remote=await read(id)
  const recovered=await journal.recover(id)
  data={...remote,verifiedMember:guest.active()}
  if(recovered&&confirm(tr('Restore pending band edits from this browser?','לשחזר שינויים שטרם סונכרנו?'))){
   const pending=new Map(recovered.songs.map(s=>[s.uid,s]))
   recovered.songs=remote.songs.map(s=>pending.get(s.uid)||s).concat(recovered.songs.filter(s=>!remote.positions[s.uid]))
   Object.assign(data,recovered)
   metadata.merge(data,remote)
   data.plans=mergePlans(remote.plans,data.outbox)
  }
  invited='';saveBand();guest.leave();show()
  if(data.canEdit&&personal.some(s=>hasPage(s)&&!list.some(t=>t.title===s.title&&t.artist===s.artist)))addPrivate()
 }
 async function accept(){
  if(!invited)return pick()
  try{await join(invited)}
  catch(e){
   if(e.status!==403&&e.status!==404)throw e
   pick()
  }
 }
 // drive.file lists only spreadsheets already authorized for this app.
 // New grants still go through Google's Picker.
 async function reopen(){
  let files
  try{
   const q="trashed=false and name='Band Set' and mimeType='application/vnd.google-apps.spreadsheet'"
   files=(await req(drive.slice(0,-1)+'?'+new URLSearchParams({q,fields:'files(id,name,owners(displayName))',spaces:'drive'}))).files
  }catch(e){if(e.status===401)throw e}
  if(guest.active()){
   for(const f of files||[])if(validId(f.id)&&await guest.matches(f.id))return join(f.id)
   if(!song)return pick()
   return
  }
  if(!$('#pick')||data)return
  if(!files?.length)return pick()
  const choices=files.filter(f=>validId(f.id))
  const root=$('#pick').parentElement
  root.replaceChildren()
  for(const f of choices){
   const button=document.createElement('button')
   button.className='primary knownSet'
   button.textContent=tr('Open Band Set','פתיחת סט להקה')+' · '+(f.owners?.[0]?.displayName||f.id.slice(-6))
   button.onclick=()=>operate(()=>join(f.id))
   root.append(button)
  }
  const other=document.createElement('button')
  other.textContent=tr('Choose another spreadsheet','בחירת גיליון אחר')
  other.onclick=pick
  root.append(other)
 }
 function pick(){
  pickerPromise??=new Promise((ok,fail)=>{
   const js=document.createElement('script');js.src='https://apis.google.com/js/api.js'
   js.onload=()=>gapi.load('picker',{callback:ok,onerror:fail});js.onerror=fail;document.head.append(js)
  })
  pickerPromise.then(()=>{
   const g=google.picker
   const view=new g.DocsView(g.ViewId.SPREADSHEETS).setMode(g.DocsViewMode.LIST)
   const picker=new g.PickerBuilder().addView(view).setAppId(driveClientId.split('-')[0]).setDeveloperKey(pickerKey).setOAuthToken(access).setTitle(tr('Select Band Set','בחירת סט להקה')).setCallback(e=>{
    if(e.action===g.Action.CANCEL){if(guest.active()){sessions.forget('band');access=''}else open(!data&&libraryView()==='band')}
    if(e.action===g.Action.PICKED){
     const id=e.docs[0].id
     if(invited&&invited!==id){alert(tr('Choose the invited set.','בחרו את הסט מההזמנה.'));return open()}
     operate(()=>join(id))
    }
   }).build()
   modal.close();$('#libraryPanel')?.close()
   picker.setVisible(true)
  }).catch(()=>{pickerPromise=null;alert(tr('Could not open the file picker.','פתיחת בורר הקבצים נכשלה.'))})
 }
 async function pull(background=false){
  if(!fresh())return
  if(navigator.locks)return navigator.locks.request('setlist-band-write',()=>fresh()&&pullLocked(background))
  return pullLocked(background)
 }
 async function pullLocked(background){
  if(!data||!online())return
  const local=data
  const writing=!!pendingCount()
  // A version is usable only after the full merge completed in this session.
  if(background&&!writing&&checkedVersion&&Date.now()-fullRead<900000&&identityToken===access){
   const info=await req(drive+local.id+'?fields=version,trashed')
   if(data!==local||!fresh())return
   if(!info.trashed&&info.version===checkedVersion&&!pendingCount()){
    if(local.canEdit)guest.publish(local.id,access,info.version)
    pace.finish()
    return
   }
  }
  const beforeIdentity=access&&identityToken===access?identity?.permissionId:undefined
  let cloud=await read(local.id)
  if(data!==local||!fresh())return
  const pending=local.queue.filter(id=>!cloud.songs.some(s=>s.uid===id))
  if(pending.length&&cloud.canEdit){
   const rows=pending.map(id=>pack(local.songs.find(s=>s.uid===id),id))
   await req(api+'/'+local.id+'/values/Songs!A:I:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS','POST',{values:rows})
   cloud=await read(local.id)
  }
  if(data!==local||!fresh())return
  const base=api+'/'+local.id
  if(local.outbox?.length&&cloud.canEdit){
   const batch=local.outbox.slice()
   if(!cloud.hasPlans)await req(base+':batchUpdate','POST',{requests:[{addSheet:{properties:{title:'Setlists',gridProperties:{columnCount:1,rowCount:100}}}}]})
   const unsent=batch.filter(p=>!cloud.receipts.has(p.change))
   if(unsent.length)await req(base+'/values/Setlists!A:A:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS','POST',{values:unsent.map(p=>[JSON.stringify(p)])})
   cloud=await read(local.id)
   local.outbox=local.outbox.filter(p=>!batch.includes(p)||!cloud.receipts.has(p.change))
  }
  for(const e of [...local.changes||[]]){
   if(data!==local||!cloud.canEdit)break
   let remote=cloud.songs.find(s=>s.uid===e.id)
   if(e.conflict)continue
   const replaceCell=async(from,replacement)=>{
    if(data!==local||!fresh())throw Error('Band changed during sync. Retry.')
    const index=cloud.positions[e.id]
    const range={sheetId:cloud.sheetId,startRowIndex:index,endRowIndex:index+1,startColumnIndex:6,endColumnIndex:7}
    await req(base+':batchUpdate','POST',{requests:[{findReplace:{
     range,find:from,replacement,matchEntireCell:true,matchCase:true,searchByRegex:false
    }}]})
    cloud=await read(local.id)
    remote=cloud.songs.find(s=>s.uid===e.id)
   }
   // Give an old shared placeholder a harmless unique nonce first. If a sort
   // moves the row during this step, no chart content has been written.
   if(waiting(e.from)&&remote&&waiting(remote.body)){
    if(remote.body===pendingChart&&cloud.songs.some(s=>s.uid!==e.id&&s.body===pendingChart)){
     await replaceCell(pendingChart,'{comment: Chart pending '+crypto.randomUUID()+'}')
    }
    if(remote&&waiting(remote.body))e.from=remote.body
   }
   if(remote&&e.setup&&Object.keys(e.original||{}).some(k=>remote[k]!==e.original[k]&&remote[k]!==e.setup[k])){
    e.conflict=true;continue
   }
   if(remote?.body===e.from&&e.to!==e.from&&cloud.sheetId!=null){
    if(!e.from||cloud.songs.some(s=>s.uid!==e.id&&s.body===e.from)){
     e.conflict=true;e.ambiguous=true;continue
    }
    await replaceCell(e.from,e.to)
   }
   if(cloud.songs.find(s=>s.uid===e.id)?.body===e.to){
    if(e.setup){
     const n=cloud.positions[e.id]+1
     const {bpm,seconds,meter,sourceCapo,mode}=e.setup
     const remote=cloud.songs.find(s=>s.uid===e.id)
     if(Object.keys(e.original||{}).some(k=>remote[k]!==e.original[k]&&remote[k]!==e.setup[k])){
      e.conflict=true;continue
     }
     if(remote.bpm!==bpm||remote.sourceCapo!==sourceCapo||remote.seconds!==seconds||remote.meter!==meter||remote.mode!==mode){
      await req(base+'/values:batchUpdate','POST',{valueInputOption:'RAW',data:[
       {range:'Songs!C'+n+':F'+n,values:[[bpm,sourceCapo,seconds,meter]]},{range:'Songs!I'+n,values:[[mode]]}
      ]})
      cloud=await read(local.id)
      const check=cloud.songs.find(s=>s.uid===e.id)
      if(check?.body!==e.to||Object.entries(e.setup).some(([k,v])=>check[k]!==v)){e.conflict=true;continue}
     }
    }
    local.changes=local.changes.filter(x=>x!==e)
    const newer=local.changes.find(x=>x.id===e.id)
    if(newer){newer.from=e.to;if(e.setup)newer.original=e.setup}
   }else e.conflict=true
  }
  if(data!==local||!fresh())return
  if(local.pendingMeta?.length&&cloud.canEdit)cloud=await metadata.publish(req,base,cloud,local,()=>read(local.id))
  if(data!==local||!fresh())return
  const old=new Map(local.songs.map(s=>[s.uid,s]))
  local.queue=local.queue.filter(id=>!cloud.songs.some(s=>s.uid===id))
  if(cloud.canEdit)guest.publish(cloud.id,access,cloud.version)
  const permissionsChanged=local.canEdit!==cloud.canEdit||JSON.stringify(local.accounts)!==JSON.stringify(cloud.accounts)
  local.accounts=cloud.accounts;local.myMember=cloud.myMember
  local.canEdit=cloud.canEdit;local.owner=cloud.owner
  const group=libraryView()==='band'
  const beforeMembers=JSON.stringify(local.extra?.Members)
  if(song||$('dialog.studio[open]')||$('#settings')?.open||modal.open&&!modal.querySelector('#bandState')){
   checkedVersion=undefined;pace.finish(true);saveBand();notice=tr('Refresh on return','רענון בחזרה לסט');return
  }
  const cues=d=>JSON.stringify(d.extra?.Insights?.rows.map(r=>[r[0],r[2]]))
  const beforeCues=cues(local)
  metadata.merge(local,cloud)
  const updatedPlans=mergePlans(cloud.plans,local.outbox||[])
  const plansChanged=JSON.stringify(local.plans||[])!==JSON.stringify(updatedPlans)
  local.plans=updatedPlans
  const next=cloud.songs.map(item=>{
   const edit=local.changes?.find(x=>x.id===item.uid)
   if(edit)Object.assign(item,edit.setup,{text:edit.to,body:edit.to})
   const prior=old.get(item.uid)
   if(prior){
    for(const k of ['size','spell','shift','grips','speed','fit','minSize'])if(prior[k]!=null)item[k]=prior[k]
    if(prior.personalCapo??(hasGuitar(prior)&&prior.capo!=null&&prior.capo!==prior.sourceCapo)){
     item.personalCapo=true;item.capo=prior.capo
    }
   }
   return item
  })
  for(const id of [...local.queue,...(local.changes||[]).map(e=>e.id)])if(old.has(id)&&!next.some(v=>v.uid===id))next.push(old.get(id))
  const changed=JSON.stringify(next)!==JSON.stringify(local.songs)
  local.songs=next;saveBand()
  pace.finish((writing&&!pendingCount())||changed||plansChanged||permissionsChanged||checkedVersion!==cloud.version||beforeMembers!==JSON.stringify(local.extra?.Members))
  checkedVersion=cloud.version;fullRead=Date.now()
  if(inBand)list=next
  if(inBand&&(changed||permissionsChanged||plansChanged||beforeCues!==cues(local)))home()
  else if(group&&(changed||permissionsChanged||beforeIdentity!==identity?.permissionId||beforeMembers!==JSON.stringify(local.extra?.Members)))groupPage(false)
  if(modal.open&&modal.querySelector('#bandState'))open()
 }
 function later(ms=250){
  clearTimeout(timer)
  timer=setTimeout(()=>{timer=null;if(busy)return later();if(data&&online())operate(pull)},ms)
 }
 function refresh(){
  if(conflicts()&&!modal.open)return open()
  if(!navigator.onLine){update();return}
  connect(()=>{if(busy)later();else{clearTimeout(timer);timer=null;operate(pull)}})
 }
 function add(items,cue=''){
  if(!items.length||!inBand||!data.canEdit)return
  try{
   const additions=items.map(s=>unpack(pack(s,crypto.randomUUID())))
   if(additions.some(v=>!v))throw Error(tr('Check chart length, title and tempo.','בדקו את אורך הדף, השם והקצב.'))
   const next={...data,songs:list.concat(additions),queue:data.queue.concat(additions.map(s=>s.uid))}
   if(cue){
    next.extra=structuredClone(data.extra||{});next.pendingMeta=[...data.pendingMeta||[]]
    metadata.stage(next,'Insights',[additions[0].uid,additions[0].title,cue,'','','','',''])
   }
   persist(next)
   data=next;list=next.songs
   localStorage.removeItem('setlist-now-'+data.id)
  }catch(e){alert(e.message);return}
  modal.close();home()
  $('#tracks').scrollTop=$('#tracks').scrollHeight
  refresh()
 }
 function save(){
  if(!fresh())return
  const before=new Set(data.songs.map(s=>s.uid))
  for(const s of list)if(!s.uid||!before.has(s.uid)){
   if(!s.uid)s.uid=crypto.randomUUID()
   if(!data.queue.includes(s.uid))data.queue.push(s.uid)
  }
  data.songs=list;saveBand()
  if(pendingCount())later()
 }
 function addPrivate(){
  const available=personal.filter(s=>(hasPage(s)||s.listed)&&!list.some(t=>t.title===s.title&&t.artist===s.artist))
  popup('<h2>'+tr('Copy to band','העתקה ללהקה')+'</h2><small>'+tr('Only titles, artists and available charts are copied. Private notes stay private.','רק שירים ודפים מועתקים. ההערות הפרטיות נשארות אצלכם.')+'</small>'+available.map((s,i)=>'<label class="check"><input type="checkbox" value="'+i+'">'+esc(s.title)+'</label>').join('')+(available.length?'<button class="primary" id="addSelected">'+tr('Add selected to band','הוספת השירים ללהקה')+'</button>':tr('All your songs are already in the band library.','כל השירים כבר בסט.')))
  if($('#addSelected')){
   const submit=$('#addSelected')
   submit.disabled=true
   for(const box of modal.querySelectorAll('input[type=checkbox]'))box.onchange=()=>submit.disabled=!modal.querySelector('input:checked')
   submit.onclick=()=>add([...modal.querySelectorAll('input:checked')].map(e=>available[+e.value]))
  }
 }
 function open(inPanel=false){
  const t=tr
  const present=html=>{
   if(inPanel===true&&$('#bandView')){
    $('#bandView').innerHTML='<div class="bandSetup">'+html+'</div>'
   }else popup(html)
  }
  const intro='<h2>'+t('Band access & sync','גישה וסנכרון')+'</h2><p id="bandState">'+esc(status())+'</p>'
  if(!data){
   if(!modal.open&&libraryView()==='band')inPanel=true
   if(invited){
    present('<h2>'+t('Open Band Set','פתיחת סט להקה')+'</h2><p>'+t('Sign in with the Google account that received the invitation. If Google asks you to choose a spreadsheet, select <b>Band Set</b>.','התחברו לחשבון Google שקיבל את ההזמנה. אם תתבקשו לבחור גיליון, בחרו <b>Band Set</b>.')+'</p><p id="bandState" role="status">'+esc(notice)+'</p><nav><button class="primary" id="pick">'+t('Open shared charts','פתיחת האקורדים המשותפים')+'</button></nav><small>'+t('Your personal library stays separate.','הסט שלי הוא הספרייה האישית הנפרדת.')+'</small>')
    $('#pick').onclick=()=>connect(()=>operate(accept))
    return
   }
   present(intro+'<p>'+t('Drive sharing controls who can open this set. Editors can add and update charts. Your private library stays separate.','הגישה נקבעת לפי הרשאות השיתוף ב־Drive. הספרייה האישית נפרדת.')+'</p><nav><button id="pick" class="primary">'+t('Open shared set','פתיחת סט משותף')+'</button></nav>'+(invited?'':'<label class="check"><input type="checkbox" id="seed">'+t('Include my current charts','כולל השירים שלי')+'</label><nav><button id="createSet">'+t('Create Band Set','יצירת סט להקה')+'</button></nav>'))
   $('#pick').onclick=()=>connect(()=>operate(reopen))
   if($('#createSet'))$('#createSet').onclick=()=>{
    const initial=$('#seed').checked?list.filter(s=>hasPage(s)||s.listed):[]
    connect(()=>operate(()=>create(initial)))
   }
   return
  }
  popup(intro+'<p>'+data.songs.length+t(' songs · ',' שירים · ')+(data.owner?t('Owner','בעלים'):data.canEdit?t('Editor','עורך'):t('Viewer','צופה'))+(pendingCount()?' · '+pendingCount()+t(' pending',' בהמתנה'):'')+'</p><nav><button id="switchSet" class="primary">'+(inBand?t('My library','הספרייה שלי'):t('Band songs','שירי הלהקה'))+'</button><button id="refreshSet">'+(online()?t('Sync now','סנכרון כעת'):t('Connect & sync','חיבור וסנכרון'))+'</button></nav>'+
  (data.owner?'<p>'+t('In Sheets, open Share and add each person as Editor or Viewer. Choose Restricted for invitations only. Then send them the Setlist link.','בדקו שיתוף בגיליון ושלחו קישור הצטרפות. לגישה למוזמנים בלבד בחרו באפשרות מוגבל.')+'</p><div class="media"><a href="https://docs.google.com/spreadsheets/d/'+data.id+'/edit" target="_blank" rel="noreferrer">'+t('Open Sheets ↗','ניהול גישה ↗')+'</a><button id="joinLink">'+t('Copy Setlist link','העתקת קישור')+'</button></div>':'<p>'+t('Ask the owner for a Setlist invitation or a change to your Drive access.','להזמנות ולשינוי הרשאות פנו לבעלי הגיליון.')+'</p>')+
  '<p>'+t('Editors can update charts, notes, band profiles and setlists. Your font, transposition, capo and preferred shapes stay on this device.','עורכים יכולים להוסיף שירים. גופן, טרנספוזיציה, קאפו ואצבועים נשמרים במכשיר.')+'</p><button id="disconnectBand">'+t('Disconnect','ניתוק')+'</button> <button id="forget">'+t('Remove offline copy','מחיקת עותק מקומי')+'</button>')
  for(const ed of data.pendingMeta||[]){
   if(!ed.conflict)continue
   const part=document.createElement('section')
   part.innerHTML='<p>'+esc(ed.row[1])+' · '+esc(ed.t)+' · '+t('Also edited in Sheets. Your draft is saved here.','גם הגיליון השתנה. הטיוטה נשמרה כאן.')+'</p><nav><button>'+t('Review draft','בדיקת הטיוטה')+'</button><button>'+t('Use sheet version','שימוש בגרסת הגיליון')+'</button></nav>'
   part.querySelector('button').onclick=()=>alert(ed.row.slice(1).join('\n'))
   part.querySelector('button:last-child').onclick=async()=>{
    if(!online())return refresh()
    if(!confirm(t('Discard your draft and load the shared version?','למחוק את הטיוטה ולטעון את הגרסה המשותפת?')))return
    operate(async()=>{
     const remote=await read(data.id)
     data.pendingMeta=data.pendingMeta.filter(x=>x!==ed)
     metadata.merge(data,remote);saveBand();modal.close();home()
    })
   }
   $('#bandState').after(part)
  }
  for(const ed of data.changes||[]){
   if(!ed.conflict)continue
   const track=data.songs.find(s=>s.uid===ed.id)
   if(!track)continue
   const n=document.createElement('section')
   n.innerHTML='<p>'+esc(track.title)+' · '+t('The shared chart changed. Your draft is still on this device.','הדף המשותף השתנה. הטיוטה נשמרה במכשיר.')+'</p><nav><button>'+t('Export draft','ייצוא טיוטה')+'</button><button>'+t('Use band version','שימוש בגרסת הלהקה')+'</button></nav>'
   if(ed.ambiguous)n.querySelector('p').textContent+=tr(' Duplicate or empty source. Export the draft before resolving.','יש לייצא את הטיוטה לפני פתרון ההתנגשות.')
   n.querySelector('button').onclick=()=>exportSong(data.songs.indexOf(track))
   n.querySelector('button:last-child').onclick=()=>{
    if(!online())return refresh()
    if(confirm('Discard the local draft and use the shared chart?')){data.changes=data.changes.filter(v=>v!==ed);saveBand();modal.close();later(0)}
   }
   $('#bandState').after(n)
  }
  $('#switchSet').onclick=()=>inBand?leave():show()
  $('#refreshSet').onclick=refresh
  if($('#joinLink'))$('#joinLink').onclick=async()=>{
   const url=location.origin+location.pathname
   try{await navigator.clipboard.writeText(url);$('#joinLink').textContent=t('Copied','הועתק')}catch{prompt(t('Copy link','העתקת קישור'),url)}
  }
  $('#disconnectBand').textContent=t('Sign out','יציאה')
  $('#disconnectBand').onclick=()=>{
   if(busy||pendingCount())return alert(t('Wait for sync to finish before signing out.','המתינו לסיום הסנכרון לפני יציאה.'))
   sessions.forget('band');sessions.forget('private')
   localStorage.removeItem(storage);localStorage.removeItem(last);localStorage.removeItem(invitation)
   location.replace(location.pathname)
  }
  $('#forget').onclick=()=>{
   if(busy||pendingCount())return alert(t('Sync pending changes first.','סנכרנו שינויים קודם.'))
   if(confirm(t('Remove this band copy from this browser? The Drive file stays intact.','למחוק את העותק מהדפדפן? הקובץ ב־Drive יישמר.'))){
    modal.close();if(inBand)leave();journal.clear(data.id);data=null;sessions.forget('band');access='';localStorage.removeItem(storage);snapshot=null;location.replace(location.pathname)
   }
  }
 }
 function onHome(){
  if(!fresh())queueMicrotask(reloadTab)
  if(!inBand)return
  $('#drive').hidden=true
  $('h1').textContent=tr('Band access & sync','גישה וסנכרון')
  $('.hero small').outerHTML='<button id="bandSub" aria-live="polite"></button>'
  $('#bandSub').onclick=refresh
  for(const el of document.querySelectorAll('.song[data-track] .tempo'))el.insertAdjacentHTML('beforeend','<small class="pending" hidden>'+tr('On device only','רק במכשיר')+'</small>')
  $('.hero > button').hidden=!data.canEdit
  if(!list.length)$('#tracks').textContent=tr('No songs yet.','אין עדיין שירים.')
  if(notice===tr('Refresh on return','רענון בחזרה לסט'))later()
  update()
 }
 function route(){
  const id=location.hash.startsWith('#join=')?location.hash.slice(6):!data&&localStorage.getItem(invitation)
  if(guest.active()){
   if(location.hash.startsWith('#join='))history.replaceState({},'',location.pathname)
   return
  }
  if(validId(id)){
   history.replaceState({},'',location.pathname)
   if(data?.id===id){show();if(online())later()}
   else if(!data){
    invited=id;localStorage.setItem(invitation,id);home('band')
   }
   else alert(tr('A different band set is saved. Remove its offline copy before joining another.','קיים סט אחר. הסירו את העותק המקומי לפני הצטרפות לסט חדש.'))
  }else if(data&&(localStorage.getItem(last)==='band'||(!data.owner&&!localStorage.getItem(last))))show()
 }
 function init(){
  route()
  async function restore(){
   if(!data||document.hidden||!navigator.onLine||!sessions.saved('band'))return
   const current=data.id
   const res=await sessions.restore('band')
   if(!res||current!==data?.id||!sessions.saved('band'))return
   access=res.access_token;until=Date.now()+Number(res.expires_in)*1000-30000;notice=''
   if(inBand||libraryView()==='band'||pendingCount())later(0)
  }
  restore();setInterval(restore,45000)
  document.addEventListener('visibilitychange',restore)
  window.addEventListener('online',restore)
  window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#join='))route()})
  pace.listen(poll)
  function resume(){
   update()
   if(notice===tr('Refresh on return','רענון בחזרה לסט')||pendingCount())later()
   else if(pace.ready(true))poll()
  }
  window.addEventListener('offline',update)
  document.addEventListener('close',e=>{if(e.target.id==='settings'&&inBand)resume()},true)
  modal.addEventListener('close',()=>{if(notice===tr('Refresh on return','רענון בחזרה לסט'))resume()})
  window.addEventListener('online',()=>{if(pendingCount()&&online()&&!busy)later(0);else update()})
 }
 function poll(){
  if(!data||busy||timer||!online()||document.hidden)return
  if((!pendingCount()||conflicts())&&(song||modal.open||$('#settings')?.open||(!inBand&&libraryView()!=='band')))return
  operate(()=>pull(true),!pendingCount())
 }
 return {myProfile:()=>inBand&&data?.myMember?metadata.find(data,'Members',data.myMember):null,unpack,login,account,active,leave,show,songs:()=>data?.songs||[],refresh,membersOpen:refresh=>{update();if(refresh&&pace.ready(true))poll()},updateRow,addPrivate,rows:t=>data?.extra?.[t]?.rows||[],invalid:t=>data?.extra?.[t]?.invalid,
   row:(t,id)=>metadata.find(data,t,id),plan,plans:()=>data?.plans||[],id:()=>guest.active()?'public':data?.id,revise,add,save,open,home:onHome,init,canEdit:()=>!!data?.canEdit}
})()



// Independent backup of just the unsent edits, recoverable on rejoining the same sheet.
// The synchronous local cache remains usable if IndexedDB is unavailable.
function bandJournal(){
 let db,chain=Promise.resolve()
 function open(){
  if(!db)db=new Promise((resolve,reject)=>{
   const request=indexedDB.open('setlist-pending',1)
   request.onupgradeneeded=()=>request.result.createObjectStore('edits')
   request.onsuccess=()=>resolve(request.result)
   request.onerror=()=>reject(request.error)
  })
  return db
 }
 function run(fn){
  chain=chain.then(open).then(db=>new Promise((resolve,reject)=>{
   const tx=db.transaction('edits','readwrite')
   const request=fn(tx.objectStore('edits'))
   tx.oncomplete=()=>resolve(request.result)
   tx.onabort=()=>reject(tx.error)
  })).catch(()=>null)
  return chain
 }
 function record({id,songs,queue,changes=[],pendingMeta=[],outbox=[]}){
  if(!queue.length&&!changes.length&&!pendingMeta.length&&!outbox.length)return run(store=>store.delete(id))
  const ids=new Set([...queue,...changes.map(e=>e.id)])
  const value=structuredClone({songs:songs.filter(s=>ids.has(s.uid)),queue,changes,pendingMeta,outbox})
  run(store=>store.put(value,id))
 }
 async function recover(id){
  const pending=await run(store=>store.get(id))
  return pending
 }
 return {record,recover,clear:id=>run(store=>store.delete(id))}
}
