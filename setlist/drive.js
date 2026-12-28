'use strict'
// Only the public web client identifier belongs here. OAuth access tokens stay in memory.
const driveClientId='761241747168-4jfsmmeu0pmbkm623qe7ms93jcakm8ce.apps.googleusercontent.com'
const driveSync=(()=>{
 const scope='https://www.googleapis.com/auth/drive.appdata'
 const api='https://www.googleapis.com/drive/v3/',upload='https://www.googleapis.com/upload/drive/v3/files'
 const stateKey='setlist-drive-v1', ownerKey='setlist-drive-owner'
 let owner=localStorage.getItem(ownerKey)
 let token='',expires=0,profile=null,authClient,loading=false,timer,busy=false,again=false,seq=0,mode='',last='',retry=0
 let state=JSON.parse(localStorage.getItem(stateKey)||'null')||{device:crypto.randomUUID(),records:{},pending:true}
 const labels=()=>({
  idle:tr('Connect Google Drive','חיבור ל־Google Drive'),login:tr('Reconnect Drive','חיבור מחדש ל־Drive'),
  work:tr('Syncing…','מסנכרן…'),synced:tr('Drive synced','מסונכרן ל־Drive'),
  later:tr('Updates on return to set','עדכונים בחזרה לסט'),pending:tr('Changes waiting','ממתין לסנכרון'),
  offline:tr('Offline · saved here','אופליין · נשמר כאן'),error:tr('Retry Drive sync','ניסיון סנכרון נוסף'),
  account:tr('Choose the original Google account','בחרו את החשבון המקורי'),loading:tr('Loading Google…','טעינת Google…')
 })
 function draw(next){
  if(next)mode=next
  const ui=document.getElementById('drive')
  if(!ui)return
  const m=!navigator.onLine?'offline':mode||(owner?'login':'idle')
  ui.textContent=({synced:'☁ ✓',offline:'☁',work:'☁ …',loading:'☁ …',pending:'☁ ↑',later:'☁ ↓',error:'☁ !',account:'☁ !'})[m]||'☁ Drive'
  ui.dataset.status=m
  ui.setAttribute('aria-label',labels()[m])
  if($('#driveStatus'))$('#driveStatus').textContent=labels()[m]+' '+last
  ui.disabled=m==='loading'||m==='work'
  ui.title=labels()[m]+' '+last
 }
 function store(){
  // Store the local charts first. A full sync cache must never block an offline save.
  try{localStorage.setItem(stateKey,JSON.stringify(state))}
  catch{throw Error(tr('Storage full. Export a backup.','אין מקום פנוי. יש לייצא גיבוי.'))}
 }
 function safe(s){
  return s&&typeof s.title==='string'&&typeof s.artist==='string'&&typeof s.text==='string'&&s.text.trim()&&
   ['bpm','meter','seconds'].every(k=>Number.isFinite(s[k])&&s[k]>0)&&
   ['speed','shift','capo','sourceCapo','size','id'].every(k=>s[k]==null||Number.isFinite(s[k]))&&
   (!s.baseCapo||/^([0-9]|1[01])$/.test(String(s.baseCapo)))&&(!s.body||typeof s.body==='string')
 }
 function songId(s){
  if(Number.isInteger(s.id)&&s.id>=0&&s.id<defaults.length)return 'track-'+s.id
  return 'custom-'+(s.uid||(s.uid=crypto.randomUUID()))
 }
 const encode=v=>JSON.stringify(v)
 function capture(){
  if(band.active())return
  let changed=false
  for(const s of list){
   if(s.listed)songId(s)
   const record=s.listed&&!hasPage(s)?{...s,text:pendingChart,body:pendingChart}:s
   if(!safe(record))continue
   const id=songId(s),old=state.records[id]
   if(old&&encode(old.song)===encode(record))continue
   state.records[id]={rev:old?Math.max(Date.now(),old.rev+1):1,by:state.device,song:JSON.parse(encode(record))}
   if(!old)state.records[id].rev=owner?Date.now():1
   changed=true
  }
  if(changed){state.pending=true;if(owner){draw(token?'pending':'login');later(650)}}
 }
 function persist(){if(owner)store()}
 function later(ms){clearTimeout(timer);timer=setTimeout(run,ms)}
 async function request(url,options={}){
  const res=await fetch(url,{...options,cache:'no-store',headers:{...options.headers,Authorization:'Bearer '+token},signal:AbortSignal.timeout(20000)})
  if(!res.ok)throw Object.assign(Error('Drive '+res.status),{status:res.status})
  return res.json()
 }
 async function readAll(){
  let files=[],pageToken=''
  do{
   const params=new URLSearchParams({spaces:'appDataFolder',q:"trashed = false and name contains 'setlist-sync-v1-'",fields:'nextPageToken,files(id,name,version,size)',pageSize:'100',...(pageToken?{pageToken}:{})})
   const page=await request(api+'files?'+params)
   files.push(...page.files);pageToken=page.nextPageToken
  }while(pageToken)
  const entries=await Promise.all(files.filter(f=>/^setlist-sync-v1-[\da-f-]+\.json$/i.test(f.name)).map(async f=>{
   if(+f.size>5000000)throw Error('Oversized library')
   const previous=remote.get(f.id)
   if(previous&&previous.version===f.version)return previous
   const doc=await request(api+'files/'+encodeURIComponent(f.id)+'?alt=media')
   if(doc.schema!==1||!Array.isArray(doc.rows)||!doc.rows.every(r=>safe(r.song)&&Number.isSafeInteger(r.rev)&&typeof r.by==='string'))throw Error('Unexpected library')
   const entry={...f,rows:doc.rows,plans:mergePlans(doc.plans||[])};remote.set(f.id,entry);return entry
  }))
  return entries
 }
 const pace=syncPace(30)
 const remote=new Map()
 async function write(file,rows){
  const data=encode({schema:1,rows,plans:state.myPlans||[]})
  const type='application/json; charset=UTF-8'
  if(file){
   await request(upload+'/'+encodeURIComponent(file.id)+'?uploadType=media&fields=id',{method:'PATCH',headers:{'Content-Type':type},body:data})
   remote.delete(file.id);return
  }
  const sep='boundary'+crypto.randomUUID()
  const meta=encode({name:fileName(),parents:['appDataFolder'],mimeType:'application/json'})
  const body='--'+sep+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+meta+'\r\n--'+sep+'\r\nContent-Type: '+type+'\r\n\r\n'+data+'\r\n--'+sep+'--\r\n'
  await request(upload+'?uploadType=multipart&fields=id',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+sep},body})
 }
 function fileName(){return 'setlist-sync-v1-'+state.device+'.json'}
 function apply(files){
  const combined={...state.records}
  for(const f of files)for(const r of f.rows){
   const id=songId(r.song),prev=combined[id]
   if(!prev||r.rev>prev.rev||r.rev===prev.rev&&r.by>prev.by)combined[id]=r
  }
  const incoming=Object.entries(combined).filter(([id,r])=>r!==state.records[id])
  if(!incoming.length)return true
  if(song||$('dialog[open]')||band.active())return false
  const copy=list.slice()
  for(const [id,r] of incoming){
   const i=copy.findIndex(s=>songId(s)===id),item=JSON.parse(encode(r.song))
   if(item.text===pendingChart){item.listed=true;item.text=item.body=''}
   else if(!item.edited||!item.body)prepare(item,item.text,false)
   if(i>=0)copy[i]=item;else copy.push(item)
  }
  localStorage.setItem(key,encode(copy))
  state.records=combined;store();list=copy;home()
  return true
 }
 async function run(quiet=false){
  if(!token||!owner||profile?.permissionId!==owner)return draw(owner?'login':'idle')
  if(!navigator.onLine)return draw('offline')
  if(Date.now()>=expires){token='';return draw('login')}
  if(busy){again=true;return}
  busy=true;const current=seq
  try{
   if(!quiet)draw('work')
   const versions=new Map([...remote].map(([id,file])=>[id,file.version]))
   const files=await readAll()
   pace.finish(state.pending||files.some(f=>versions.get(f.id)!==f.version))
   if(current!==seq)return
   const merged=mergePlans(state.plans||[],...files.map(f=>f.plans))
   const plansChanged=encode(merged)!==encode(state.plans||[])
   state.plans=merged
   const active=apply(files)
   if(plansChanged&&!song&&!band.active()&&!$('dialog[open]'))home()
   const mine=files.find(f=>f.name===fileName())
   const rows=Object.values(state.records).filter(r=>r.by===state.device)
   if((rows.length||state.myPlans?.length)&&(!mine||encode(mine.rows)!==encode(rows)||encode(mine.plans)!==encode(state.myPlans||[]))){
    const before=encode(rows)
    await write(mine,rows)
    if(current!==seq)return
    if(before!==encode(Object.values(state.records).filter(r=>r.by===state.device)))again=true
   }
   retry=0;state.pending=again;store()
   last=new Date().toLocaleTimeString()
   draw(!active?'later':again?'pending':'synced')
  }catch(e){if(current===seq)fail(e)}
  finally{busy=false;if(again){again=false;later(500)}}
 }
 function fail(e){
  if(e.status===401){sessions.expire('private');token='';draw('login');return}
  pace.finish(false,true);last=e.message;draw('error')
  if(token&&owner&&retry++<4)later(5000*2**(retry-1))
 }
 async function authorize(res){
  if(res.error||!res.access_token||!res.scope?.split(' ').includes(scope)){draw(owner?'login':'idle');return}
  profile=null;token=res.access_token;expires=Date.now()+Number(res.expires_in)*1000-30000
  try{
   profile=(await request(api+'about?fields=user(permissionId,emailAddress)')).user
   if(!profile?.permissionId)throw Error('Missing Drive identity')
   const prior=localStorage.getItem(ownerKey)
   if(prior&&prior!==profile.permissionId){sessions.forget('private');token='';profile=null;draw('account');return}
   owner=profile.permissionId;localStorage.setItem(ownerKey,owner)
   capture();store();await run()
  }catch(e){token='';fail(e)}
 }
 function load(){
  if(loading||authClient||!navigator.onLine||!driveClientId)return
  loading=true
  const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true
  script.onload=()=>{
   loading=false
   if(!window.google?.accounts?.oauth2){draw('error');return}
   authClient=google.accounts.oauth2.initTokenClient({client_id:driveClientId,scope,include_granted_scopes:false,callback:authorize,error_callback:()=>draw(owner?'login':'idle')})
   if(mode==='loading')draw(owner?'login':'idle')
  }
  script.onerror=()=>{loading=false;draw('error')}
  document.head.append(script)
 }
 function click(){
  if(!navigator.onLine)return alert(tr('Saved offline. Reconnect to sync.','השינויים נשמרו. התחברו לרשת לסנכרון.'))
  if(token&&Date.now()<expires){
   popup('<h2>Google Drive</h2><p>'+esc(profile?.emailAddress)+'<br>'+esc(labels()[mode]||'')+' '+esc(last)+'</p><p>'+tr('This device syncs automatically while connected. Edits made offline stay here until you reconnect.','המכשיר מסתנכרן אוטומטית בזמן החיבור. שינויים ללא רשת יסתנכרנו עם החיבור מחדש.')+'</p><nav><button id="runDrive" class="primary">'+tr('Sync now','סנכרון כעת')+'</button><button id="offDrive">'+tr('Disconnect','ניתוק')+'</button></nav>')
   $('#runDrive').onclick=()=>{modal.close();run()}
   $('#offDrive').onclick=()=>{sessions.forget('private');seq++;token='';profile=null;remote.clear();modal.close();draw('login')}
   return
  }
  if(!driveClientId)return alert(tr("Google sign-in is not configured yet.","החיבור לגוגל טרם הוגדר."))
  if(!authClient){draw('loading');load();return}
  const prompt=owner&&mode!=='account'?'':'select_account';draw('work');sessions.choose('private',authorize,()=>authClient.requestAccessToken({prompt}),()=>draw(owner?'login':'idle'))
 }
 function init(){
  capture();draw();load()
  async function resume(){
   if(!owner||document.hidden||!navigator.onLine)return
   const generation=seq
   const res=await sessions.restore('private')
   if(res&&generation===seq)await authorize(res)
  }
  resume();setInterval(resume,45000)
  document.addEventListener('visibilitychange',resume)
  window.addEventListener('online',resume)
  window.addEventListener('online',()=>{load();run()})
  window.addEventListener('offline',()=>draw('offline'))
  pace.listen(()=>{
   if(token&&profile&&!busy&&(!retry||retry>4)&&((!band.active()&&!song&&!$('dialog[open]'))||state.pending))run(true)
  })
 }
 function show(){if(token&&Date.now()>=expires){token='';mode='login'}draw();if(token&&mode==='later')later(100)}
 function plan(p){
  state.myPlans=mergePlans(state.myPlans||[],p);state.plans=mergePlans(state.plans||[],p);state.pending=true
  store();save();if(owner)later(100)
 }
 return {capture,persist,init,show,click,load,plans:()=>state.plans||[],plan}
})()

