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
// A printed column is approximate. Only infer word anchors for two-line
// charts. Explicit inline ChordPro placement passes through unchanged.
function combine(top,lower){
 const text=lower.trimEnd(),words=[...text.matchAll(/\S+/gu)]
 let result='',cursor=0
 for(const {c,x} of top){
  let pos=Math.min(x,text.length)
  const hit=words.find(w=>w.index+w[0].length>x)
  const w=hit||words.at(-1)
  if(w&&(hit||x-text.length<=4)){
   pos=w.index
   // Retain inner cues on common compound-word boundaries.
   const prefix=w[0].match(/^(super|under|over|after|never|every|some|any|ever|fore|out|down|heart|night|sun|moon)(?=[a-z]{3})/i)
   if(prefix&&Math.abs(x-pos-prefix[0].length)<=2&&hit)pos+=prefix[0].length
   if(result&&pos<=cursor)pos=Math.min(x,text.length)
  }
  pos=Math.max(cursor,pos)
  result+=text.slice(cursor,pos)+'['+c+']'
  cursor=pos
 }
 return (result+text.slice(cursor)).trim()
}
function headerOf(line){
 const change=line.match(/^\[([^\]]+)\]\s*\((key change[^)]*)\)$/i)
 if(change)return change[1]+' · '+change[2]
 const m=line.match(/^\[([^\]]+)\]\s*:?\s*$/)
 if(m&&!isChord(m[1]))return m[1]
 if(headPattern.test(line))return line.replace(/:$/,'')
}
// Only strip a print toolbar near the top. Keep musical text before the first section.
function cleanPrintHeader(lines,meta){
 const first=lines.findIndex(l=>l.trim())
 if(first<0)return
 const end=Math.min(first+24,lines.length)
 let start=-1,after=-1
 for(let i=first;i<end;i++){
  const v=lines[i].trim()
  if(headerOf(v)||letterTab.test(v)||rowChords(v)||/\[[^\]]+\]|\{comment:/i.test(v))break
  if(!/^transpose\b/i.test(v))continue
  for(let j=i;j<Math.min(i+6,end);j++){
   if(/^transpose\s+listen\s+pdf$/i.test(lines.slice(i,j+1).join(' ').trim())){
    start=i;after=j+1;break
   }
  }
  if(start>=0)break
 }
 if(start<0)return
 lines.fill('',start,after)
 const prefix=[]
 for(let i=after;i<end;i++){
  const v=lines[i].trim()
  if(headerOf(v)||/^\{(?:comment|section|c):/i.test(v)||letterTab.test(v)||rowChords(v)||/\[[^\]]+\]/.test(v))break
  if(!v)continue
  if(/^\{?(?:title|artist|key|tempo|time|capo|tuning|duration|bpm)\s*:/i.test(v))continue
  prefix.push(i)
 }
 const info=prefix.map(i=>lines[i].trim()).join(' ')
 const stamp=info.match(/\b(\d{1,2}\/(?:2|4|8|16))\s*[,;:@-]?\s*(\d{2,3})\s*bpm\b/i)
 if(stamp&&+stamp[2]>=20&&+stamp[2]<=400){
  meta.time=stamp[1];meta.tempo=stamp[2]
 }
 // Restrict removal to publication/arrangement notes. Never discard arbitrary first lines.
 let copyright=false
 for(const i of prefix){
  const v=lines[i].trim()
  const credit=/^(?:©|\(c\)|copyright\b)/i.test(v)
  if(credit||/^(?:\d{1,2}\s+\w+\s+\d{4}\b.*\b(?:spotify|release|drop)\b|(?:simplified\s+)?chords for (?:guitar|piano)\b|(?:\d{1,2}\/\d+\s+)?\d{2,3}\s*bpm\.?$)/i.test(v)||
     copyright&&/\b(?:records|music|inc|ltd|licen[cs]e)\b/i.test(v)){
   lines[i]='';copyright=copyright||credit
  }else break
 }
}
function normalize(raw){
 let meta={},out=[],tab=false,explicit=false
 let lines=raw.replace(/^(Tuning:.*?)(?=Key:|Capo:)/gim,'$1\n').replace(/^(Key:.*?)(?=Capo:)/gim,'$1\n').replace(/\r\n?/g,'\n').replace(/[\u200b\u200e\u200f\ufeff]/g,'').replace(/\u00a0/g,' ').replace(/\t/g,'    ').replace(/\[(?:\/?(?:ch|tab))\]/gi,'').split('\n')
 cleanPrintHeader(lines,meta)
 const closeTab=()=>{if(tab)out.push('{end_of_tab}');tab=false}
 for(let i=0;i<lines.length;i++){
  let l=lines[i],v=l.trim()
  if(/^capo:\s*$/i.test(v)){meta.capo='';continue}
  if(v==='X'&&!lines.slice(i+1).some(x=>x.trim())){meta.endMark=v;continue}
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
 const counts=new Map(),seen=new Map()
 const heading=/^\{comment: (verse|chorus|pre-chorus|refrain|bridge|interlude|solo|בית|פזמון|מעבר)\}$/i
 for(const line of out)if(heading.test(line))counts.set(line.toLowerCase(),(counts.get(line.toLowerCase())||0)+1)
 for(const [i,line] of out.entries()){
  const key=line.toLowerCase()
  if(counts.get(key)>1){
   seen.set(key,(seen.get(key)||0)+1)
   out[i]=line.slice(0,-1)+' '+seen.get(key)+'}'
  }
 }
 return {body:out.join('\n'),meta}
}
function prepare(s,raw,initial=false){
 let {body,meta}=normalize(raw)
 if(!body.trim())throw Error('Empty chart')
 s.text=raw;s.body=body;s.format='ChordPro/3';s.meta=meta
 if(initial){
  let capo=parseInt(s.baseCapo||meta.capo,10)
  s.sourceCapo=capo>=0&&capo<=11?capo:0
  if(s.capo==null){s.capo=s.sourceCapo;if(!s.baseCapo&&!meta.capo&&!meta.tuning&&!body.includes('{start_of_tab}'))chooseCapo(s)}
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
 for(let s of list)if(s.text===pendingChart){s.text='';s.listed=true;s.body=band.active()?pendingChart:'';dirty=true}
 else if(s.text&&(!s.body||s.format!=='ChordPro/3')){
  try{prepare(s,s.text,!s.format);dirty=true}catch{}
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
 const wordsOnly=parts.map(p=>p.str).join('').replace(/N\.C\.|\b[xX]\s*\d+\b/g,'')
 let vocals=/\p{L}/u.test(wordsOnly)
 if(!vocals)return '<div class="changes">'+parts.map(p=>(p.c?chord(p.c):'')+esc(p.str)).join('')+'</div>'
 const tail=[]
 while(parts.length>1&&!parts.at(-1).str.trim()&&parts.at(-1).c)tail.unshift(parts.pop().c)
 const rtl=/[א-ת]/.test(l)
 const words=[]
 let word=null,afterSpace=true
 for(let p of parts){
  if(p.c){
   if(afterSpace||!word){word={text:'',marks:[]};words.push(word)}
   word.marks.push({at:word.text.length,c:p.c})
   afterSpace=false
  }
  for(const piece of p.str.match(/\s+|\S+/gu)||[]){
   if(/^\s/.test(piece)){afterSpace=true;continue}
   if(afterSpace||!word){word={text:'',marks:[]};words.push(word)}
   word.text+=piece;afterSpace=false
  }
 }
 // A word and all its cues share a single flex item, even on narrow phones.
 return '<div class="vocal" dir="'+(rtl?'rtl':'ltr')+'">'+words.map(({text,marks})=>{
  let cues=marks.map(m=>'<span class="cue" data-at="'+m.at+'">'+chord(m.c)+'</span>').join('')
  return '<span class="unit">'+(cues?'<span class="cues">'+cues+'</span>':'')+'<span class="word">'+esc(text)+'</span></span>'
 }).join('')+'</div>'+(tail.length?'<div class="changes tail">'+tail.map(chord).join('')+'</div>':'')
}
function alignCues(){
 const first=$('.word')
 if(!first)return
 const measure=document.createElement('canvas').getContext('2d')
 const style=getComputedStyle($('#sheet'))
 measure.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily
 const gap=parseFloat(style.letterSpacing)||0
 for(const cues of document.querySelectorAll('.cues')){
  const text=cues.nextElementSibling.textContent
  let last=0
  for(const mark of cues.children){
   const at=+mark.dataset.at
   const target=measure.measureText(text.slice(0,at)).width+at*gap
   const pad=Math.max(0,target-last)
   mark.style.marginInlineStart=(pad/parseFloat(style.fontSize))+'em'
   if(cues.children.length>1)last+=pad+mark.getBoundingClientRect().width
  }
 }
}
function setupLine(){
 const meta=song.meta||{}
 let key=meta.key||''
 const musical=parse(key)
 if(musical&&song.shift)key=names[(pitch(musical[1])+song.shift+120)%12]+musical[2]
 const parts=[]
 if(key)parts.push(tr('Key ','סולם ')+key)
 if(meta.tuning)parts.push(meta.tuning)
 if(!song.baseCapo&&meta.capo===''){
  const first=chartChords(song)[0]
  const possible=first&&musical&&first[2]===musical[2]?(pitch(musical[1])-pitch(first[1])+12)%12:0
  parts.push(possible>0&&possible<=5?tr('Check chart capo · possible ','בדקו קאפו במקור · ייתכן ')+possible:tr('Check chart capo','בדקו קאפו במקור'))
 }
 else parts.push(tr('Chart capo ','קאפו במקור ')+(song.sourceCapo||0))
 return '<div class="setup" dir="ltr">'+parts.map(esc).join('  ·  ')+'</div>'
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
  if(h){html+='<div class="part'+(/key change/i.test(h[1])?' modulate':'')+'"><span>'+String(++number).padStart(2,'0')+'</span><b dir="auto">'+esc(h[1])+'</b></div>';continue}
  if(l.includes('|')&&song.mode!=='bars'&&l.includes('['))html+='<div class="measures">'+l.split('|').filter(v=>v.trim()).map(v=>'<div>'+lyricLine(v.trim())+'</div>').join('')+'</div>'
  else if(song.mode==='bars'&&l.includes('|'))html+='<div>'+l.split('|').filter(v=>v.trim()).map(v=>'<span class="bar">'+lyricLine(v.trim())+'</span>').join('')+'</div>'
  else html+=lyricLine(l)
 }
 return html+(song.meta?.endMark?'<div class="endcue">× · '+tr('End','סיום')+'</div>':'')
}
function exportSong(i){
 const s=list[i]
 let body=['{title: '+s.title+'}','{artist: '+s.artist+'}','{tempo: '+s.bpm+'}','{duration: '+fmt(s.seconds)+'}','{time: '+(s.meta?.time||s.meter+'/4')+'}','{capo: '+(s.sourceCapo||0)+'}',...['key','tuning'].filter(k=>s.meta?.[k]).map(k=>'{'+k+': '+s.meta[k]+'}'),'',s.body].join('\n')
 const a=document.createElement('a');a.download=s.title+'.cho';a.href=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
