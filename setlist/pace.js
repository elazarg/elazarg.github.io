'use strict'
// One shared policy for background reads. Explicit sync and writes bypass it.
function syncPace(minSeconds=15){
 let last=0,due=0,delay=minSeconds,failures=0
 function finish(changed=false,failed=false){
  const now=Date.now()
  if(failed){
   delay=Math.min(300,10*2**Math.min(failures++,5))
  }else{
   if(changed||!last||failures)delay=minSeconds
   else delay=Math.min(300,delay*2)
   failures=0
  }
  last=now;due=now+delay*1000
 }
 function ready(wake=false){
  const now=Date.now()
  return !document.hidden&&navigator.onLine&&(now>=due||wake&&!failures&&now-last>=minSeconds*1000)
 }
 function listen(attempt){
  const wake=()=>{if(ready(true))attempt()}
  const touch=e=>{
   if(song||e.target.closest?.('#memberSync,#bandSub,#refreshSet,#runDrive'))return
   if(Date.now()-last>=30000)wake()
  }
  for(const event of ['focus','pageshow','online'])window.addEventListener(event,wake)
  document.addEventListener('visibilitychange',wake)
  for(const event of ['pointerdown','keydown'])document.addEventListener(event,touch,{passive:true})
  window.addEventListener('popstate',()=>setTimeout(wake,0))
  setInterval(()=>{if(ready())attempt()},5000)
 }
 return {finish,ready,listen}
}
