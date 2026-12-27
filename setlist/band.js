'use strict'
// The shared document is separate from the appDataFolder used by personal sync.
// Only rows explicitly added to this set are sent. Personal performance settings stay local.
const band=(()=>{
 const pickerKey='AIzaSyAP1pGk3LgjgFEi5e8oEmd8M5Oss-aA7Ww'
 const api='https://sheets.googleapis.com/v4/spreadsheets'
 const drive='https://www.googleapis.com/drive/v3/files/'
 const scope='https://www.googleapis.com/auth/drive.file'
 const headers=['Title','Artist','BPM','Capo','Duration (s)','Beats','Chart · ChordPro','ID','Mode']
 const storage='band-set-v1',validId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{15,150}$/.test(id)
 let data=JSON.parse(localStorage.getItem(storage)||'null')
 let inBand=false,personal,pickerPromise,access='',until=0,busy=false,notice='',timer,invited=''
 const last='setlist-library', invitation='setlist-invitation'
 const active=()=>inBand
 const online=()=>access&&Date.now()<until&&navigator.onLine
 function saveBand(){localStorage.setItem(storage,JSON.stringify(data))}
 function status(){
  if(data?.queue.length){
   const n=data.queue.length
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
  if($('#bandState'))$('#bandState').textContent=status()+(data?.queue.length&&notice?' · '+notice:'')
  const refresh=$('#refreshSet')
  if(refresh){refresh.disabled=busy;refresh.textContent=online()?tr('Sync now','סנכרון כעת'):tr('Connect & sync','חיבור וסנכרון')}
  if(inBand&&$('#bandSub')){
   $('#bandSub').disabled=busy
   $('#bandSub').classList.toggle('unsent',!!data.queue.length)
   for(const el of document.querySelectorAll('.song[data-track] .pending'))el.hidden=!data.queue.includes(list[+el.closest('.song').dataset.track]?.uid)
  }
  if(inBand&&$('#bandSub'))$('#bandSub').textContent='↻ '+list.length+' · '+status()
 }
 function show(){
  if(!inBand){personal=list;inBand=true}
  localStorage.setItem(last,'band');localStorage.removeItem(invitation);invited=''
  list=data.songs;listTop=0;modal.close();home()
 }
 function leave(){
  if(!inBand)return
  localStorage.setItem(last,'personal');inBand=false;list=personal;personal=null;listTop=0;modal.close();home()
 }
 function pack(s,id){
  const body=s.body||normalize(s.text).body
  if(!body||body.length>49000)throw Error(tr('Chart is empty or exceeds 49,000 characters.','הדף ריק או ארוך מדי.'))
  return [s.title,s.artist,s.bpm,s.sourceCapo||0,s.seconds,s.meter,body,id,s.mode==='bars'?'bars':'page']
 }
 function unpack(row){
  const [title,artist,bpm,capo,seconds,meter,text,uid,mode]=row
  if(!validId(uid)||typeof title!=='string'||typeof text!=='string'||!text.trim()||text.length>49000||title.length>400||
   ![bpm,capo,seconds,meter].every(v=>Number.isFinite(+v))||+bpm<20||+bpm>400||+capo<0||+capo>11||+seconds<1||+meter<1||+meter>16)return null
  const s={uid,title,artist:String(artist||'').slice(0,400),bpm:+bpm,baseCapo:String(+capo),sourceCapo:+capo,capo:+capo,seconds:+seconds,meter:+meter,text,body:text,format:'ChordPro/3',meta:{},mode:mode==='bars'?'bars':'page'}
  return s
 }
 async function req(url,method='GET',body){
  if(!online())throw Error(tr('Connect to Google Drive first.','יש להתחבר ל־Drive.'))
  const r=await fetch(url,{method,cache:'no-store',headers:{Authorization:'Bearer '+access,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(25000)})
  if(r.status===401){sessions.expire('band');access=''}else if(data&&(r.status===403||r.status===404)){sessions.forget('band');access=''}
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
 function operate(fn){
  if(busy)return
  busy=true;notice='';update()
  return Promise.resolve().then(fn).catch(e=>{notice=e.message;update();if(!modal.open&&!inBand&&!data)alert(notice)}).finally(()=>{busy=false;update()})
 }
 async function create(initial){
  const rows=[headers,...initial.map(s=>pack(s,crypto.randomUUID()))]
  if(rows.slice(1).some(r=>!unpack(r)))throw Error('Check missing chart details before sharing.')
  const grid=rows.map((r,j)=>({values:r.map(v=>({userEnteredValue:typeof v==='number'?{numberValue:v}:{stringValue:v},userEnteredFormat:{wrapStrategy:'CLIP',...(j?{}:{textFormat:{bold:true}})}}))}))
  const result=await req(api+'?fields=spreadsheetId','POST',{properties:{title:'Band Set'},sheets:[{properties:{title:'Songs',gridProperties:{frozenRowCount:1,columnCount:9,rowCount:Math.max(100,rows.length+5)}},data:[{rowData:grid}]}]})
  data={id:result.spreadsheetId,songs:rows.slice(1).map(unpack).filter(Boolean),queue:[],canEdit:true,owner:true}
  saveBand();show();await pull()
 }
 async function read(id){
  if(!validId(id))throw Error('Invalid spreadsheet ID')
  const info=await req(drive+id+'?fields=id,capabilities(canEdit,canShare),ownedByMe,trashed')
  if(info.trashed)throw Error(tr('This set is in the trash.','הקובץ בסל המחזור.'))
  const res=await req(api+'/'+id+'/values/Songs!A1:I?valueRenderOption=UNFORMATTED_VALUE')
  if(JSON.stringify(res.values?.[0])!==JSON.stringify(headers))throw Error(tr('Choose a Band Set created by Setlist.','בחרו קובץ להקה שנוצר בשירון.'))
  const rows=[],seen=new Set()
  for(const row of res.values.slice(1)){
   if(!row.length)continue
   const item=unpack(row)
   if(!item)throw Error(tr('Invalid song row in the shared sheet.','שורת שיר לא תקינה בקובץ.'))
   if(!seen.has(item.uid)){seen.add(item.uid);rows.push(item)}
  }
  return {id,songs:rows,queue:[],canEdit:!!info.capabilities?.canEdit,owner:!!info.ownedByMe}
 }
 async function join(id){
  if(data&&data.id!==id)throw Error(tr('Leave your current set first.','צאו מהסט הנוכחי קודם.'))
  if(data?.id===id){invited='';show();return pull()}
  data=await read(id);invited='';saveBand();show()
 }
 async function accept(){
  if(!invited)return pick()
  try{await join(invited)}
  catch(e){
   if(e.status!==403&&e.status!==404)throw e
   pick()
  }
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
    if(e.action===g.Action.CANCEL)open()
    if(e.action===g.Action.PICKED){
     const id=e.docs[0].id
     if(invited&&invited!==id){alert(tr('Choose the invited set.','בחרו את הסט מההזמנה.'));return open()}
     operate(()=>join(id))
    }
   }).build()
   picker.setVisible(true);modal.close()
  }).catch(()=>{pickerPromise=null;alert(tr('Could not open the file picker.','פתיחת בורר הקבצים נכשלה.'))})
 }
 async function pull(){
  if(!data||!online())return
  const local=data
  let cloud=await read(local.id)
  if(data!==local)return
  const pending=local.queue.filter(id=>!cloud.songs.some(s=>s.uid===id))
  if(pending.length&&cloud.canEdit){
   const rows=pending.map(id=>pack(local.songs.find(s=>s.uid===id),id))
   await req(api+'/'+local.id+'/values/Songs!A:I:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS','POST',{values:rows})
   cloud=await read(local.id)
  }
  if(data!==local)return
  const old=new Map(local.songs.map(s=>[s.uid,s]))
  local.queue=local.queue.filter(id=>!cloud.songs.some(s=>s.uid===id))
  const permissionsChanged=local.canEdit!==cloud.canEdit
  local.canEdit=cloud.canEdit;local.owner=cloud.owner
  if(song||modal.open&&!modal.querySelector('#bandState')){
   saveBand();notice=tr('Refresh on return','רענון בחזרה לסט');return
  }
  const next=cloud.songs.map(item=>{
   const prior=old.get(item.uid)
   if(prior)for(const k of ['size','capo','spell','shift','grips','speed'])if(prior[k]!=null)item[k]=prior[k]
   return item
  })
  for(const id of local.queue)if(old.has(id))next.push(old.get(id))
  const changed=JSON.stringify(next)!==JSON.stringify(local.songs)
  local.songs=next;saveBand()
  if(inBand){
   list=next
   if(changed||permissionsChanged)home()
   if(modal.open&&modal.querySelector('#bandState'))open()
  }
 }
 function later(ms=250){
  clearTimeout(timer)
  timer=setTimeout(()=>{if(busy)return later();if(data&&online())operate(pull)},ms)
 }
 function refresh(){
  if(!navigator.onLine){update();return}
  connect(()=>{if(busy)later();else{clearTimeout(timer);operate(pull)}})
 }
 function add(items){
  if(!items.length||!inBand||!data.canEdit)return
  try{
   const additions=items.map(s=>unpack(pack(s,crypto.randomUUID())))
   if(additions.some(v=>!v))throw Error(tr('Check chart length, title and tempo.','בדקו את אורך הדף, השם והקצב.'))
   const next={...data,songs:list.concat(additions),queue:data.queue.concat(additions.map(s=>s.uid))}
   localStorage.setItem(storage,JSON.stringify(next))
   data=next;list=next.songs
  }catch(e){alert(e.message);return}
  modal.close();home()
  $('#tracks').scrollTop=$('#tracks').scrollHeight
  refresh()
 }
 function save(){
  const before=new Set(data.songs.map(s=>s.uid))
  for(const s of list)if(!s.uid||!before.has(s.uid)){
   if(!s.uid)s.uid=crypto.randomUUID()
   if(!data.queue.includes(s.uid))data.queue.push(s.uid)
  }
  data.songs=list;saveBand()
  if(data.queue.length)later()
 }
 function addPrivate(){
  const available=personal.filter(s=>s.text&&!list.some(t=>t.title===s.title&&t.artist===s.artist))
  popup('<h2>'+tr('Add from my set','הוספה מהסט שלי')+'</h2>'+available.map((s,i)=>'<label class="check"><input type="checkbox" value="'+i+'">'+esc(s.title)+'</label>').join('')+(available.length?'<button class="primary" id="addSelected">'+tr('Add selected to band','הוספת השירים ללהקה')+'</button>':tr('All charts are already in this set.','כל השירים כבר בסט.')))
  if($('#addSelected'))$('#addSelected').onclick=()=>{
   add([...modal.querySelectorAll('input:checked')].map(e=>available[+e.value]))
  }
 }
 function open(){
  const t=tr
  const intro='<h2>'+t('Band set','סט להקה')+'</h2><p id="bandState">'+esc(status())+'</p>'
  if(!data){
   if(invited){
    popup('<h2>'+t('Open Band Set','פתיחת סט להקה')+'</h2><p>'+t('Sign in with the Google account that received the invitation. If Google asks you to choose a spreadsheet, select <b>Band Set</b>.','התחברו לחשבון Google שקיבל את ההזמנה. אם תתבקשו לבחור גיליון, בחרו <b>Band Set</b>.')+'</p><p id="bandState" role="status">'+esc(notice)+'</p><nav><button class="primary" id="pick">'+t('Open shared charts','פתיחת האקורדים המשותפים')+'</button></nav><small>'+t('My set is your separate private library.','הסט שלי הוא הספרייה האישית הנפרדת.')+'</small>')
    $('#pick').onclick=()=>connect(()=>operate(accept))
    return
   }
   popup(intro+'<p>'+t('Use a shared Google Sheet. Only invited accounts can view or add songs. Your private library stays separate.','גיליון Google משותף לחשבונות מוזמנים בלבד. הספרייה האישית נפרדת.')+'</p><nav><button id="pick" class="primary">'+t('Open shared set','פתיחת סט משותף')+'</button></nav>'+(invited?'':'<label class="check"><input type="checkbox" id="seed">'+t('Include my current charts','כולל השירים שלי')+'</label><nav><button id="createSet">'+t('Create Band Set','יצירת סט להקה')+'</button></nav>'))
   $('#pick').onclick=()=>connect(pick)
   if($('#createSet'))$('#createSet').onclick=()=>{
    const initial=$('#seed').checked?list.filter(s=>s.text):[]
    connect(()=>operate(()=>create(initial)))
   }
   return
  }
  popup(intro+'<p>'+data.songs.length+t(' songs · ',' שירים · ')+(data.owner?t('Owner','בעלים'):data.canEdit?t('Editor','עורך'):t('Viewer','צופה'))+(data.queue.length?' · '+data.queue.length+t(' pending',' בהמתנה'):'')+'</p><nav><button id="switchSet" class="primary">'+(inBand?t('My set','הסט שלי'):t('Open band set','פתיחת סט להקה'))+'</button><button id="refreshSet">'+(online()?t('Sync now','סנכרון כעת'):t('Connect & sync','חיבור וסנכרון'))+'</button></nav>'+
  (data.owner?'<p>'+t('Grant Editor or Viewer access in Google Sheets, then send the join link. The link alone grants no access.','העניקו הרשאת עריכה או צפייה בגיליון ושלחו קישור הצטרפות. הקישור לבדו לא מקנה גישה.')+'</p><div class="media"><a href="https://docs.google.com/spreadsheets/d/'+data.id+'/edit" target="_blank" rel="noreferrer">'+t('Manage access ↗','ניהול גישה ↗')+'</a><button id="joinLink">'+t('Copy join link','העתקת קישור')+'</button></div>':'')+
  '<p>'+t('Editors can add songs. Your font, transposition, capo and preferred shapes stay on this device.','עורכים יכולים להוסיף שירים. גופן, טרנספוזיציה, קאפו ואצבועים נשמרים במכשיר.')+'</p><button id="disconnectBand">'+t('Disconnect','ניתוק')+'</button> <button id="forget">'+t('Remove offline copy','מחיקת עותק מקומי')+'</button>')
  $('#switchSet').onclick=inBand?leave:()=>{show();if(online())later()}
  $('#refreshSet').onclick=refresh
  if($('#joinLink'))$('#joinLink').onclick=async()=>{
   const url=location.origin+location.pathname+'#join='+data.id
   try{await navigator.clipboard.writeText(url);$('#joinLink').textContent=t('Copied','הועתק')}catch{prompt(t('Copy link','העתקת קישור'),url)}
  }
  $('#disconnectBand').onclick=()=>{sessions.forget('band');access='';notice='';open();update()}
  $('#forget').onclick=()=>{
   if(busy||data.queue.length)return alert(t('Sync pending changes first.','סנכרנו שינויים קודם.'))
   if(confirm(t('Remove this band copy from this browser? The Drive file stays intact.','למחוק את העותק מהדפדפן? הקובץ ב־Drive יישמר.'))){
    modal.close();if(inBand)leave();data=null;sessions.forget('band');access='';localStorage.removeItem(storage);home()
   }
  }
 }
 function onHome(){
  if(!inBand){
   if(invited&&!data){$('#share').textContent=tr('Open invitation','פתיחת הזמנה')}
   else if(data){$('#share').textContent=tr('Open band set','פתיחת סט להקה');$('#share').onclick=()=>{show();if(online())later()}}
   return
  }
  $('#drive').hidden=true;$('#more').hidden=true
  $('h1').textContent=tr('Band set','סט להקה')
  $('.hero small').outerHTML='<button id="bandSub" aria-live="polite"></button>'
  $('#bandSub').onclick=refresh
  for(const el of document.querySelectorAll('.song[data-track] .tempo'))el.insertAdjacentHTML('beforeend','<small class="pending" hidden>'+tr('On device only','רק במכשיר')+'</small>')
  $('#share').textContent=tr('Band menu','תפריט להקה')
  $('.hero > button').hidden=!data.canEdit
  const b=$('.libraryActions button')
  b.textContent=tr('From my set','מהסט שלי');b.onclick=addPrivate;b.hidden=!data.canEdit
  if(!list.length)$('#tracks').textContent=tr('No songs yet.','אין עדיין שירים.')
  if(notice===tr('Refresh on return','רענון בחזרה לסט'))later()
  update()
 }
 function route(){
  const id=location.hash.startsWith('#join=')?location.hash.slice(6):!data&&localStorage.getItem(invitation)
  if(validId(id)){
   history.replaceState({},'',location.pathname)
   if(data?.id===id){show();if(online())later()}
   else if(!data){
    invited=id;localStorage.setItem(invitation,id);home();open()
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
   if(inBand||data.queue.length)later(0)
  }
  restore();setInterval(restore,45000)
  document.addEventListener('visibilitychange',restore)
  window.addEventListener('online',restore)
  window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#join='))route()})
  function resume(){
   update()
   if(data&&online()&&(inBand||data.queue.length)&&!document.hidden&&(!song||data.queue.length))later()
  }
  setInterval(()=>{if(!document.hidden&&!busy&&!modal.open)resume()},15000)
  window.addEventListener('pageshow',resume)
  window.addEventListener('focus',resume)
  window.addEventListener('offline',update)
  modal.addEventListener('close',()=>{if(notice===tr('Refresh on return','רענון בחזרה לסט'))resume()})
  window.addEventListener('online',resume)
  document.addEventListener('visibilitychange',resume)
 }
 return {active,add,save,open,home:onHome,init,canEdit:()=>!!data?.canEdit}
})()


