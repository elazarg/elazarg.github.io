'use strict'
// Public charts use the same stage and setlist chooser, with isolated local preferences.
const guest=(()=>{
 const target='e263aa7354c0cba8ba9e845a8f579d2bfe8671483879ec62e5cf55ec90970c97'
 let active=false,personal,sets=[],last='',request=false
 const endpoint='https://setlist-drive-elazarg.eloquentfolio8.chatgpt.site/catalog'
 let published='',publishing=false
 async function publish(id,token,version){
  if(!version||published===version||publishing||!token)return
  publishing=true
  try{
   if(!await matches(id))return
   const res=await fetch(endpoint,{method:'POST',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body:JSON.stringify({token}),signal:AbortSignal.timeout(20000)})
   if(res.ok)published=version
  }catch{}finally{publishing=false}
 }
 const cache='setlist-public-v1'
 async function matches(id){
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id))
  return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')===target
 }
 const storageKey=s=>'setlist-public-view/'+s.uid
 function save(){
  if(!song)return
  const {shift,spell,personalCapo,capo,fit,minSize,grips}=song
  try{localStorage.setItem(storageKey(song),JSON.stringify({shift,spell,personalCapo,capo,fit,minSize,grips}))}catch{}
 }
 function display(catalog){
  const tracks=catalog.rows.map(band.unpack).filter(Boolean)
  if(tracks.length!==catalog.rows.length)throw Error('Invalid song list')
  for(const s of tracks){
   if(typeof catalog.cues?.[s.uid]==='string')s.publicCue=catalog.cues[s.uid]
   try{
    const prefs=JSON.parse(localStorage.getItem(storageKey(s))||'{}')
    for(const k of ['shift','spell','fit','minSize','grips'])if(prefs[k]!=null)s[k]=prefs[k]
    if(prefs.personalCapo)Object.assign(s,{personalCapo:true,capo:prefs.capo})
   }catch{}
  }
  const ids=new Set(tracks.map(t=>t.uid))
  sets=catalog.sets.map(p=>({id:p.id,name:p.name,songs:p.songs.filter(id=>ids.has(id)),lineup:[]}))
  list=tracks
 }
 async function refresh(){
  if(!active||song||request||document.hidden||!navigator.onLine)return
  request=true
  try{
   const res=await fetch(endpoint,{cache:'no-store',credentials:'omit'})
   if(!res.ok)throw Error()
   const catalog=await res.json()
   const raw=JSON.stringify(catalog)
   if(!active||song||raw===last||list.length&&($('dialog[open]')||!$('#songFilter')?.hidden))return
   display(catalog);last=raw;home()
   try{localStorage.setItem(cache,raw)}catch{}
  }catch{if(active&&!list.length&&$('#tracks'))$('#tracks').textContent=tr('Connect to load the songs.','יש להתחבר לרשת לטעינת השירים.')}
  finally{request=false}
 }
 function start(){
  if(band.id())return false
  driveSync.load()
  personal=list;active=true;list=[]
  try{last=localStorage.getItem(cache)||'';if(last)display(JSON.parse(last))}catch{last=''}
  home()
  refresh()
  window.addEventListener('online',refresh)
  document.addEventListener('visibilitychange',refresh)
  setInterval(refresh,60000)
  return true
 }
 function leave(){
  if(!active)return
  active=false;list=personal;personal=null
  driveSync.init()
 }
 function decorate(){
  $('#drive').hidden=true
  $('#bandConfig').hidden=true
  const login=$('#share')
  login.textContent=tr('Sign in','כניסה')
  login.setAttribute('aria-label',tr('Member sign in','כניסת חברי להקה'))
  login.title=login.getAttribute('aria-label')
  login.onclick=band.login
  login.classList.add('login')
  if(!plans.active())$('.hero small:not(.collectionName)').textContent=list.length+' '+tr('songs','שירים')
  if(!list.length)$('#tracks').textContent=last?tr('No songs yet.','אין שירים עדיין.'):tr('Loading songs…','טוען שירים…')
 }
 return {start,leave,save,publish,decorate,matches,active:()=>active,plans:()=>sets}
})()
