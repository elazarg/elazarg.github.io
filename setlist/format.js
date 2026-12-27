// Canonical chart body: inline ChordPro plus section comments and tab blocks.
// Preserve the input independently, including editorial notes and spacing.
const token = /\[([^\]\n]+)\]/g
const letterTab = /^\s*(?:[eEABGDabcdg][b#]?\s*)?[|:][-0-9xXhpb~/\\|]{3,}/
const headPattern = /^(?:(?:pre|post|instrumental)[ -]?)?(?:intro|verse|chorus|bridge|breakdown|break|refrain|interlude|hook|outro|ending|coda|instrumental|solo|riff|פזמון|בית|מעבר|פתיחה|סיום)(?:[ -]?(?:riff|\d+|[ivx]+|[א-ת]))?(?:\s*[x×]\s*\d+)?\s*:?$/i
const isChord=c=>!!parse(c)||/^N\.?C\.?$/i.test(c)
function rowChords(row){
 const parts=[...row.matchAll(/[^\s|:]+/g)]
 if(!parts.length)return null
 const hits=[]
 for(const m of parts){
  const c=m[0].replace(/^[([]|[)\]*,]$/g,'')
  if(isChord(c))hits.push({c,x:m.index})
  else if(!/^(?:[x×]\d+|\d+x|[-./%]+)$/i.test(c))return null
 }
 return hits.length?hits:null
}
function combine(top,lower){
 let result='',cursor=0
 for(const {c,x} of top){
  let end=Math.max(cursor,Math.min(x,lower.length))
  if(lower[end]===" "&&lower[end+1]&&x>0)end++
  result+=lower.slice(cursor,end)+'['+c+']';cursor=end
 }
 return (result+lower.slice(cursor)).trim()
}
function headerOf(line){
 const m=line.match(/^\[([^\]]+)\]\s*:?\s*$/)
 if(m&&!isChord(m[1]))return m[1]
 if(headPattern.test(line))return line.replace(/:$/,'')
}
function normalize(raw){
 let meta={},out=[],tab=false,explicit=false
 let lines=raw.replace(/\r\n?/g,'\n').replace(/[\u200b\u200e\u200f\ufeff]/g,'').replace(/\u00a0/g,' ').replace(/\t/g,'    ').replace(/\[(?:\/?(?:ch|tab))\]/gi,'').split('\n')
 const closeTab=()=>{if(tab)out.push('{end_of_tab}');tab=false}
 for(let i=0;i<lines.length;i++){
  let l=lines[i],v=l.trim()
  if(/^\{(?:sot|start_of_tab)\}$/i.test(v)){explicit=true;continue}
  if(/^\{(?:eot|end_of_tab)\}$/i.test(v)){explicit=false;closeTab();continue}
  if(explicit||letterTab.test(v)){
   if(!tab)out.push('{start_of_tab}')
   tab=true;out.push(l.trimEnd());continue
  }
  closeTab()
  if(!v||/^\s*(?:\d{1,2}[-./]\d{1,2}[-./]\d{2,4}.*ultimate-guitar|lyrics and music by |difficulty:|author:|last edit on|strumming pattern:|font size:)/i.test(v)||/^[-=*~_]{3,}$/.test(v)||/^(?:video lesson\b|https?:\/\/|www\.|page \d+\s*(?:of|\/)|\d+\s*\/\s*\d+$|.*\bchords by .*ultimate-guitar|.*@ ultimate-guitar|ultimate-guitar\.com|\|\s+\S+\s+(?:slide|hammer|pull|bend|vibrato|mute))/i.test(v))continue
  let m=v.match(/^\{?(t|title|artist|subtitle|st|key|tempo|bpm|time|capo|duration|tuning)\s*:\s*([^}]+)\}?$/i)
  if(m){let k=m[1].toLowerCase();meta[({t:'title',st:'artist',subtitle:'artist',bpm:'tempo'})[k]||k]=m[2].trim();continue}
  if(/^capo\s+\d+/i.test(v)){meta.capo=v.match(/\d+/)[0];continue}
  if(/^\{(?:eoc|eov|eob|end_of_\w+)\}$/i.test(v))continue
  let section=headerOf(v)
  m=v.match(/^\{(c|comment|section|soc|sov|sob|start_of_chorus|start_of_verse|start_of_bridge)(?::\s*([^}]+))?\}$/i)
  if(m)section=m[2]||(/chorus|soc/i.test(m[1])?'Chorus':/bridge|sob/i.test(m[1])?'Bridge':'Verse')
  if(section){out.push('{comment: '+section.trim().replace(/}/g,'')+'}');continue}
  if(/^\{(?:chorus|repeat_chorus)\}$/i.test(v)){
   let last=out.findLastIndex(val=>/^\{comment: (?:chorus|פזמון)\b/i.test(val))
   if(last>=0&&out.length<5000){let end=last+1;while(end<out.length&&!out[end].startsWith('{comment:'))end++;out.push(...out.slice(last,Math.min(last+100,end)));continue}
  }
  let top=rowChords(l),next=lines[i+1]||'',n=next.trim()
  if(top&&!v.includes('[')){
   if(!/[|:%*×]|\bx\d+/i.test(l)&&n&&!headerOf(n)&&!rowChords(next)&&!letterTab.test(n)&&!/^[{[]|^[-=*]{3}/.test(n)&&!/\[[^\]]+\]/.test(n)){
    out.push(combine(top,next));i++
   }else{
    out.push(l.replace(/[^\s|:]+/g,w=>{const c=w.replace(/^[([]|[)\]*,]$/g,'');return isChord(c)?w.replace(c,'['+c+']'):w}).trim().replace(/ +/g,' '))
   }
  }else out.push(v)
 }
 closeTab()
 return {body:out.join('\n'),meta}
}
function prepare(s,raw,initial=false){
 let {body,meta}=normalize(raw)
 if(!body.trim())throw Error('Empty chart')
 s.text=raw;s.body=body;s.format='ChordPro/1';s.meta=meta
 if(initial){
  let capo=parseInt(meta.capo,10)
  s.sourceCapo=capo>=0&&capo<=11?capo:0
  if(s.capo==null){s.capo=s.sourceCapo;if(!meta.capo&&!meta.tuning&&!body.includes('{start_of_tab}'))chooseCapo(s)}
  if(+meta.tempo>=20&&+meta.tempo<=400)s.bpm=+meta.tempo
  let meter=parseInt(meta.time,10)
  if(meter>0&&meter<=16)s.meter=meter
  let d=meta.duration?.match(/^(\d+):([0-5]\d)$/)
  if(d&&+d[1]*60+ +d[2])s.seconds=+d[1]*60+ +d[2]
 }
 return s
}
function migrate(){
 let dirty=false
 for(let s of list)if(s.text&&(!s.body||s.format!=='ChordPro/1')){
  try{prepare(s,s.text,true);dirty=true}catch{}
 }
 if(dirty)save()
}
function chartChords(s){
 return [...(s.body||'').replace(/\{start_of_tab\}[\s\S]*?\{end_of_tab\}/g,'').matchAll(token)].map(m=>parse(m[1])).filter(Boolean)
}
function lyricLine(l){
 let parts=[],pending='',str=''
 const flush=()=>{if(str||pending)parts.push({str,c:pending});str='';pending=''}
 let idx=0
 for(const m of l.matchAll(token)){
  if(!isChord(m[1]))continue
  str+=l.slice(idx,m.index);flush();pending=m[1];idx=m.index+m[0].length
 }
 str+=l.slice(idx);flush()
 let vocals=parts.some(p=>/[a-zA-Zא-ת]{2}/.test(p.str.replace(/N\.C\./g,'')))
 if(!vocals)return '<div class="changes">'+parts.map(p=>(p.c?chord(p.c):'')+esc(p.str)).join('')+'</div>'
 let rtl=/[א-ת]/.test(l)
 let has=parts.some(p=>p.c)
 return '<div class="vocal '+(has?'with':'')+'" dir="'+(rtl?'rtl':'ltr')+'">'+parts.map(p=>{
   const words=p.str.split(/(?<=\s)/u)
   return words.map((w,i)=>'<span class="unit">'+(i===0&&p.c?chord(p.c):'')+'<span>'+esc(w)+'</span></span>').join('')
 }).join('')+'</div>'
}
function page(){
 let lines=(song.body||song.text).split('\n'),html='',number=0
 for(let i=0;i<lines.length;i++){
  let l=lines[i],h=l.match(/^\{comment: (.+)\}$/)
  if(h&&lines[i+1]==='{start_of_tab}')l=lines[++i]
  if(l==='{start_of_tab}'){
   let a=[]
   while(++i<lines.length&&lines[i]!=='{end_of_tab}')a.push(lines[i])
   html+='<details class="riff"><summary>'+esc(h?.[1]||tr('Tab','טאב'))+' · TAB</summary><pre>'+esc(a.join('\n'))+'</pre></details>';continue
  }
  if(h){html+='<div class="part"><span>'+String(++number).padStart(2,'0')+'</span><b dir="auto">'+esc(h[1])+'</b></div>';continue}
  if(song.mode==='bars'&&l.includes('|'))html+='<div>'+l.split('|').filter(v=>v.trim()).map(v=>'<span class="bar">'+lyricLine(v.trim())+'</span>').join('')+'</div>'
  else html+=lyricLine(l)
 }
 return html
}
function exportSong(i){
 const s=list[i]
 let body=['{title: '+s.title+'}','{artist: '+s.artist+'}','{tempo: '+s.bpm+'}','{duration: '+fmt(s.seconds)+'}','{time: '+(s.meta?.time||s.meter+'/4')+'}','{capo: '+(s.sourceCapo||0)+'}',...['key','tuning'].filter(k=>s.meta?.[k]).map(k=>'{'+k+': '+s.meta[k]+'}'),'',s.body].join('\n')
 const a=document.createElement('a');a.download=s.title+'.cho';a.href=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
