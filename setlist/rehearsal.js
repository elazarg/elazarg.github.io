'use strict'
function noteRow(s){
 const row=guest.active()?['','',s.publicCue||'']:band.active()?band.row('Insights',s.uid):s.insights
 return metadata.columns.Insights.map((_,i)=>i===0?plans.trk(s):i===1?s.title:typeof row?.[i]==='string'?row[i]:'')
}
function recordingURL(value){
 try{
  const url=new URL(value)
  if(url.origin==='https://drive.google.com'&&!url.username&&!url.password&&url.pathname!=='/')return url.href
 }catch{}
 return ''
}
function visibilityNote(shared=band.active()){
 return shared?tr('Visible to everyone who can read the band spreadsheet, including anyone with its link if link sharing is on.','גלוי לכל מי שיכול לקרוא את הגיליון, כולל כל בעלי הקישור אם השיתוף פתוח.'):tr('Saved in your personal library.','נשמר בספרייה האישית.')
}
function cueHTML(s){
 const cue=noteRow(s)[2]
 return '<button type="button" class="shortCue" '+(cue?'':'hidden')+'><strong>TL;DR</strong><span dir="auto">'+esc(cue)+'</span></button>'
}
function attachTools(s,node,stage=false){
 const block=document.createElement('div')
 block.className='songNotes'
 block.innerHTML=cueHTML(s)+'<nav><button id="insights">'+tr('Insights','תובנות')+'</button><button id="takes">'+tr('Recordings','הקלטות')+'</button></nav>'
 if(stage){
  node.querySelector('#details').after(block.querySelector('.shortCue'))
  node.querySelector('.media').before(block)
 }else{
  node.querySelector('.media').before(block)
  const copy=document.createElement('button')
  copy.className='copyTitle'
  copy.textContent=tr('Copy song name','העתקת שם השיר')
  copy.onclick=async()=>{try{await navigator.clipboard.writeText(s.title);copy.textContent=tr('Copied','הועתק')}catch{prompt(tr('Copy song name','העתקת שם השיר'),s.title)}}
  node.append(copy)
 }
 const openNotes=()=>{if(stage)stop();insights(s)}
 if(guest.active()){
  const cue=node.querySelector('.shortCue')
  cue.onclick=()=>{cue.lastElementChild.hidden=!cue.lastElementChild.hidden;cue.setAttribute('aria-expanded',String(!cue.lastElementChild.hidden))}
  cue.setAttribute('aria-expanded','true')
 }else node.querySelector('.shortCue').onclick=openNotes
 node.querySelector('#insights').onclick=openNotes
 node.querySelector('#takes').onclick=()=>{if(stage)stop();takes.open(s)}
}
function refreshCue(s){
 if(song===s&&$('#panel .shortCue')){
  if(!hasPage(s))$('article').innerHTML=ideaPage()
  const cue=$('#panel .shortCue')
  cue.hidden=!noteRow(s)[2];cue.querySelector('span').textContent=noteRow(s)[2]
 }
}
function insights(s,editing=false){
 const row=noteRow(s)
 const fields=[[(band.active()?tr('TL;DR · Public','TL;DR · ציבורי'):'TL;DR'),160],[tr('Concert key','סולם מקורי'),60],[tr('Scales','סולמות'),1000],[tr('Improvisation','אלתור'),2500],[tr('Arrangement','עיבוד'),3000],[tr('Drive recording link','קישור להקלטה ב־Drive'),2000]]
 const link=recordingURL(row[7])
 const invalid=band.active()&&band.invalid('Insights')
 const personalView=instruments.insight(s)
 const empty=!personalView&&!row.slice(2).some(Boolean)
 const can=plans.can()&&!invalid
 const head='<h2>'+tr('Insights','תובנות')+'</h2><p class="subtitle" dir="auto">'+esc(s.title)+'</p>'+(s.shift?'<p class="inlineNote">'+tr('Written key · your shift is ','סולם המקור · השינוי שלך ')+esc(s.shift>0?'+'+s.shift:s.shift)+'</p>':'')
 if(invalid)return popup(head+'<p>Check the Insights headings and duplicate IDs in Sheets.</p>')
 if(!can||(!editing&&!empty)){
  popup(head+personalView+(empty?'<p>'+tr('No insights yet.','אין תובנות עדיין.')+'</p>':'')+fields.map(([label],i)=>{
   const value=row[i+2]
   if(!value)return ''
   return '<section class="readNote"><strong>'+label+'</strong>'+(i===5?(link?'<a href="'+esc(link)+'" target="_blank" rel="noreferrer">'+tr('Open recording ↗','פתיחת הקלטה ↗')+'</a>':'Check Drive URL'):'<p dir="auto">'+esc(value)+'</p>')+'</section>'
  }).join('')+(can?'<button class="primary" id="editInsights">'+tr('Edit insights','עריכת תובנות')+'</button>':''))
  if($('#editInsights'))$('#editInsights').onclick=()=>insights(s,true)
  return
 }
 popup(head+'<form class="stack" id="notesForm"><small>'+visibilityNote()+'</small>'+fields.map(([label,max],i)=>{
  const val=esc(row[i+2]),attrs=' dir="auto" maxlength="'+Math.max(max,row[i+2].length)+'" id="note'+(i+2)+'"'
  return '<label>'+label+(i===1||i===5?'<input'+attrs+' type="'+(i===5?'url':'text')+'" value="'+val+'">':'<textarea'+attrs+' rows="'+(i===0?2:3)+'">'+val+'</textarea>')+'</label>'
 }).join('')+'<small>'+tr('Use original concert pitch. Notes stay as written when transposing. A Drive link keeps its own permissions.','השתמשו בסולם המקורי. ההערות לא משתנות בטרנספוזיציה. הרשאות ההקלטה נקבעות ב־Drive.')+'</small><div class="stickyActions"><button class="primary">'+(band.active()?tr('Save to band','שמירה ללהקה'):tr('Save insights','שמירה'))+'</button></div></form>')
 $('#notesForm').onsubmit=e=>{
  e.preventDefault()
  const next=[...row.slice(0,2),...fields.map((_,i)=>$('#note'+(i+2)).value.trim())]
  if(next[7]&&!recordingURL(next[7]))return alert(tr('Use a https://drive.google.com/ file link.','נדרש קישור לקובץ ב־Google Drive.'))
  if(band.active()){
   if(!band.updateRow('Insights',next))return
  }else{s.insights=next;if(!hasPage(s))s.listed=true;save()}
  refreshCue(s);modal.close()
  if(!song)home()
 }
}
const faveIds=row=>new Set((row[4]||'').split(',').map(v=>v.trim()).filter(Boolean))
function groupPage(refresh=true){
 const view=$('#bandView')
 if(!view||view.hidden)return
 if(!band.id())return band.open(true)
 const y=view.scrollTop
 const can=band.canEdit(),people=band.rows('Members').filter(r=>r[0]&&r[1]&&r[5]!=='archived')
 const chosen=new Set(plans.members(true).ids||[])
 const memberError=band.invalid('Members')
 const accessLabel=tr('Band access & sync','גישה וסנכרון ללהקה')
 view.innerHTML='<div class="groupPage"><div class="groupTitle rosterHead tabHead"><h2>'+tr('Playing today','מנגנים היום')+'</h2><span id="playingCount" dir="ltr"></span>'+
  '<button id="memberSync">'+icon('refresh')+'<span></span></button><button id="access" title="'+accessLabel+'" aria-label="'+accessLabel+'">'+icon('access')+'</button></div>'+
  '<div id="members"></div>'+
  '<section class="matching"><div class="groupTitle">'+icon('heart')+'<h3>'+tr('Shared favorites','מועדפים משותפים')+'</h3></div><div id="matches"></div></section></div>'
 $('#memberSync').onclick=band.refresh
 band.membersOpen(refresh===true)
 $('#access').onclick=()=>band.open()
 const host=$('#members')
 if(memberError)host.textContent='Check the Members headings and IDs in Sheets.'
 else if(!people.length)host.innerHTML='<p>'+tr('Add a profile for each player, then choose their favorite songs.','הוסיפו פרופיל ומועדפים לכל חבר להקה.')+'</p>'
 function active(){return people.filter(r=>chosen.has(r[0]))}
 function remember(){
  const today=active().map(r=>r[1])
  localStorage.setItem(plans.rosterKey(true),JSON.stringify({names:people.map(r=>r[1]),ids:active().map(r=>r[0]),today}))
 }

 function match(){
  const selected=active(),favorites=selected.map(faveIds)
  const songs=selected.length?band.songs().filter(s=>favorites.every(set=>set.has(s.uid))):[]
  $('#playingCount').textContent=selected.length+' / '+people.length
  const target=$('#matches')
  const hint=!selected.length?(can?tr('Tap players to share today’s lineup and find songs everyone likes.','בחרו נגנים כדי לשתף את ההרכב ולמצוא שירים שכולם אוהבים.'):tr('Select players to compare favorites on this device.','בחרו נגנים להשוואת מועדפים במכשיר זה.')):!songs.length?tr('No shared favorites yet. Edit a profile to choose songs.','אין עדיין התאמה. ערכו את המועדפים בפרופיל.'):''
  target.innerHTML='<p>'+esc(hint||selected.map(r=>r[1]).join(' · '))+'</p>'+songs.map(s=>'<div class="match" dir="auto">'+esc(s.title)+'</div>').join('')+(can&&songs.length?'<button class="primary" id="useMatches">'+tr('Make setlist','יצירת רשימה')+' · '+songs.length+'</button>':'')
  if($('#useMatches'))$('#useMatches').onclick=()=>{
   remember()
   if(!band.active())band.show()
   showLibraryView('sets')
   plans.compose(null,null,songs.map(s=>s.uid))
  }
 }
 for(const r of people){
  const row=document.createElement('div')
  row.className='member'
  const initials=r[1].trim().split(/\s+/).slice(0,2).map(n=>[...n][0]).join('').toUpperCase()
  const detail=r[2]||r[3]
  row.innerHTML='<button class="memberPick" aria-pressed="'+chosen.has(r[0])+'"><i aria-hidden="true">'+esc(initials)+'</i><b dir="auto">'+esc(r[1])+'</b><small dir="auto">'+esc(detail)+'</small></button><button class="profile">'+icon('heart')+faveIds(r).size+' ›</button>'
  const pick=row.querySelector('.memberPick')
  const account=band.account(r[0])
  if(account){
   const name=pick.querySelector('b')
   if(account.me)name.textContent+=tr(' · You',' · אני')
   const badge=document.createElement('span')
   badge.className='accountLink'
   badge.textContent=' · '+account.role
   if(!account.me)name.append(badge)
  }
  pick.onclick=()=>{
   const playing=!chosen.has(r[0])
   if(can&&!band.updateRow('Members',[...r.slice(0,5),playing?'playing':'available']))return
   if(playing)chosen.add(r[0]);else chosen.delete(r[0])
   pick.setAttribute('aria-pressed',chosen.has(r[0]));remember();match()}
  row.lastChild.setAttribute('aria-label',tr('Profile for ','פרופיל ')+r[1])
  row.lastChild.onclick=()=>memberPage(r)
  host.append(row)
 }
 if(can&&!memberError){
  const add=document.createElement('button')
  add.id='addMember';add.innerHTML='<span>＋</span>'+tr('Add member','הוספת חבר')
  add.onclick=()=>memberPage()
  host.append(add)
 }
 match();view.scrollTop=y
}
function memberPage(person){
 const tracks=band.songs()
 function done(){modal.close();groupPage(false)}
 const row=person||[crypto.randomUUID(),'','','','','active'],liked=faveIds(row),can=band.canEdit()
 const labels=[tr('Display name','שם'),tr('Role','תפקיד'),tr('Instruments','כלים')]
 popup('<h2>'+tr('Band member','חבר להקה')+'</h2><form id="memberForm" class="stack"><small>'+visibilityNote(true)+'</small><fieldset class="stack" '+(can?'':'disabled')+'>'+labels.map((name,i)=>'<label>'+name+'<input id="member'+i+'" maxlength="120" dir="auto" value="'+esc(row[i+1])+'" '+(i?'':'required')+'></label>').join('')+
  '<h3>'+tr('Favorite songs','שירים אהובים')+'</h3><input type="search" id="filterFaves" placeholder="'+tr('Search songs','חיפוש שירים')+'"><div id="faves">'+tracks.map((s,i)=>'<label class="check"><input type="checkbox" value="'+i+'" '+(liked.has(s.uid)?'checked':'')+'><span dir="auto">'+esc(s.title)+'<small>'+esc(s.artist)+'</small></span></label>').join('')+'</div></fieldset>'+
  (person&&can?'<button type="button" id="archiveMember">'+tr('Archive profile','העברה לארכיון')+'</button>':'')+'<div class="stickyActions row"><button type="button" id="cancelMember">'+tr('Back','חזרה')+'</button>'+(can?'<button class="primary">'+tr('Save to band','שמירה ללהקה')+'</button>':'')+'</div></form>')
 const account=band.account(row[0])
 if(account){
  const label=document.createElement('strong')
  label.className='accountLink'
  label.textContent=(account.me?tr('Your Drive access','הגישה שלך ב־Drive'):tr('Drive access','גישה ב־Drive'))+' · '+account.role
  $('#memberForm').prepend(label)
 }
 $('#filterFaves').oninput=e=>{for(const l of $('#faves').children)l.hidden=!l.textContent.toLowerCase().includes(e.target.value.toLowerCase())}
 $('#cancelMember').onclick=done
 if($('#archiveMember'))$('#archiveMember').onclick=()=>{
  if(confirm(tr('Archive this profile? Drive access stays unchanged.','להעביר לארכיון? הרשאות הגישה יישמרו.'))&&band.updateRow('Members',[...row.slice(0,5),'archived']))done()
 }
 $('#memberForm').onsubmit=e=>{
  e.preventDefault()
  const fields=labels.map((_,i)=>$('#member'+i).value.trim())
  if(!fields[0])return
  const ids=[...document.querySelectorAll('#faves input:checked')].map(x=>tracks[+x.value].uid)
  if(band.updateRow('Members',[row[0],...fields,ids.join(','),row[5]||'active']))done()
 }
}
