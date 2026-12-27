'use strict'
// The Worker seals Google's refresh token. The browser also wraps that ticket
// with a non-exportable key. Session tokens are never written to storage.
const sessions=(()=>{
 const base='https://setlist-drive-elazarg.eloquentfolio8.chatgpt.site', enc=new TextEncoder()
 const active={},jobs={},epochs={}
 const enabled=()=>location.origin==='https://elazarg.github.io'&&window.indexedDB&&crypto.subtle
 const scopes={band:'drive.file',private:'drive.appdata'}
 const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
 const nonce=()=>b64(crypto.getRandomValues(new Uint8Array(32)))
 const id=k=>'setlist-login-'+k
 function storage(k,action,val){
  return new Promise((ok,no)=>{
   const r=indexedDB.open('setlist-signin',1)
   r.onupgradeneeded=()=>r.result.createObjectStore('sessions')
   r.onerror=()=>no(r.error)
   r.onsuccess=()=>{
    const db=r.result,t=db.transaction('sessions',action==='get'?'readonly':'readwrite'),s=t.objectStore('sessions')
    const a=action==='put'?s.put(val,k):s[action](k)
    t.oncomplete=()=>{db.close();ok(a.result)}
    t.onabort=()=>{db.close();no(t.error)}
   }
  })
 }
 async function remember(k,ticket){
  const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const value=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(ticket))
  await storage(k,'put',{key,iv,value})
  localStorage.setItem(id(k),'1')
 }
 function forget(k){
  epochs[k]=(epochs[k]||0)+1
  delete active[k];localStorage.removeItem(id(k));storage(k,'delete').catch(()=>{})
 }
 async function post(path,body){
  const res=await fetch(base+'/'+path,{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(25000)})
  if(!res.ok)throw Object.assign(Error('Sign-in failed'),{status:res.status})
  return res.json()
 }
 function prepare(k,res){
  const {access_token,scope,expires_in}=res
  active[k]={expires:Date.now()+expires_in*1000-90000,access_token,scope}
  return {access_token,scope,expires_in}
 }
 const saved=k=>!!localStorage.getItem(id(k))
 async function restore(k){
  if(!enabled()||!saved(k)||!navigator.onLine)return
  if(jobs[k])return jobs[k]
  if(active[k]?.expires>Date.now())return
  const epoch=epochs[k]
  jobs[k]=(async()=>{
   try{
    const record=await storage(k,'get')
    if(!record){forget(k);return}
    const ticket=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:record.iv},record.key,record.value))
    const res=await post('renew',{kind:k,ticket})
    if(epoch!==epochs[k])return
    if(res.ticket)await remember(k,res.ticket)
    return prepare(k,res)
   }catch(e){if(epoch===epochs[k]&&[400,401,403].includes(e.status))forget(k)}
   finally{delete jobs[k]}
  })()
  return jobs[k]
 }
 function sign(k,onSuccess,fallback,onFail){
  if(!enabled())return fallback()
  const state=nonce(),verifier=nonce()
  const w=window.open('about:blank','_blank','popup,width=520,height=700')
  if(!w){onFail();alert(tr('Allow the Google sign-in popup and retry.','יש לאפשר חלון התחברות ולנסות שוב.'));return}
  const c='BroadcastChannel' in window?new BroadcastChannel('setlist-'+state):null
  let done=false
  function clean(){done=true;clearInterval(closed);window.removeEventListener('message',message);c?.close();clearTimeout(timer)}
  const closed=setInterval(()=>{if(w.closed&&!done){clearInterval(closed);setTimeout(()=>{if(!done){clean();onFail()}},1200)}},750)
  const timer=setTimeout(()=>{clean();onFail()},180000)
  async function take(packet){
   if(done||packet?.state!==state)return
   clean()
   if(!packet.code){onFail();return}
   try{
    const res=await post('exchange',{kind:k,code:packet.code,verifier})
    epochs[k]=(epochs[k]||0)+1
    try{await remember(k,res.ticket)}catch{alert('This browser could not remember the session. Connected for this visit.')}
    onSuccess(prepare(k,res))
   }catch{onFail();alert(tr('Could not save sign-in. Try again or use a single session.','שמירת החיבור נכשלה. נסו שוב או בחרו חיבור זמני.'))}
  }
  function message(e){if(e.origin===location.origin&&e.source===w)take(e.data)}
  window.addEventListener('message',message)
  if(c)c.onmessage=e=>take(e.data)
  crypto.subtle.digest('SHA-256',enc.encode(verifier)).then(hash=>{
   const params=new URLSearchParams({client_id:driveClientId,redirect_uri:location.origin+'/setlist/connected.html',response_type:'code',scope:'https://www.googleapis.com/auth/'+scopes[k],access_type:'offline',include_granted_scopes:'false',prompt:'consent select_account',state,code_challenge:b64(hash),code_challenge_method:'S256'})
   w.location.replace('https://accounts.google.com/o/oauth2/v2/auth?'+params)
  }).catch(()=>{clean();onFail()})
 }
 function choose(kind,ready,single,fail){
  if(!enabled())return single()
  const d=document.createElement('dialog')
  document.body.append(d)
  d.innerHTML='<h2>'+tr('Connect Google Drive','חיבור ל־Google Drive')+'</h2><p>'+tr('On a trusted device, Setlist can renew access for up to 90 days. Charts stay in Drive and your browser.','במכשיר אישי ניתן לחדש גישה עד 90 יום. הדפים נשארים בדרייב ובדפדפן.')+'</p><nav><button class="primary" id="remember">'+tr('Stay signed in','להישאר מחוברים')+'</button><button id="once">'+tr('Just this time','רק הפעם')+'</button><button id="cancelLogin">'+tr('Cancel','ביטול')+'</button></nav>'
  d.onclose=()=>d.remove()
  d.oncancel=fail
  d.querySelector('#remember').onclick=()=>{d.close();sign(kind,ready,single,fail)}
  d.querySelector('#once').onclick=()=>{d.close();forget(kind);single()}
  d.querySelector('#cancelLogin').onclick=()=>{d.close();fail()}
  d.showModal()
 }
 return {restore,choose,saved,forget,expire:k=>delete active[k]}
})()
