'use strict'
// Audio is scoped to this origin in IndexedDB. Never serialize a Blob into a chart or sync queue.
const takes=(()=>{
 const trackKey=s=>(band.active()?band.id():'self')+'/'+plans.trk(s)
 let recording,urls=[],database
 function dispose(){
  for(const url of urls)URL.revokeObjectURL(url)
  urls=[]
 }
 function db(){
  if(!database)database=new Promise((resolve,reject)=>{
   const q=indexedDB.open('SetlistAudio',1)
   q.onupgradeneeded=()=>q.result.createObjectStore('takes',{keyPath:'id'}).createIndex('track','track')
   q.onsuccess=()=>resolve(q.result)
   q.onerror=()=>{database=null;reject(q.error)}
  })
  return database
 }
 async function store(mode,fn){
  const d=await db()
  return new Promise((resolve,reject)=>{
   const tx=d.transaction('takes',mode),q=fn(tx.objectStore('takes'))
   tx.oncomplete=()=>resolve(q.result)
   tx.onabort=tx.onerror=()=>reject(tx.error)
  })
 }
 function stop(){
  if(recording&&recording.recorder.state!=='inactive'){
   recording.recorder.stop()
   recording.stream.getTracks().forEach(t=>t.stop())
  }
 }
 async function add(track,name,blob){
  if(!blob.size)throw Error('Empty audio. Nothing saved.')
  await store('readwrite',o=>o.put({track,id:crypto.randomUUID(),name,blob,created:Date.now()}))
 }
 function download(blob,name){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob);a.download=name;a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }
 async function record(s,trigger){
  if(recording)return
  const track=trackKey(s)
  let stream
  trigger.disabled=true
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false})
   if(!trigger.isConnected||!modal.open||recording){stream.getTracks().forEach(t=>t.stop());return}
   const recorder=new MediaRecorder(stream),chunks=[]
   const pill=document.createElement('button')
   pill.className='recordingNow';pill.dir='ltr';pill.onclick=stop
   const start=Date.now(),tick=()=>pill.textContent='■  '+tr('Stop','עצירה')+'  '+fmt((Date.now()-start)/1000)
   let timer
   function release(){
    clearInterval(timer);pill.remove();recording=null
    stream.getTracks().forEach(t=>t.stop())
   }
   recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   recorder.onerror=()=>{release();alert(tr('Recording interrupted. Check the saved audio.','ההקלטה הופרעה. בדקו את השמע.'))}
   recorder.onstop=async()=>{
    release()
    const type=chunks[0]?.type||recorder.mimeType||'audio/webm'
    const blob=new Blob(chunks,{type})
    const file=s.title+' '+new Date(start).toISOString().slice(0,19).replaceAll(':','-')+'.'+(type.includes('mp4')?'m4a':type.includes('ogg')?'ogg':'webm')
    if(!blob.size)return alert(tr('No audio was captured.','לא הוקלט שמע.'))
    try{await add(track,file,blob)}
    catch{
     if(confirm(tr('Could not save to this browser. Download the audio now?','השמירה נכשלה. להוריד כעת?')))download(blob,file)
     return
    }
    if(song===s&&!running&&!modal.open)open(s)
   }
   recorder.start(1000);recording={recorder,stream}
   tick();timer=setInterval(tick,500)
   modal.close();$('#panel')?.close()
   if(song!==s){
    const index=list.indexOf(s)
    if(index<0){stop();return}
    if(hasPage(s))openSong(index)
    else{listTop=$('#tracks').scrollTop;history.pushState({},'','#stage');stage(index)}
   }
   document.body.append(pill)
  }catch(e){
   stream?.getTracks().forEach(t=>t.stop())
   alert(tr('Microphone unavailable. Check browser permission, or attach an audio file.','המיקרופון אינו זמין. בדקו הרשאות או צרפו קובץ.'))
  }finally{trigger.disabled=false}
 }
 async function open(s){
  dispose()
  const track=trackKey(s),link=recordingURL(noteRow(s)[7])
  popup('<h2>'+tr('Recordings','הקלטות')+'</h2><p dir="auto">'+esc(s.title)+'</p><div class="stack"><small>'+tr('Audio stays in this browser. Download a copy before clearing site data. Record with everyone’s permission. Leaving the song stops recording.','השמע נשמר בדפדפן זה. הורידו עותק לפני מחיקת נתונים. הקליטו בהסכמת כולם. יציאה מהשיר עוצרת הקלטה.')+'</small>'+
   '<input id="localAudio" type="file" hidden accept="audio/*,.wav,.mp3,.ogg,.webm,.m4a,.flac" multiple><nav><button id="attach">'+tr('Attach audio','צירוף שמע')+'</button>'+
   (window.MediaRecorder&&navigator.mediaDevices?.getUserMedia?'<button class="primary" id="record">'+(recording?tr('Stop recording','הפסקת הקלטה'):tr('● Record','● הקלטה'))+'</button>':'')+'</nav><div id="savedAudio"></div>'+
   (link?'<a rel="noreferrer" target="_blank" href="'+esc(link)+'">'+tr('Play on Drive ↗','נגינה ב־Drive ↗')+'</a>':'')+
   (plans.can()?'<button id="linkAudio">'+(link?tr('Edit Drive link','עריכת קישור'):tr('Link a Drive recording','קישור להקלטה ב־Drive'))+'</button>':'')+'</div>')
  modal.addEventListener('close',dispose,{once:true})
  const host=$('#savedAudio')
  if($('#linkAudio'))$('#linkAudio').onclick=()=>{dispose();insights(s,true);$('#note7').focus()}
  if($('#record'))$('#record').onclick=e=>{if(recording){modal.close();stop()}else record(s,e.target)}
  $('#attach').onclick=()=>$('#localAudio').click()
  $('#localAudio').onchange=async e=>{
   try{
    for(const file of e.target.files){
     if(!file.type.startsWith('audio/')&&!/\.(mp3|m4a|wav|flac|ogg|webm)$/i.test(file.name))throw Error()
     await add(track,file.name,file)
    }
   }catch{alert(tr('Check the audio format and free device space.','בדקו פורמט ומקום פנוי.'))}
   if(host.isConnected&&modal.open)open(s)
  }
  try{
   const rows=await store('readonly',o=>o.index('track').getAll(track))
   if(!host.isConnected||!modal.open)return
   for(const item of rows.sort((a,b)=>b.created-a.created)){
    const div=document.createElement('section')
    div.className='take'
    div.innerHTML='<b dir="auto">'+esc(item.name)+'</b><audio controls preload="metadata"></audio><nav><button>'+tr('Download','הורדה')+'</button><button>'+tr('Remove','הסרה')+'</button></nav>'
    const url=URL.createObjectURL(item.blob);urls.push(url)
    div.querySelector('audio').src=url
    div.querySelector('button').onclick=()=>download(item.blob,item.name)
    div.querySelector('button:last-child').onclick=async()=>{
     if(!confirm(tr('Delete this local recording?','למחוק את ההקלטה המקומית?')))return
     await store('readwrite',o=>o.delete(item.id));open(s)
    }
    host.append(div)
   }
  }catch{host.textContent=tr('This browser could not open local storage.','האחסון המקומי לא זמין.')}
 }
 window.addEventListener('pagehide',stop)
 return {open,stop}
})()
