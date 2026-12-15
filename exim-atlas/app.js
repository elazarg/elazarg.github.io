"use strict";
const $ = id => document.getElementById(id);
const entries=Object.entries, keys=Object.keys, vals=Object.values;
const esc = x => String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hex = x => '0x'+x, num = a => parseInt(a,16), fmt = n => n.toLocaleString('en-US');
const unique = list=>[...new Set(list)];
const own = (obj,k) => typeof k==='string' && Object.hasOwn(obj,k);
const originRefs = st=>unique(vals(st.origins).flatMap(o=>o.evidence));
const edgeRefs = t=>unique(vals(t.evidence).flat());
const names = {server:'Main SMTP server',smtp:'Successful SMTP exchange',greeting:'Greeting and TLS',chunking:'Chunk reader',batch:'Batch SMTP',closedown:'Shutdown reader',client:'Outbound SMTP / LMTP',replies:'Multiline replies',sync:'Pipelined recipients',callout:'Verification callouts',work:'Process and delivery',line:'Command line input',keywords:'Command recognizer',data:'SMTP DATA body',local_dot:'Local dot termination',local:'Local input',bdat_body:'BDAT normalization',dkim:'DKIM boundaries',address:'Address boundaries',config:'Configuration',priv:'Privilege bookkeeping'};
const icons={
 play:'M7 4 20 12 7 20Z', pause:'M7 5v14M17 5v14',reset:'M3 10a9 9 0 1 1 2 8M3 4v6h6', info:'M12 8h.01M12 12v4M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
 map:'M3 3h6v6H3zM15 15h6v6h-6zM9 6h6q3 0 3 3v6M6 9v6q0 3 3 3h6', code:'m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18',
 table:'M3 4h18v16H3zM3 9h18M3 14h18M10 9v11',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 minus:'M5 12h14', plus:'M5 12h14M12 5v14', fit:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', close:'m6 6 12 12M6 18 18 6',
 link:'M10 13a5 5 0 0 0 7 .5l3-3a5 5 0 0 0-7-7L11 6M14 11a5 5 0 0 0-7-.5l-3 3a5 5 0 0 0 7 7L13 18',
 trace:'M8 3v4m8-4v4M5 7h14v3a7 7 0 0 1-14 0ZM12 17v5',
 hello:'M4 4h16v13h-9l-6 4v-4H3V4zM8 9h8M8 13h5', list:'M5 5h14v14H5zM9 9h6m-6 4h6',
 inbox:'M3 12 6 4h12l3 8v7H3zM3 12h6l1 3h4l1-3h6', mail:'M2 5h20v14H2ZM3 6l9 7 9-7',
 user:'M5 20v-1a7 5 0 0 1 14 0v1M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 file:'M6 3h8l5 5v13H6zM14 3v6h5M9 13h7m-7 4h5', chunk:'m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',stop:'M8 8h8v8H8zM22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
 focus:'M4 4h16v16H4zM8 12h8M12 8v8',branch:'M6 5v14m0-6c0-4 12-1 12-8M4 3h4v4H4zM16 3h4v4h-4zM4 17h4v4H4z'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>';
const attr=(cmd,v='')=>' data-act="'+cmd+'" data-value="'+esc(v)+'"';
function btn(cmd,label,v='',css='',i='',hint=''){
 return '<button type="button" class="'+css+'"'+attr(cmd,v)+(hint?' aria-label="'+esc(hint)+'" title="'+esc(hint)+'"':'')+'>'+(i?icon(i):'')+esc(label)+'</button>';
}
const opts = (rows,cur) => rows.map(([v,t])=>'<option value="'+esc(v)+'"'+(v===cur?' selected':'')+'>'+esc(t)+'</option>').join('');
const select=(id,rows,cur,label,css='')=>'<select class="'+css+'" aria-label="'+esc(label)+'" data-choose="'+id+'">'+opts(rows,cur)+'</select>';
const titles={explore:'Explorer',index:'Binary index',method:'Extraction',proof:'Minimality',files:'Files'};
const route=(page,values={})=>'#'+page+(keys(values).length?'?'+new URLSearchParams(values):'');
const link=(page,values,label,css='')=>'<a href="'+esc(route(page,values))+'" class="'+css+'">'+esc(label)+'</a>';
const evidenceLink=(a,label=hex(a))=>link('index',{a},label,'mono');
const example=['connect','EHLO','MAIL','RCPT','DATA','body','dot','QUIT'];
const steps=traceOf(DB.machines.smtp,example);
const positions={'Connect':[127,75,'trace'],'Fresh-Idle':[433,75,'hello'],'Extended-Idle':[739,75,'inbox'],'Extended-Data':[127,252,'file'],'Extended-Rcpt':[433,252,'user'],'Extended-Mail':[739,252,'mail'],'Done':[127,429,'stop'],'Extended-Between':[433,429,'chunk'],'SecureFresh-Idle':[739,429,'lock']};
// Each hand-routed edge must correspond to one row of the successful inbound model.
const paths=[
 ['Connect','connect','M224 75H332',279,75],
 ['Fresh-Idle','EHLO','M530 75H638',585,75],
 ['Extended-Idle','MAIL','M739 111V212',739,164],
 ['Extended-Mail','RCPT','M642 252H534',587,252],
 ['Extended-Rcpt','DATA','M336 252H228',280,252],
 ['Extended-Data','body','M90 288V313Q90 327 105 327H149Q164 327 164 312V292',127,327],
 ['Extended-Data','dot','M127 216V162Q127 148 141 148H676Q692 148 692 132V115',269,148],
 ['Extended-Idle','QUIT','M836 75H855Q874 75 874 94V499Q874 518 855 518H146Q127 518 127 499V469',584,518],
 ['Extended-Rcpt','RCPT','M398 216V200Q398 182 416 182H450Q468 182 468 200V212',433,182],
 ['Extended-Rcpt','BDAT','M433 288V389',433,340],
 ['Extended-Mail','STARTTLS','M739 288V389',739,340],
 ['Extended-Between','QUIT','M336 429H228',280,429]
];
// The overview is a projection of the server table. Every drawn link is one actual event.
const serverPositions={
 Connect:[110,321,'trace'], Idle:[370,321,'inbox'], Mail:[630,321,'mail'], Rcpt:[890,321,'user'],
 FailedTLS:[110,180,'stop'], TLS:[370,180,'lock'], Discard:[630,180,'user'], Residual:[890,180,'reset'],
 TLSDiscard:[630,52,'lock'], Done:[110,464,'stop'], Data:[630,464,'file'], Overflow:[890,464,'list'],
 Chunk:[890,600,'chunk'],Between:[630,600,'inbox'],Last:[370,600,'chunk'],Recover:[110,600,'reset']
};
const serverPaths=[
 ['Connect','admit','M189 321H287',240,321],
 ['Connect','refuse','M110 353V428',110,392],
 ['Idle','MAIL','M449 321H547',500,321],
 ['Idle','EHLO','M329 289V265Q329 249 313 249H282Q266 249 266 265V291Q266 305 280 305H287',298,249],
 ['Idle','STARTTLS','M401 289V216',401,249],
 ['Idle','QUIT','M370 353V447Q370 464 353 464H193',278,464],
 ['TLS','hard failure','M337 148V129Q337 113 321 113H160Q145 113 145 129V144',242,113],
 ['FailedTLS','QUIT','M70 212V235Q70 251 54 251H26Q10 251 10 267V449Q10 464 25 464H27',42,251],
 ['Mail','RCPT','M709 321H807',760,321],
 ['Mail','RCPT discarded','M630 289V216',630,249],
 ['Discard','RSET','M709 180H807',760,180],
 ['Discard','STARTTLS','M630 148V88',630,116],
 ['TLSDiscard','hard failure','M551 52H128Q110 52 110 70V144',365,52],
 ['Rcpt','RCPT','M849 289V269Q849 251 867 251H913Q931 251 931 269V285',890,251],
 ['Rcpt','DATA','M853 353V376Q853 392 837 392H646Q630 392 630 408V428',735,392],
 ['Data','dot','M551 464H479Q461 464 461 446V384Q461 366 443 366H419Q408 366 408 358V357',461,414],
 ['Rcpt','DATA over limit','M911 353V428',911,392],
 ['Rcpt','BDAT','M969 321H1004Q1020 321 1020 337V584Q1020 600 1004 600H973',1020,518],
 ['Chunk','boundary','M811 600H713',762,600],
 ['Between','BDAT LAST','M551 600H453',502,600],
 ['Last','sync error','M330 568V552Q330 536 314 536H167Q151 536 151 552V564',242,536],
 ['Between','other','M630 632V657Q630 674 613 674H127Q110 674 110 657V636',370,674]
];
const routeDefs={
 message:['Delivery','admit','EHLO','MAIL','RCPT','DATA','dot','QUIT'],
 tls:['TLS upgrade','admit','EHLO','STARTTLS','success','EHLO','QUIT'],
 failed:['TLS failure','admit','EHLO','STARTTLS','hard failure','QUIT'],
 chunks:['BDAT','admit','EHLO','MAIL','RCPT','BDAT','boundary','BDAT LAST','boundary','QUIT'],
 recover:['Recovery','admit','EHLO','MAIL','RCPT','BDAT','boundary','other','RSET','QUIT'],
 discard:['Discard','admit','EHLO','MAIL','RCPT discarded','RSET','QUIT'],
 upgrade:['Discard TLS','admit','EHLO','MAIL','RCPT discarded','STARTTLS','hard failure','QUIT'],
 overflow:['Over limit','admit','EHLO','MAIL','RCPT','DATA over limit','RSET','QUIT'],
 multi:['Two recipients','admit','EHLO','MAIL','RCPT','RCPT','DATA','dot','QUIT'],
 sync:['Sync error','admit','EHLO','MAIL','RCPT','BDAT','boundary','BDAT LAST','sync error','RSET','QUIT'],
 refuse:['Refusal','refuse']
};
function traceOf(model,events){
 let s=model.initial;
 return events.map(e=>{const from=s;s=model.states[s].transitions[e].to;return [from,e]});
}
const serverRoutes=Object.fromEntries(entries(routeDefs).map(([k,[label,...events]])=>[k,traceOf(DB.machines.server,events)]));
const serverNotes={
 'Connect/admit':'Exim accepts the connection, sends its 220 greeting and starts reading commands.',
 'Idle/EHLO':'EHLO advertises extensions and clears the envelope. The server stays in Idle. The successful exchange model also remembers which greeting was used.',
 'Idle/MAIL':'Once the greeting and policy checks pass, Exim saves the sender. A rejected sender follows a different transition.',
 'Mail/RCPT':'Exim records the first accepted recipient. More accepted recipients keep the server in Rcpt.',
 'Rcpt/DATA':'A stored recipient lets the server check policy and send 354. It then reads the message body.',
 'Data/dot':'A line containing just a dot ends the message. If the connection stays open, the server can accept another message.',
 'Idle/QUIT':'Exim replies with 221 and leaves the command loop.',
 'Idle/STARTTLS':'Exim clears the envelope before it attempts the TLS handshake.',
 'Rcpt/BDAT':'Exim switches to a length-delimited reader and consumes the announced bytes.',
 'Mail/RCPT discarded':'Exim acknowledges the recipient but stores a discard flag instead of a recipient address.'
};
const stepNotes=[
 'The server accepts a connection and sends its 220 greeting.',
 'EHLO enables extensions, including CHUNKING and STARTTLS.',
 'MAIL supplies the sender and starts a new envelope.',
 'RCPT adds a recipient. At least one is required for this DATA path.',
 'The 354 reply invites the client to send the message body.',
 'The server reads content. Command words are ordinary message bytes here.',
 'A dot on its own line ends the message. The connection can carry another.',
 'The server replies with 221 and ends this session.'
];

let routeId,page,key,m,states,state,event,edge,anchor,view,params,scale=1,timer=null,step=-1,filter='',offset=0;
const lookup=new Map();
for(const [id,model] of entries(DB.machines)){
 for(const [s,r] of entries(model.states)){
   const add=(a,e)=>{if(!lookup.has(a))lookup.set(a,[]);lookup.get(a).push([id,s,e])};
   originRefs(r).forEach(a=>add(a,''));
   for(const [e,t] of entries(r.transitions))edgeRefs(t).forEach(a=>add(a,e));
 }
}
function goto(p,values={},stay=false){
 const url=route(p,values);
 if(stay)history.replaceState(null,'',url);else if(location.hash!==url)history.pushState(null,'',url);
 render(stay);
}
function inspect(s,e='',v=view,a='',replace=false){
 if(v==='example'&&(!own(positions,s)||e&&!paths.some(([n,k])=>n===s&&k===e)))v='focus';
 goto('explore',{m:key,s,e,v,a,...(v==='overview'?{r:routeId}:{})},replace);
}
function currentRefs(){return edge?edgeRefs(edge):originRefs(states[state])}
function init(){
 const [path,q]=location.hash.slice(1).split('?');
 params=Object.fromEntries(new URLSearchParams(q));
 page=own(titles,path)?path:'explore';
 key=own(DB.machines,params.m)?params.m:(page==='explore'&&params.v!=='example'?'server':'smtp');
 m=DB.machines[key];states=m.states;
 const first=!own(states,params.s);
 state=first?m.initial:params.s;
 event=first&&key==='smtp'?'connect':first&&key==='server'?'admit':own(states[state].transitions,params.e)?params.e:'';
 edge=event?states[state].transitions[event]:null;
 view=['focus','tree','grid','table','example','overview'].includes(params.v)?params.v:key==='server'?'overview':key==='smtp'?'example':'focus';
 if(view==='tree'&&edge&&JSON.stringify(states[edge.to].path)!==JSON.stringify([...states[state].path,event]))view='focus';
 if(view==='example'&&(key!=='smtp'||!own(positions,state)||event&&!paths.some(([s,e])=>s===state&&e===event)))view='focus';
 if(view==='overview'){
  const fits=id=>serverRoutes[id].some(([s,e])=>event?s===state&&e===event:s===state||states[s].transitions[e].to===state);
  if(key!=='server')view='focus';
  else{
   routeId=own(serverRoutes,params.r)&&fits(params.r)?params.r:keys(serverRoutes).find(fits);
   if(!routeId)view='focus';
  }
 }
 const refs=currentRefs();anchor=refs.includes(params.a)?params.a:refs[0];
}
function render(stay=false){
 const prev=page, old=$('stage'), rect=old?[old.scrollLeft,old.scrollTop]:[0,0];
 init();
 if(!stay){filter='';offset=0;scale=1}
 if($('modal').open)$('modal').close();
 document.title=(page==='explore'?names[key]:titles[page])+' · Exim State Atlas';
 for(const a of document.querySelectorAll('nav a')){
   a.classList.toggle('active',a.dataset.page===page);
   a.href=route(a.dataset.page,a.dataset.page==='proof'?{m:key}:{});
 }
 $('main').innerHTML=({explore:explorer,proof:proofPage,method:methodPage,index:indexPage,files:filesPage})[page]();
 if($('results'))refreshRows();
 if($('stage')){
   sizeDiagram();
   if(stay){$('stage').scrollLeft=rect[0];$('stage').scrollTop=rect[1]}
   else if($('diagram')&&view==='focus')$('stage').scrollTop=Math.max(0,($('stage').scrollHeight-$('stage').clientHeight)/2);
   if(!stay&&view==='tree')centerSelected();
 }
 if(page==='index'&&params.tab==='blocks')loadBlocks();
 if(prev!==page)window.scrollTo(0,0);
}
function selector(){
 return select('model',entries(names),key,'Choose one of 21 machines','model');
}
function serverHelp(){
 return ['smtp','server'].includes(key)?'<h3>Which SMTP model?</h3><p>'+link('explore',{m:'server'},'Main SMTP server')+' follows a connection through message handling, TLS, failures and recovery. Greeting and policy checks are supplied with the event. EHLO leaves an idle server in Idle.</p><p>'+link('explore',{m:'smtp'},'Successful SMTP exchange')+' remembers greetings and extensions. EHLO moves a fresh connection to Extended-Idle. The example follows eight steps through this 23-state model.</p>':'';
}
function scopeDialog(){
 $('dialogBody').innerHTML='<div class="row spread"><h2>'+esc(m.title)+'</h2>'+btn('close','','','square','close','Close')+'</div><p>'+esc(m.scope)+'</p>'+serverHelp()+'<h3>Reading this model</h3><p>Start at <b>'+esc(m.initial)+'</b>. A state summarizes the history that matters to this view. Each listed event produces an output and selects one next state. An absent event is outside the model.</p><p>Each address points to evidence in this build. State labels describe the interpretation of that evidence. An edge can span several calls.</p><div class="row wrap">'+link('proof',{m:key},'Compare states','button')+link('method',{},'Read the extraction','button')+'</div>';
 $('modal').showModal();
}
const mode=(v,t,i)=>btn('view',t,v,view===v?'selected':'',i);
function explorer(){
 const n=BIN.summary.machines[key],server=key==='server',smtp=key==='smtp';
 const first=server?mode('overview','Overview','map'):smtp?mode('example','Example','map'):'';
 const overview=server||smtp;
 const note=server?'Follow one incoming connection through delivery, TLS, errors and recovery.':
   smtp?'This model remembers the greeting and extensions. It assumes successful commands.':'';
 const switchLink=server?link('explore',{m:'smtp'},'Successful example','button primary'):link('explore',{m:'server'},'Main server','button');
 const hasGraph=!['grid','table'].includes(view);
 const toolbar='<div class="toolbar row spread"><div class="modes row">'+first+mode('focus','State','branch')+mode('tree','Paths','trace')+mode('grid','Matrix','grid')+mode('table','Table','table')+'</div>'+
  (hasGraph?'<div class="row compact zoom">'+btn('zoom','','-','square','minus','Zoom out')+btn('zoom','','fit','square','fit','Fit diagram')+btn('zoom','','+','square','plus','Zoom in')+'</div>':'')+'</div>';
 const info=view==='overview'?'<div class="overviewHint">All 16 states with selected transitions. Choose a state, then use <b>State</b> to see every event.</div>':'';
 return '<div class="heading explorerHeading"><div><h1>'+selector()+'</h1><div class="meta row wrap"><span>'+fmt(n.states)+' states</span><span>'+fmt(n.transitions)+' transitions</span>'+btn('scope','Model scope','','text','info')+'</div>'+(note?'<p>'+note+'</p>':'')+'</div><div class="row actions">'+switchLink+
  (overview?btn('copy','Copy link','','','link'):link('proof',{m:key,i:state},'Compare states','button primary'))+'</div></div>'+
  '<div class="workspace"><section class="panel workspaceGraph" id="graph">'+toolbar+info+(view==='example'?player():'')+
  (view==='grid'?matrix():view==='table'?tablePanel():compactGraph()+diagram())+
  '<div class="graphFoot row spread"><div class="row wrap legend">'+(view==='table'?'Select an event to see its instructions.':view==='grid'?'Blank cells have no transition.':'<span class="key current">Selected</span><span class="key target">Destination</span><span class="key other">Other state</span>')+'</div><a href="graphs/'+key+'.dot" download>Graphviz DOT</a></div></section>'+
  '<aside class="panel inspector" id="inspector">'+inspector()+'</aside></div>'+
  (view==='example'?traceBar():'')+stateDetails();
}
function stepIndex(){return steps.findIndex(([s,e])=>s===state&&e===event)}
function player(){
 const i=stepIndex(),playing=timer!==null;
 return '<div class="player"><div class="row spread"><strong>'+(i>=0?'Step '+(i+1)+' of '+steps.length:'Explore the example')+'</strong>'+
  '<div class="row compact">'+(i>0?btn('move','Previous',i-1):'<button disabled>Previous</button>')+btn('move',i===steps.length-1?'Restart':i<0?'Start':'Next',(i+1)%steps.length)+btn('play',playing?'Pause':'Play','','primary',playing?'pause':'play')+'</div></div>'+
  '<div class="progress" aria-hidden="true">'+steps.map((_,k)=>'<i class="'+(k<=i?'passed':'')+'"></i>').join('')+'</div></div>';
}
function compactNode(s,highlight=''){
 const pos=(key==='server'?serverPositions:positions)[s];
 return '<button class="compactNode '+highlight+'"'+attr('node',s)+'>'+icon(pos?.[2]||'map')+'<b>'+esc(s)+'</b><code>'+hex(originRefs(states[s])[0])+'</code></button>';
}
function codeLink(){return btn('code','View code','','text','code')}
function compactExample(){
 const i=stepIndex();
 const rows=steps.map(([s,e],j)=>[String(j),(j+1)+'. '+e+' · '+states[s].transitions[e].to]);
 const others=paths.filter(([s,e])=>!steps.some(([a,b])=>s===a&&e===b));
 others.forEach(([s,e],j)=>rows.push(['other'+j,e+' from '+s]));
 const current=i>=0?String(i):'other'+others.findIndex(([s,e])=>s===state&&e===event);
 const pick='<label class="choice">Jump to a step or branch'+select('jump',edge?rows:[['','Choose a step'],...rows],edge?current:'','Jump to a step or branch')+'</label>';
 const hint=i>=0?stepNotes[i]:vals(states[edge?.to||state].origins)[0].meaning;
 return '<div class="phoneStep"><div class="flowBackdrop">'+compactNode(state,'source')+
  (edge?'<div class="phoneEdge"><b>'+esc(event)+'</b><span>'+esc(edge.output)+'</span></div>'+compactNode(edge.to,'destination'):'')+
  '</div><div class="stepText"><p>'+esc(hint)+'</p><div class="row spread">'+codeLink()+btn('view','All events','focus','text')+'</div></div>'+pick+'</div>';
}
function compactOverview(){
 const track=serverRoutes[routeId];
 const item=(s,e)=>{
   const t=states[s].transitions[e],chosen=state===s&&e===event;
   return '<div class="routeEdge'+(chosen?' picked':'')+'"><button'+attr('path',JSON.stringify([s,e]))+'><b>'+esc(e)+'</b><span>'+esc(t.output)+'</span></button>'+(chosen?codeLink():'')+'</div>';
 };
 const node=(s,i)=>{
  const active=s===state&&(event?track[i]?.[1]===event:i===track.findIndex(([a])=>a===s)||s==='Done');
  const dest=i>0&&track[i-1][0]===state&&track[i-1][1]===event;
  return compactNode(s,active?'source':dest?'destination':'')+(active&&!event?'<div class="row spread nodeActions">'+btn('view',keys(states[s].transitions).length+' events','focus','text')+codeLink()+'</div>':'');
 };
 return '<div class="chooseRoute"><label class="choice">Server path'+select('route',entries(routeDefs).map(([id,[name]])=>[id,name]),routeId,'Server path')+'</label>'+
  '<label class="choice">Find a state'+select('state',keys(states).map(s=>[s,s]),state,'Find a server state')+'</label></div>'+
  '<p class="routeHint">Tap a state for its events or a transition for its code.</p><div class="phoneRoute flowBackdrop">'+track.map(([s,e],i)=>node(s,i)+item(s,e)).join('')+
  node(states[track.at(-1)[0]].transitions[track.at(-1)[1]].to,track.length)+'</div>';
}
function compactGraph(){
 let content='';
 if(view==='example')content=compactExample();
 else if(view==='overview')content=compactOverview();
 else if(view==='focus'){
  content='<div class="row spread focusBar">'+select('state',keys(states).map(s=>[s,s]),state,'Source state')+'<span>'+keys(states[state].transitions).length+' events</span></div>'+
   '<div class="phoneEvents">'+entries(states[state].transitions).map(([e,t])=>'<button class="phoneEvent '+(event===e?'picked':'')+'"'+attr('path',JSON.stringify([state,e]))+'><b>'+esc(e)+'</b><span>'+esc(t.output)+'</span><code>'+esc(t.to)+'</code></button>').join('')+
   (!keys(states[state].transitions).length?'<p>This state has no further events.</p>':'')+'</div>';
 }else{
  const children=new Map(keys(states).map(s=>[s,[]]));
  for(const [s,st] of entries(states)){
   if(!st.path.length)continue;
   const from=st.path.slice(0,-1).reduce((n,e)=>states[n].transitions[e].to,m.initial);
   children.get(from).push([st.path.at(-1),s]);
  }
  function branch(s,from,e,depth){
   return '<div class="treeRow" style="--depth:'+depth+'">'+(from?btn('path',e,JSON.stringify([from,e]),'text'):'<span>Start</span>')+btn('node',s,s,s===state?'primary':'')+'</div>'+children.get(s).map(([k,t])=>branch(t,s,k,depth+1)).join('');
  }
  content='<div class="focusBar">One shortest path from '+esc(m.initial)+' to each state. Choose a label for the evidence.</div><div class="treeList">'+branch(m.initial,'','',0)+'</div>';
 }
 return '<div class="phoneGraph">'+content+'</div>';
}
function traceBar(){
 return '<section class="panel strip traceStrip"><div class="row spread"><h2>Successful message</h2>'+btn('restart','Start over','','text','reset')+'</div><div class="steps">'+steps.map(([s,e],i)=>btn('exampleStep',e,i,(s===state&&e===event?'on ': '')+'traceStep')).join('')+'</div><p>Choose a step to inspect its instructions. The diagram also shows a few alternate paths. Use State or Table to see every event.</p></section>';
}
function stateDetails(){
 const st=states[state],labels=entries(st.origins);
 return '<section class="panel details"><div class="row spread wrap"><h2>State details</h2>'+select('state',keys(states).map(s=>[s,s]),state,'Inspect state')+'</div><div class="detailBody"><div>'+
 labels.map(([name,raw])=>'<h3>'+esc(name)+'</h3><p>'+esc(raw.meaning)+'</p><div class="row wrap">'+raw.evidence.map(a=>evidenceLink(a)).join('')+'</div>').join('')+
 '<h3>Shortest path from '+esc(m.initial)+'</h3>'+pathHTML(st.path)+
 '<p>'+link('proof',{m:key,i:state},'Distinguish this state from another')+'</p></div><div><h3>Enabled events</h3>'+eventList(state)+'</div></div></section>'+
 '<p class="scope"><b>'+esc(m.title)+'.</b> '+esc(m.scope)+'</p>';
}
function pathHTML(path){
 if(!path.length)return '<p>This is the initial state.</p>';
 let s=m.initial;
 return '<div class="steps">'+path.map(e=>{const item=btn('path',e,JSON.stringify([s,e]),'traceStep');s=states[s].transitions[e].to;return item}).join('')+'</div>';
}
function eventList(s){
 return entries(states[s].transitions).map(([e,t])=>'<button class="eventRow '+(s===state&&e===event?'on':'')+'"'+attr('path',JSON.stringify([s,e]))+'><b>'+esc(e)+'</b><span>'+esc(t.output)+'</span><code>'+esc(t.to)+'</code></button>').join('')||'<p>No further events in this model.</p>';
}

function svgNode(s,x,y,i,override){
 const wide=view!=='overview';
 const selected=s===state&&override===undefined, dest=override??(!selected&&edge&&s===edge.to);
 const ref=originRefs(states[s])[0], title=s+' · '+vals(states[s].origins).map(o=>o.meaning).join(' ');
 return '<g class="node '+(selected?'active':dest?'dest':'')+'" role="button" tabindex="0" aria-label="Inspect '+esc(s)+'"'+attr('node',s)+' transform="translate('+x+' '+y+')"><title>'+esc(title)+'</title>'+
 (wide?'<rect x="-97" y="-36" width="194" height="72" rx="12" class="nodeBox"/>':'<rect x="-79" y="-32" width="158" height="64" rx="11" class="nodeBox"/>')+
 '<g transform="translate('+(wide?0:15)+' 0)"><rect x="-85" y="-17" width="34" height="34" rx="9" class="nodeIcon"/>'+
 '<path transform="translate(-79,-11) scale(.92)" d="'+icons[i]+'"/><text x="-42" y="-3" class="nodeTitle" font-size="'+(s.length>=15?15:17)+'">'+esc(s)+'</text>'+
 '<text x="-42" y="18" class="nodeAddr">'+esc(hex(ref))+'</text></g></g>';
}
function svgEdge(s,e,d,x,y,label=e){
 const t=states[s].transitions[e], active=s===state&&e===event;
 const w=view==='overview'?Math.max(46,label.length*9.4+12):Math.max(50,label.length*9.3+19);
 return '<g role="button" tabindex="0" aria-label="'+esc([s,e,t.to].join(' / '))+'" class="edge '+(active?'active':'')+'"'+attr('path',JSON.stringify([s,e]))+'><title>'+esc(s+' → '+t.to+' · '+e+' / '+t.output)+'</title><path d="'+d+'" class="wire" marker-end="url(#'+(active?'blue':'grey')+')"/><path d="'+d+'" class="hit"/><g transform="translate('+x+' '+y+')"><rect x="'+(-w/2)+'" y="-14" width="'+w+'" height="28" rx="7"/><text text-anchor="middle" y="5">'+esc(label)+'</text></g></g>';
}
// Prefix closure of the stored breadth-first access paths gives a spanning tree.
function accessTree(){
 const children=new Map(keys(states).map(s=>[s,[]]));
 let maxLabel=0,depth=0,leaves=0,wires='',nodes='';
 for(const [dest,{path}] of entries(states)){
  if(!path.length)continue;
  const e=path.at(-1);
  const from=path.slice(0,-1).reduce((a,b)=>states[a].transitions[b].to,m.initial);
  children.get(from).push([e,dest]);
  maxLabel=Math.max(maxLabel,e.length);
  depth=Math.max(depth,path.length);
 }
 const spacing=279+maxLabel*9.5;
 function visit(s,level){
  const x=120+level*spacing;
  const next=children.get(s).map(([e,d])=>[e,visit(d,level+1)]);
  const y=next.length?(next[0][1]+next.at(-1)[1])/2:65+leaves++*106;
  for(const [e,cy] of next){
   const d='M'+(x+97)+' '+y+' C'+(x+136)+' '+y+' '+(x+113)+' '+cy+' '+(x+148)+' '+cy+' H'+(x+spacing-101);
   wires+=svgEdge(s,e,d,x+spacing/2+17,cy);
  }
  nodes+=svgNode(s,x,y,s===m.initial?'trace':!keys(states[s].transitions).length?'stop':'map');
  return y;
 }
 visit(m.initial,0);
 return {body:wires+nodes,W:240+spacing*depth,H:24+leaves*106};
}
function diagram(){
 let body='',W=900,H=556,extra='';
 if(view==='overview'){
  W=1060;H=712;
  for(const p of serverPaths)body+=svgEdge(...p);
  if(edge&&!serverPaths.some(([s,e])=>s===state&&e===event)){
   extra='<div class="focusBar">Selected event · '+esc(state)+' / '+esc(event)+' → '+esc(edge.to)+'. Use State for this connection.</div>';
  }
  for(const [s,[x,y,i]] of entries(serverPositions))body+=svgNode(s,x,y,i);
 }else if(view==='example'){
  for(const p of paths)body+=svgEdge(...p);
  for(const [s,[x,y,i]] of entries(positions))body+=svgNode(s,x,y,i);
 }else if(view==='tree'){
  ({body,W,H}=accessTree());
  extra='<div class="row focusBar spread wrap">'+select('state',keys(states).map(s=>[s,s]),state,'Find a state')+'<span>One shortest path to each state. Matrix includes every edge.</span></div>';
 }else{
  extra='<div class="row focusBar spread">'+select('state',keys(states).map(s=>[s,s]),state,'Source state')+'<span>'+keys(states[state].transitions).length+' outgoing events</span></div>';
  const ts=entries(states[state].transitions);
  if(edge)ts.splice(Math.floor(ts.length/2),0,...ts.splice(ts.findIndex(([e])=>e===event),1));
  H=Math.max(440,ts.length*96+40);
  const middle=H/2;
  const nodes=[];
  ts.forEach(([e,t],i)=>{
    const y=middle+(i-(ts.length-1)/2)*96;
    const label=e.length>39?e.substring(0,37)+'…':e;
    body+=svgEdge(state,e,'M217 '+middle+' C300 '+middle+' 262 '+y+' 330 '+y+' H679',471,y,label);
    nodes.push(svgNode(t.to,780,y,(t.to===state?'reset':!keys(states[t.to].transitions).length?'stop':'map'),e===event));
  });
  body+=nodes.join('')+svgNode(state,120,middle,'focus');
  if(!ts.length)body+='<text x="262" y="'+middle+'" fill="#51627a" font-size="19">Terminal state · no enabled events</text>';
 }
 return extra+'<div id="stage" class="stage '+view+'"><svg id="diagram" role="group" aria-label="Interactive '+esc(names[key])+' diagram" data-w="'+W+'" data-h="'+H+'" viewBox="0 0 '+W+' '+H+'"><defs>'+
 [['grey','#7a8aa5'],['blue','#2056ea']].map(([id,c])=>'<marker id="'+id+'" markerWidth="10" markerHeight="10" refX="6" refY="5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L10 5 L0 10Z" fill="'+c+'"/></marker>').join('')+
 '</defs>'+body+'</svg></div>';
}
function sizeDiagram(){
 const svg=$('diagram'),stage=$('stage');if(!svg)return;
 const W=Number(svg.dataset.w),H=Number(svg.dataset.h),fit=Math.min(stage.clientWidth/W,stage.clientHeight/H);
 const factor=scale===0?fit:scale*(view==='tree'?1:stage.clientWidth/W);
 svg.style.width=Math.round(W*factor)+'px';svg.style.height=Math.round(H*factor)+'px';
}
function centerSelected(){
 const stage=$('stage'),svg=$('diagram');if(!stage||!svg)return;
 const g=svg.querySelector('.edge.active text')||svg.querySelector('.node.active');if(!g)return;
 const box=g.getBoundingClientRect(), frame=stage.getBoundingClientRect();
 stage.scrollBy(box.left+box.width/2-frame.left-frame.width/2,box.top+box.height/2-frame.top-frame.height/2);
}
function matrix(){
 const labels=keys(states);
 return '<div class="matrixHelp">Rows are source states. Columns are destinations. Select a count to inspect the events.</div><div id="stage" class="gridStage"><table class="matrix"><thead><tr><th>From / To</th>'+
 labels.map(s=>'<th>'+esc(s)+'</th>').join('')+'</tr></thead><tbody>'+labels.map(s=>{
 const cells=new Map();
 for(const [e,t] of entries(states[s].transitions)){
 if(!cells.has(t.to))cells.set(t.to,[]);cells.get(t.to).push(e)}
 return '<tr><th>'+btn('node',s,s,'text')+'</th>'+labels.map(d=>{
 const events=cells.get(d);
 return events?'<td>'+btn('cell',events.length,JSON.stringify([s,d]),s===state&&edge&&d===edge.to?'cell hot':'cell','','From '+s+' to '+d+' · '+events.join(', '))+'</td>':'<td></td>';
 }).join('')+'</tr>'}).join('')+'</tbody></table></div>';
}
function tablePanel(){
 return '<div class="tablePanel">'+searchBar('Search events, states or addresses')+'<div id="stage" class="tableStage"><div id="results"></div></div></div>';
}
function cellDialog(s,d){
 $('dialogBody').innerHTML='<div class="row spread"><h2>'+esc(s)+' → '+esc(d)+'</h2>'+btn('close','','','square','close','Close')+'</div><p>Select a transition to view its binary evidence.</p>'+entries(states[s].transitions).filter(([,t])=>t.to===d).map(([e,t])=>'<button class="eventRow"'+attr('path',JSON.stringify([s,e]))+'><b>'+esc(e)+'</b><span>'+esc(t.output)+'</span><code>'+esc(t.to)+'</code></button>').join('');
 $('modal').showModal();
}
const notes={
 de494:'The code loads recipients_count and compares it with zero. A positive count takes the branch to 0xde68c. The successful path also passes the overflow and policy checks.',
 de834:'smtp_printf sends the 354 prompt. The preceding instructions load the reply text for the DATA path.',
 de89c:'The handler writes 3 as its setup result. At 0xe0090 it subtracts 2, so the caller sees +1 and enters the message reader.',
 '3e880':'handle_smtp_call invokes receive_msg. After the headers, the DATA path reaches read_message_data_smtp at 0xbc480.',
 de014:'receive_add_recipient stores an accepted recipient. Further accepted RCPT commands keep the count positive.',
 dd240:'The store records the sender address. A non-null sender enables the normal RCPT path, even for an empty reverse path.',
 dc3d8:'The EHLO extension builder writes zero to chunking_state. Zero means the receiver can accept a chunk.',
 db6f8:'EHLO sets bit 3 of fl[0]. The extension builder tests this bit before constructing the response.',
 d88d4:'The address calculation resolves to the 220 banner string. The ordinary path sends the greeting through smtp_printf.',
 d8d1c:'smtp_start_session sends the ordinary greeting. The model assumes the connection is admitted.',
 '3e868':'The session loop calls smtp_setup_msg. Envelope state is cleared when a new setup begins.',
 b788c:'This call writes a byte to the spool. Here one body event summarizes ordinary content before the terminating dot.',
 b7760:'At the beginning of a line a dot followed by LF terminates the message. The other accepting path also permits CR before LF.',
 bed20:'receive_msg loads the 250 success reply containing the message ID. A retained connection can begin another envelope.',
 df2e0:'The QUIT handler sends the closing reply. Setup returns zero to leave the session loop.',
 dd778:'This branch checks that a sender has been supplied. The model follows the path with a stored sender.',
 dc770:'The MAIL handler checks greeting policy. This example assumes a greeting is required and has succeeded.',
 de2a8:'The receiver tests the current CHUNKING word before it accepts a BDAT command.',
 d4868:'Between chunks, bdat_getc reads a restricted set of SMTP commands. Ordinary DATA content uses a different reader.',
 ded84:'This path checks whether STARTTLS was offered. A successful upgrade clears the greeting in this profile.'
};
function asm(a,raw=false){
 const [loc,sect,off,lines]=BIN.locations[a];
 return '<div class="asm"><div class="asmTitle row spread"><span>'+icon('code')+esc(loc)+'</span><span>'+esc(sect)+'</span></div><div class="listing" tabindex="0" aria-label="AArch64 disassembly">'+lines.map(p=>{
 const [bytes,desc]=BIN.code[p];
 const [ins,...comment]=desc.split('  → '), sp=ins.indexOf(' ');
 return '<div class="line '+(p===a?'hot':'')+'"><span class="addr">'+hex(p)+'</span>'+(raw?'<span class="bytes">'+esc(bytes)+'</span>':'')+
 '<span class="op">'+esc(sp<0?ins:ins.slice(0,sp))+'</span>'+esc(sp<0?'':ins.slice(sp+1))+(comment.length?'<span class="comment">  '+esc(comment.join('  → '))+'</span>':'')+'</div>';
 }).join('')+'</div><div class="asmFoot row spread"><span>'+esc(BIN.code[a][0])+'</span><span>'+(off?'File '+hex(off):'Zero-initialized')+'</span></div></div>';
}
function inspector(){
 const refs=currentRefs(),st=states[state],dest=edge?states[edge.to]:st;
 const short=vals(dest.origins).map(o=>o.meaning).join(' ');
 const explanation=key==='server'&&edge?serverNotes[state+'/'+event]||short:notes[anchor]&&edge&&key==='smtp'?notes[anchor]:short;
 return '<div class="row spread"><h2>'+icon('code')+'Binary evidence</h2>'+btn('graph','Back to graph','','text backGraph')+btn('copy','','','square copyAnchor','link','Copy evidence link')+'</div>'+
 '<div class="selects">'+select('state',keys(states).map(s=>[s,s]),state,'Source state')+select('event',[['','State origin'],...keys(st.transitions).map(e=>[e,e])],event,'Transition or state origin')+'</div>'+
 (edge?'<div class="outcome"><div><small>Destination</small>'+btn('node',edge.to,edge.to,'text mono')+'</div><div><small>Output</small><b>'+esc(edge.output)+'</b></div></div>':'<h3>'+esc(state)+' · state origin</h3>')+
 '<p class="explain">'+esc(explanation)+'</p>'+
 (view==='overview'&&keys(st.transitions).length?'<div class="openState">'+btn('view','All '+keys(st.transitions).length+' events from '+state,'focus','text','branch')+'</div>':'')+
 '<div class="row spread"><small>Evidence addresses</small><span class="muted">'+(refs.indexOf(anchor)+1)+' of '+refs.length+'</span></div>'+
 '<div class="anchors row wrap">'+refs.map(a=>btn('anchor',hex(a),a,a===anchor?'on':'')).join('')+'</div>'+
 asm(anchor)+
 '<div class="inspectFoot row spread wrap">'+evidenceLink(anchor,'View in binary index')+(edge?btn('follow','Follow transition','','subtle'):'')+'</div>';
}
function decodeInstruction(a){
 const [raw,line]=BIN.code[a], [asm,symbol]=line.split('  → '), [op,...args]=asm.split(' ');
 const target=args.at(-1), decoded=symbol?' ('+symbol+')':'';
 const condition={'b.gt':'signed greater than','b.ge':'signed greater than or equal','b.lt':'signed less than','b.le':'signed less than or equal','b.hi':'unsigned higher','b.ls':'unsigned lower or equal','b.lo':'unsigned lower','b.hs':'unsigned higher or same','b.eq':'equal','b.ne':'unequal'};
 if(BIN.locations[a][0]==='data')return raw==='BSS'?'The loader supplies zeroes for this location.':'The extractor reads the initialized value using the data section’s file offset.';
 if(own(condition,op))return 'Test the condition flags for '+condition[op]+'. If true, branch to '+target+'. Otherwise continue at 0x'+(num(a)+4).toString(16)+'.';
 if(op==='bl')return 'Call '+target+decoded+'. The next instruction is the return address.';
 if(op==='blr')return 'Call the address held in '+target+'. The selected callee depends on runtime data.';
 if(op==='b')return 'Jump directly to '+target+decoded+'.';
 if(op==='br')return 'Jump to the address in '+target+decoded+'.';
 if(op==='cmp')return 'Compare the operands and update the condition flags for subsequent branches.';
 if(op==='adrp')return 'Compute a page address relative to the current instruction. A following add or load can select a value on that page.';
 if(/^ldr/.test(op))return 'Read memory into '+args[0].replace(',','')+decoded+'.';
 if(/^str/.test(op))return 'Write the value from '+args[0].replace(',','')+' to the memory operand.';
 if(op==='mov')return 'Set '+args[0].replace(',','')+' to '+target+'.';
 if(op==='ret')return 'Return control to the caller.';
 return 'The disassembly gives the operation and operands. Read nearby instructions to identify the data being tested or changed.';
}
function heading(title,desc,action=''){
 return '<div class="heading"><div><h1>'+esc(title)+'</h1><p>'+esc(desc)+'</p></div>'+action+'</div>';
}
function searchBar(text){
 return '<input id="filter" type="search" value="'+esc(filter)+'" placeholder="'+esc(text)+'" aria-label="'+esc(text)+'">';
}
const tabs={sites:'Evidence',switches:'Jump tables',blocks:'Control flow'};
function currentTab(){return own(tabs,params.tab)?params.tab:'sites'}
function selectedSite(){return own(BIN.locations,params.a)?params.a:'de494'}
function blockLink(a){return link('index',{tab:'blocks',a},hex(a),'mono')}
function indexPage(){
 const tab=currentTab(),a=selectedSite(),uses=lookup.get(a)||[], l=BIN.locations[a], hasCode=l[0]!=='data';
 if(tab==='blocks'&&/^[a-f0-9]{5,6}$/.test(params.a||''))filter=hex(params.a);
 const desc={sites:'Search 954 locations by address, instruction or symbol',switches:'Search 556 entries by label, routine or address',blocks:'Search 64,953 blocks by symbol, class or 0x address'};
 const tabsHTML='<div class="modes row">'+entries(tabs).map(([v,name])=>link('index',{tab:v},name,tab===v?'selected':'')).join('')+'</div>';
 const detail='<div class="panel infoPanel"><div class="row spread"><h2 class="mono">'+hex(a)+'</h2>'+btn('copy','Copy link','','text','link')+'</div><p>'+esc(notes[a]||BIN.code[a][1])+'</p>'+asm(a,true)+
 '<p><b>'+ (hasCode?'Instruction effect':'Data mapping')+'</b> · '+esc(decodeInstruction(a))+'</p><p class="caption">The highlighted row is the cited location. Bytes are in file order.'+(hasCode?' The window shows adjacent instructions, which can cross a branch boundary.':' For a record the byte field shows its first four bytes when file-backed.')+'</p>'+
 (hasCode?link('index',{tab:'blocks',a},'Inspect containing block','button'):'')+
 '<h3>'+fmt(uses.length)+' references in the models</h3><div class="references">'+uses.map(([id,s,e])=>link('explore',{m:id,s,e,a,v:'focus'},names[id]+' · '+s+(e?' / '+e:' · origin'))).join('')+(uses.length?'':'This address supplies additional context for the extraction.')+'</div></div>';
 return heading('Binary index','All addresses use virtual addresses before PIE relocation.',tabsHTML)+
 '<div class="'+(tab==='blocks'?'':'indexLayout')+'"><section class="panel indexList">'+searchBar(desc[tab])+
 (tab==='blocks'?'<p>Each row shows an inclusive block range. Follow a successor to locate the next block. Conditional exits list fall-through first, then the taken branch. Calls show the continuation if the callee returns. A class groups blocks with the same observable control behavior.</p>':'')+
 '<div id="results"></div></section>'+(tab==='blocks'?'':detail)+'</div>';
}
let requested=false;
function loadBlocks(){
 if(typeof BLOCKS!=='undefined'||requested)return;
 requested=true;
 const sc=document.createElement('script');sc.src='blocks.js';
 sc.onload=()=>{if(page==='index'&&currentTab()==='blocks')refreshRows()};
 sc.onerror=()=>{requested=false;if(page==='index'&&currentTab()==='blocks')$('results').innerHTML='<p>Could not load the block index. <a href="blocks.tsv.gz" download>Download the compressed table</a>.</p>'};
 document.head.append(sc);
}
function dataTable(headers,rows){
 return '<div class="scroll"><table><thead><tr>'+headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function refreshRows(){
 const q=filter.trim().toLowerCase().replace(/^0x/,'');
 const finds=(...ss)=>!q||ss.join(' ').toLowerCase().includes(q);
 const tab=page==='explore'?'events':currentTab();
 let rows,heads,format;
 if(tab==='events'){
  heads=['From','Event','Output','To'];
  rows=[];
  for(const [s,r] of entries(states))for(const [e,t] of entries(r.transitions))if(finds(s,e,t.to,t.output,...edgeRefs(t)))rows.push([s,e,t]);
  format=([s,e,t])=>[btn('node',s,s,'text mono'),btn('path',e,JSON.stringify([s,e]),s===state&&event===e?'subtle':'text'),esc(t.output),btn('node',t.to,t.to,'text mono')];
 }else if(tab==='sites'){
  heads=['Address','Symbol and instruction','Uses'];
  rows=keys(DB.evidence).filter(a=>finds(a,...DB.evidence[a])).sort((a,b)=>num(a)-num(b));
  format=a=>[btn('site',hex(a),a,a===selectedSite()?'subtle mono':'text mono'),'<strong>'+esc(DB.evidence[a][0])+'</strong><br><code>'+esc(DB.evidence[a][1])+'</code>',(lookup.get(a)||[]).length];
 }else if(tab==='switches'){
  heads=['Branch','Index','Table entry','Target'];
  rows=BIN.switches.filter(r=>finds(...vals(r)));
  format=r=>['<b>'+esc(r.symbol)+'</b><br>'+btn('site',hex(r.branch),r.branch,'text mono'),esc(r.index+' '+r.label),hex(r.entry)+'<br>'+esc(r.displacement_words)+' words',btn('site',hex(r.target),r.target,'text mono')];
 }else{
  if(typeof BLOCKS==='undefined'){$('results').innerHTML='<p>Loading the control-flow index…</p>';return}
  heads=['First and last instruction','Symbol','Class','Exit','Successors'];
  const exact=/^[a-f0-9]{5,6}$/.test(q)&&/^0x/i.test(filter.trim());
  rows=BLOCKS.filter(r=>exact?num(r[0])<=num(q)&&num(q)<=num(r[1]):/^class \d+$/.test(q)?r[3]===q.slice(6):finds(...r));
  format=([a,z,name,c,op,next])=>[hex(a)+' – '+hex(z),esc(name),btn('class',c,c,'text mono'),'<code>'+esc(op)+'</code>',next?next.split(',').map(blockLink).join(' '):'Stop'];
 }
 const limit=tab==='events'?12:20;
 if(offset>=rows.length)offset=0;
 const pager='<div class="pager row spread"><span>'+(rows.length?fmt(offset+1)+'–'+fmt(Math.min(offset+limit,rows.length))+' of '+fmt(rows.length):'No matching rows')+'</span><div class="row compact">'+(offset?btn('page','Previous',Math.max(0,offset-limit)):'')+(offset+limit<rows.length?btn('page','Next',offset+limit):'')+'</div></div>';
 $('results').innerHTML=pager+dataTable(heads,rows.slice(offset,offset+limit).map(format));
}
function proofPage(){
 const labels=keys(states);
 const i=own(states,params.i)?params.i:key==='smtp'?'Basic-Idle':m.initial;
 const j=own(states,params.j)&&params.j!==i?params.j:key==='smtp'&&i!=='BasicC-Idle'?'BasicC-Idle':labels.find(s=>s!==i);
 const seq=m.witnesses.find(([a,b])=>a===i&&b===j||a===j&&b===i)[2];
 let a=i,b=j;
 function cell(s,e){
   const t=states[s].transitions[e];
   if(!t)return '<span class="disabled">Outside the model</span>';
   return link('explore',{m:key,s,e,v:'focus'},t.output)+'<br><code>'+esc(t.to)+'</code>';
 }
 const rows=seq.map(e=>{
   const r=['<b>'+esc(e)+'</b>',cell(a,e),cell(b,e)];
   a=states[a].transitions[e]?.to;b=states[b].transitions[e]?.to;return r;
 });
 const max=labels.length;
 return heading('Minimality','Compare two states using the shortest sequence that separates them.',selector())+
 '<div class="indexLayout proof"><section class="panel infoPanel"><h2>Distinguishing sequence</h2><div class="selects">'+
 select('i',labels.map(s=>[s,s]),i,'First state')+select('j',labels.filter(s=>s!==i).map(s=>[s,s]),j,'Second state')+
 '</div><p>Read each row as the same event applied on both sides. The final row is the first difference. Select an output to see its code.</p>'+
 dataTable(['Event',i,j],rows)+'<p class="caption">Each cell shows the observed output above the next state. A missing transition is a distinct observation.</p>'+
 (key==='smtp'&&i==='Basic-Idle'&&j==='BasicC-Idle'?'<h3>Why can only one side use BDAT?</h3><p>HELO clears the STARTTLS offer and skips the EHLO extension builder. It leaves an earlier CHUNKING offer in effect. The handler checks the saved word at '+evidenceLink('de2a8')+'. Only BasicC remembers that offer.</p>':'')+
 '<h3>Reach '+esc(i)+'</h3>'+pathHTML(states[i].path)+'<h3>Reach '+esc(j)+'</h3>'+pathHTML(states[j].path)+'</section>'+
 '<section class="panel infoPanel"><h2>Partition refinement</h2><p>Group states by enabled events and outputs. Split a group whenever identical events lead to different groups. Stop when the partition is stable.</p>'+
 m.refinement.map((n,r)=>'<div class="barRow"><span>'+(r===0?'Initial':r===m.refinement.length-1?'Stable':'Pass '+r)+'</span><div><i style="width:'+n/max*100+'%"></i></div><b>'+n+'</b></div>').join('')+
 '<h3>'+fmt(m.witnesses.length)+' pairs checked</h3><p>Every retained state is reachable. All '+max+' × '+(max-1)+' ÷ 2 pairs have a distinguishing sequence. This establishes minimality for the selected observations.</p><p>'+esc(m.scope)+'</p>'+link('explore',{m:key,s:i,v:'focus'},'Explore this state','button')+'</section></div>'+
 '<section class="panel infoPanel strip"><h2>When states do merge</h2><p>The BDAT byte reader rewrites scanner value 0 to 1 at '+evidenceLink('b7aec')+' and '+evidenceLink('b7af0')+' before processing the same byte. The BOL and Text origins give the same spool output on all continuations and share one retained state.</p>'+link('explore',{m:'bdat_body',s:'BOL',v:'focus'},'Inspect both origins','button')+'</section>';
}

function methodPage(){
 const r=BIN.commands.find(c=>c.id===params.cmd)||BIN.commands.find(c=>c.id==='2');
 const jump=BIN.switches.find(x=>x.branch==='db144'&&x.index===r.id);
 const section=BIN.sections.find(([name])=>name===params.section)||BIN.sections.find(([name])=>name==='.text');
 const stages=[['de494','Test the count','A positive recipient count takes the branch. The discard path has a separate guard.'],['de834','Send the reply','After policy checks, smtp_printf sends 354 and invites the message body.'],['de89c','Set the return value','Setup stores 3. Subtracting 2 at 0xe0090 produces +1.'],['3e880','Change readers','The caller enters receive_msg. A command word in the body is now content.']];
 const commandMap=[['Command record',hex(r.record),r.keyword.toUpperCase()],['Signed ID','offset +12',r.id],['Jump word',hex(jump.entry),jump.displacement_words],['Target',hex(r.target),BIN.code[r.target][1].split('  → ')[0]]];
 return heading('From binary to machine','A reproducible static analysis of one unstripped AArch64 Exim build.',link('files',{},'Data and scripts','button'))+
 '<article class="method"><section><h2>Identify the image</h2><p>The extractor checks the SHA-256 digest before reading the ELF section and symbol tables. LLVM decodes every four-byte instruction slot, including zero-filled padding. The analysis never runs Exim.</p><code class="digest">'+DB.sha256+'</code>'+
 '<div class="row spread wrap"><h3>Allocated sections</h3>'+select('section',BIN.sections.map(([n])=>[n,n]),section[0],'Select ELF section')+'</div>'+
 '<div class="sectionbar">'+BIN.sections.map(([n,va,size])=>'<button title="'+esc(n)+' · '+fmt(size)+' bytes" aria-label="'+esc(n)+'" class="'+(section[0]===n?'marked':'')+'" style="flex:'+size+' 1 3px"'+attr('section',n)+'></button>').join('')+'</div>'+
 '<div class="measure">'+[['Section',section[0]],['Virtual start',hex(section[1])],['File offset',section[3]==='—'?'No bytes':hex(section[3])],['Size in bytes',fmt(section[2])]].map(([t,v])=>'<div><small>'+t+'</small><b>'+v+'</b></div>').join('')+'</div>'+
 '<p class="caption">Sections appear in address order. Widths reflect size with a minimum for tiny sections. Gaps are hidden. In .text the virtual address equals the file offset. For .data add the distance from the virtual start to the section’s file offset. The loader initializes .bss to zero.</p></section>'+
 '<section><h2>Decode command dispatch</h2><p>smtp_read_command walks 24-byte records starting at 0x1a6b78. It compares the keyword case-insensitively at '+evidenceLink('d5760')+' and returns a signed halfword at '+evidenceLink('d5a10')+'. Select a record to follow its ID through the switch.</p>'+
 select('cmd',BIN.commands.map(c=>[c.id,c.keyword.toUpperCase()]),r.id,'Command record')+
 '<div class="flow">'+commandMap.map(([l,n,v])=>'<div><small>'+l+'</small><code>'+esc(n)+'</code><b>'+esc(v)+'</b></div>').join('')+'</div>'+
 '<code class="formula">entry = 0x15ea9c + 4 × '+r.id+' = '+hex(jump.entry)+'<br>target = 0xdb148 + 4 × '+jump.displacement_words+' = '+hex(r.target)+'</code>'+
 '<p>'+(!Number(r.length)?'The internal tls_auth record has zero length. The scanner skips it. The arithmetic here shows only its table mapping. ':'')+'The bounds check at '+evidenceLink('db128')+' admits IDs 0 through 23. The dispatch at '+evidenceLink('db144')+' branches to '+evidenceLink(r.target)+'. Each entry holds a signed displacement in words.</p>'+
 asm('db144',true)+'<p>'+link('index',{tab:'switches'},'Explore all 556 entries across 13 jump tables')+'</p></section>'+
 '<section><h2>Interpret one transition</h2><p>In the successful inbound model, Extended-Rcpt means a clear EHLO session with a sender and at least one stored recipient. DATA changes the reader and produces a 354 reply. These four locations explain that edge.</p>'+
 '<div class="chain">'+stages.map(([a,h,t])=>'<div><div>'+evidenceLink(a)+'<code>'+esc(BIN.code[a][1])+'</code></div><div><b>'+h+'</b><p>'+t+'</p></div></div>').join('')+'</div>'+
 '<p>These addresses are evidence across multiple basic blocks and calls. The event, the state name and the choice to group those instructions into one step are human interpretations recorded in models.py.</p>'+link('explore',{m:'smtp',s:'Extended-Rcpt',e:'DATA'},'Open the DATA transition','button primary')+'</section>'+
 '<section><h2>Define the observations</h2><p>The successful inbound profile requires a greeting, ordinary stored recipients and successful policy checks. EHLO advertises CHUNKING and offers STARTTLS before encryption. Successful TLS clears the greeting. The full deployment configuration was unavailable.</p>'+
 dataTable(['Session condition','Phases','States'],[['Entry and completion','Connect, Done',2],['Needs a greeting','Clear or secure idle',2],['HELO before CHUNKING','Idle, Mail, Rcpt, Data',4],['Extended, BasicC or Secure','Each has the same four phases plus Between',15]])+
 '<p>The result is 23 states. The '+link('explore',{m:'server'},'16-state receiver')+' supplies greeting and policy decisions as event inputs and includes failure paths. A discarded recipient sets a local flag at '+evidenceLink('de0f4')+' that the next DATA test checks separately from the count. Recovery and overflow therefore need separate treatment.</p>'+
 '<p>The '+link('explore',{m:'client'},'19-state outbound model')+' follows logical exchanges. Several commands can already be on the wire before the first reply is read. The '+link('explore',{m:'replies'},'multiline reader')+' and '+link('explore',{m:'sync'},'recipient result bits')+' expose finer details.</p>'+
 '<p>Other machines use quite different inputs. The '+link('explore',{m:'config'},'configuration reader')+' stores as many as ten parent conditions. The current rightmost digit selects among passing lines, waiting for a match and skipping the remainder. A matrix at '+evidenceLink('1a4928')+' supplies updates. The stack and current condition together give 122 reachable states including termination.</p></section>'+
 '<section><h2>Check the model</h2><p>Each view is a partial deterministic Mealy machine. An enabled event selects exactly one output and one successor. A state captures the information needed to predict future observations. A missing event marks the boundary of that view.</p>'+
 '<p>The extractor checks reachability and refines groups of states until their future outputs agree. A separate search finds distinguishing sequences for every surviving pair. The tests replay all 10,376 witnesses and check 2,560 reader, state and byte combinations with a small AArch64 interpreter. The reader checks assume successful spool writes and no size failures.</p>'+
 link('proof',{m:'smtp'},'Replay a minimality check','button')+'</section>'+
 '<section><h2>Inspect the whole executable</h2><div class="flow">'+[['Instruction slots','274,623'],['Basic blocks','64,953'],['Exit groups','2,194'],['Stable classes','40,256']].map(([t,n])=>'<div><small>'+t+'</small><b>'+n+'</b></div>').join('')+'</div>'+
 '<p>Each block can serve as a starting point. The structural model observes exits, orders conditional successors by fall-through then taken, and follows a call’s continuation if the call returns. It stops at returns, unresolved indirect jumps and undefined instructions. The 11,210 zero padding words share a class.</p>'+
 '<p>The index includes unreachable blocks. It hides arithmetic, memory updates and callee internals. Branch feasibility, configured policy, external libraries and scheduling remain outside the model. The 21 semantic views overlap, so their counts cannot be added to obtain a unique minimal machine for Exim.</p>'+
 link('index',{tab:'blocks',a:'de494'},'Inspect the recipient-count block','button')+'</section>'+
 '<section><h2>Reproduce the extraction</h2><p>Unpack the research files and place the matching executable beside extract.py as exim. Use Python 3.10 or later and an AArch64-capable llvm-objdump. The original run used LLVM 19.</p>'+
 '<pre>sha256sum exim\npython3 -B extract.py --out reproduced\npython3 -B -m unittest -v\npython3 -B extract.py --at de494\npython3 -B extract.py --dot smtp &gt; smtp.dot\npython3 -B extract.py --routine parse_test &gt; parse_test.dot</pre>'+
 '<a href="exim-fsm.zip" download class="button primary">Download research files</a></section></article>';
}
function filesPage(){
 const files=[['machines.json','States, transitions, origins, access paths and all distinguishing sequences'],['summary.json','Extraction counts and partition histories'],['commands.tsv','Command records and handler targets'],['switches.tsv','All jump table entries'],['evidence.tsv','Instruction and data addresses'],['blocks.tsv.gz','Original block ranges and exits'],['classes.tsv.gz','Minimized structural transitions']];
 return heading('Research files','Use the dataset offline or regenerate the models from the same executable.')+
 '<section class="panel infoPanel"><h2>Complete extraction</h2><p>The archive contains the Python extractor, models, tests, guide, Markdown tables, offline viewer and control-flow index. Supply your own matching Exim executable to rerun the extraction.</p><a class="button primary" href="exim-fsm.zip" download>Download ZIP · 1.2 MB</a><p class="caption">SHA-256 of the analyzed executable</p><code class="digest">'+DB.sha256+'</code>'+
 '<h3>Individual datasets</h3>'+dataTable(['File','Contents'],files.map(([f,t])=>['<a href="'+f+'" download>'+f+'</a>',t]))+'</section>'+
 '<section class="panel infoPanel strip"><h2>All 21 models</h2><p>The views overlap. Select a model to explore it or download its complete Graphviz diagram.</p>'+
 dataTable(['View','States','Transitions','Witnesses','Graph'],entries(DB.machines).map(([k,model])=>{
 const n=BIN.summary.machines[k];return [link('explore',{m:k},['server','smtp'].includes(k)?names[k]:model.title),n.states,fmt(n.transitions),fmt(n.witnesses),'<a href="graphs/'+k+'.dot" download>'+k+'.dot</a>']}))+'</section>';
}
function stop(){if(timer!==null){clearTimeout(timer);timer=null}}
function playStep(){
 step++;
 if(step>=steps.length){stop();step=-1;render(true);return}
 timer=setTimeout(playStep,3000);
 inspect(...steps[step],'example','',true);
 centerSelected();
}
async function copyURL(el){
 try{await navigator.clipboard.writeText(location.href);el.textContent='Copied';setTimeout(()=>{if(el.isConnected)render(true)},1600)}
 catch{ $('dialogBody').innerHTML='<div class="row spread"><h2>Link to this view</h2>'+btn('close','','','square','close','Close')+'</div><input id="copyURL" readonly value="'+esc(location.href)+'">';
 $('modal').showModal();$('copyURL').select()}
}
function showGraph(){ $('graph')?.scrollIntoView({block:'start'}) }
function backToGraph(){
 const active=document.querySelector('.phoneRoute .picked,.phoneRoute .source,.phoneEvent.picked,.treeRow .primary');
 if(active&&active.getClientRects().length)active.scrollIntoView({block:'center'});
 else showGraph();
}
function reveal(){if(innerWidth<980)$('inspector')?.scrollIntoView({block:'start'})}
function overviewTap(el){return view==='overview'&&el.closest?.('.phoneRoute')}
function showStep(i){inspect(...steps[i],'example','',true)}
function goToRoute(id){
 const [s,e]=serverRoutes[id][0];
 goto('explore',{m:'server',v:'overview',s,e,r:id});
}
function jumpStep(v){
 if(v.startsWith('other')){
  const others=paths.filter(([s,e])=>!steps.some(([a,b])=>s===a&&e===b));
  const [s,e]=others[Number(v.slice(5))];inspect(s,e,'example','',true);
 }else showStep(+v);
}
function action(el){
 const cmd=el.dataset.act,v=el.dataset.value;
 if(cmd==='play'){
  if(timer!==null){stop();render(true)}
  else{
   step=stepIndex();
   if(step<0||step===steps.length-1){step=-1;playStep()}
   else{timer=setTimeout(playStep,3000);render(true)}
  }
  return;
 }
 if(!['zoom','copy'].includes(cmd)){stop();step=-1}
 switch(cmd){
 case 'close':$('modal').close();break;
 case 'move':showStep(+v);break;
 case 'code':render(true);$('inspector').scrollIntoView({block:'start'});break;
 case 'graph':backToGraph();break;
 case 'scope':scopeDialog();break;
 case 'copy':copyURL(el);break;
 case 'view':
  if(v==='example')goto('explore',{m:'smtp'});
  else if(v==='overview'||v==='tree')inspect(state,'',v);
  else inspect(state,event,v,anchor);
  if(el.closest?.('.inspector,.phoneGraph'))showGraph();
  break;
 case 'zoom':scale=v==='fit'?0:Math.min(3,Math.max(.5,(scale||1)*(v==='+'?1.2:1/1.2)));sizeDiagram();centerSelected();break;
 case 'cell':cellDialog(...JSON.parse(v));break;
 case 'node':{
  const keep=overviewTap(el);
  inspect(v,'',view,'',view==='grid'||view==='table'||keep);
  if(!keep)reveal();break;
 }
 case 'anchor':inspect(state,event,view,v,true);break;
 case 'follow':inspect(edge.to,'',view==='example'||view==='overview'?view:'focus');if(innerWidth<980)backToGraph();break;
 case 'path':{
  const [s,e]=JSON.parse(v);
  if(page==='proof'||el.classList.contains('traceStep')){inspect(s,e,'focus');window.scrollTo(0,0)}
  else{
   const keep=overviewTap(el);
   inspect(s,e,view,'',view==='grid'||view==='table'||keep);
   if(!keep)reveal();
  }
  break;
 }
 case 'restart':showStep(0);showGraph();break;
 case 'exampleStep':showStep(+v);showGraph();break;
 case 'site':goto('index',{tab:currentTab(),a:v},true);if(innerWidth<980)document.querySelector('.indexLayout .infoPanel')?.scrollIntoView();break;
 case 'section':goto('method',{...params,section:v},true);break;
 case 'page':offset=+v;refreshRows();if($('stage'))$('stage').scrollTop=0;break;
 case 'class':$('filter').value=filter='class '+v;offset=0;refreshRows();break;
 }
}
document.addEventListener('click',ev=>{
 const el=ev.target.closest('[data-act]');if(el){action(el);return}
 const a=ev.target.closest('a');
 if(a&&a.hash&&!ev.metaKey&&!ev.ctrlKey&&!ev.shiftKey){stop();step=-1;if(a.hash.startsWith('#explore'))window.scrollTo(0,0);if(a.hash===location.hash){ev.preventDefault();render();window.scrollTo(0,0)}}
});
document.addEventListener('keydown',ev=>{
 const el=ev.target.closest('g[data-act]');
 if(el&&['Enter',' '].includes(ev.key)){ev.preventDefault();action(el)}
});
document.addEventListener('change',ev=>{
 const c=ev.target.dataset.choose,v=ev.target.value;if(!c)return;stop();step=-1;
 if(c==='model')goto(page,{m:v});
 if(c==='route')goToRoute(v);
 if(c==='jump'){jumpStep(v);showGraph()}
 if(c==='state'){
  inspect(v);
  if(ev.target.closest?.('.chooseRoute'))document.querySelector('.phoneRoute .source')?.scrollIntoView({block:'center'});
 }
 if(c==='event')inspect(state,v);
 if(['i','j','cmd','section'].includes(c))goto(page,{...params,[c]:v},true);
});
document.addEventListener('input',ev=>{
 if(ev.target.id==='filter'){filter=ev.target.value;offset=0;refreshRows();if($('stage'))$('stage').scrollTop=0}
});
window.addEventListener('hashchange',()=>{stop();step=-1;render()});
window.addEventListener('resize',sizeDiagram);
render();
