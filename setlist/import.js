const formats='.txt,.cho,.chordpro,.chopro,.pro,.crd,.pdf,.docx,.html,.htm,.md,.png,.jpg,.jpeg,.webp,.bmp'
const scanned=new WeakSet()
let ocr
async function scan(input){
 const root=new URL('.',location.href).href
 ocr??=Tesseract.createWorker(['eng','heb'],1,{workerPath:root+'worker.min.js',corePath:root+'tesseract-core-lstm.wasm.js',langPath:root.slice(0,-1),workerBlobURL:false,cacheMethod:'none'})
 const worker=await ocr
 await worker.setParameters({preserve_interword_spaces:'1'})
 const {data}=await worker.recognize(input)
 if(!data.text.trim())throw Error('Empty')
 return data.text.replace(/\n\s*\n/g,'\n')
}
async function readFile(file){
 if(/\.docx$/i.test(file.name)){
  const archive=fflate.unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:f=>f.name==='word/document.xml'&&f.originalSize<8000000})
  const xml=new DOMParser().parseFromString(fflate.strFromU8(archive['word/document.xml']),'application/xml')
  return Array.from(xml.getElementsByTagNameNS('*','p'),p=>Array.from(p.getElementsByTagNameNS('*','*'),e=>({t:e.textContent,tab:'    ',br:'\n'})[e.localName]||'').join('')).join('\n')
 }
 if(file.type.startsWith('image/')||/\.(png|jpg|jpeg|webp|bmp)$/i.test(file.name)){scanned.add(file);return scan(file)}
 if(/\.html?$/i.test(file.name)){
  const t=document.createElement('template')
  t.innerHTML=await file.text()
  t.content.querySelectorAll('script,style,head,noscript,iframe,svg').forEach(n=>n.remove())
  t.content.querySelectorAll('br,p,div,tr,li,h1,h2,h3,pre').forEach(n=>n.after('\n'))
  return t.content.textContent
 }
 if(!formats.split(',').some(ext=>file.name.toLowerCase().endsWith(ext))&&!file.type.startsWith('text/'))throw Error('Unsupported')
 const text=await extract(file)
 if(!text.trim()||text.includes('\0'))throw Error('Invalid')
 return text
}
async function scanPage(page){
 const canvas=document.createElement('canvas')
 const viewport=page.getViewport({scale:Math.min(3,2200/Math.max(...page.view.map(Math.abs)))})
 canvas.width=viewport.width;canvas.height=viewport.height
 await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise
 return scan(canvas)
}
const norm=s=>s.toLowerCase().replace(/[^a-z0-9א-ת]/g,'')
function suggest(text,fileName=''){
 const meta=normalize(text).meta
 const name=(fileName.replace(/\.[^.]+$/,'')||'').replace(/[_]+/g,' ').replace(/\s+chords( by .*)?$/i,'').trim()
 let title=meta.title||name
 let i=list.findIndex(s=>norm(s.title)&&norm(s.title)===norm(title))
 if(i<0){
 const candidates=list.map((s,k)=>({k,t:norm(s.title)})).filter(({t})=>t.length>3&&(norm(title).includes(t)||text.split('\n').slice(0,4).some(v=>norm(v).startsWith(t))))
 if(candidates.length===1)i=candidates[0].k
 }
 return {i,title,artist:meta.artist||''}
}
async function pasteInto(i){
 if(band.active()&&i<0){try{const t=await navigator.clipboard.readText();fillText(t)}catch{$("textarea").focus()}return}
 try{
 const text=await navigator.clipboard.readText()
 if(!text.trim())throw Error()
 const s=list[i]
 if(s?.text&&!confirm(tr('Replace this chart?','להחליף את הדף הקיים?')))return
 if(!s){edit(-1);fillText(text);return}
 const next=prepare({...s},text,true)
 if(!chartChords(next).length){edit(i);fillText(text);return}
 list[i]=next;save();modal.close();openSong(i)
 }catch{edit(i);$('textarea').focus()}
}
function fillText(text,name=''){
 const f=$('form').elements
 f.text.value=text
 let info=suggest(text,name)
 if(!f.title.value)f.title.value=info.title
 if(!f.artist.value)f.artist.value=info.artist
}
async function batch(files){
 if(!files.length)return
 popup('<h2>'+tr('Import charts','ייבוא דפים')+'</h2><p id="progress"></p><div id="items"></div>')
 const items=$('#items'),found=[]
 let errors=0
 for(const file of files){
 if(!modal.open||!items.isConnected)return
 $('#progress').textContent=tr('Reading locally · ','פענוח מקומי · ')+file.name
 const el=document.createElement('div');items.append(el)
 try{
 const text=await readFile(file)
 if(!modal.open||!items.isConnected)return
 const {i,title,artist}=suggest(text,file.name)
 let temp=prepare({},text,true)
 const count=chartChords(temp).length
 el.innerHTML='<label dir="auto">'+esc(file.name)+'</label><select style="width:100%"><option value="-2">'+tr('Skip','דילוג')+'</option><option value="-1">'+tr('New song','שיר חדש')+'</option>'+list.map((s,k)=>'<option value="'+k+'">'+esc(s.title)+(s.text?tr(' · Replace',' · החלפה'):'')+'</option>').join('')+'</select><details><summary>'+count+tr(' chords · Review',' אקורדים · בדיקה')+'</summary><textarea dir="ltr">'+esc(text)+'</textarea></details>'
 el.querySelector('select').value=i>=0&&list[i].text?-2:i
 if(scanned.has(file)){
 el.querySelector('details').open=true
 el.querySelector('summary').textContent=tr('Check scanned chords before saving','יש לבדוק את האקורדים שזוהו')
 }
 found.push({el,title,artist,i,text,count,scan:scanned.has(file)})
 }catch{errors++;el.textContent=file.name+tr(' · Could not read this file. Try text or a clearer image.',' · הקריאה נכשלה. נסו טקסט או תמונה ברורה יותר.')}
 }
 if(!modal.open||!items.isConnected)return
 const commit=()=>{
 let seen=new Set(),out=list.slice()
 for(let {el,title,artist} of found){
 let i=+el.querySelector('select').value,text=el.querySelector('textarea').value
 if(i===-2||!text.trim())continue
 if(i===-1){i=out.length;out.push({title,artist,bpm:100,seconds:180,meter:4})}
 if(seen.has(i))return alert(tr('Choose a different song for each file.','בחרו שיר שונה לכל קובץ.'))
 try{out[i]=prepare({...out[i],mode:'page'},text,true)}catch{return alert(tr('Empty chart','דף ריק'))}
 seen.add(i)
 }
 list=out;save();modal.close();home()
 if(seen.size===1)openSong([...seen][0])
 }
 if(!errors&&found.length&&found.every(f=>!f.scan&&f.i>=0&&!list[f.i].text&&f.count)&&new Set(found.map(f=>f.i)).size===found.length)return commit()
 $('#progress').textContent=tr('Check song matches. Existing charts are skipped by default.','בדקו את השיוך. דפים קיימים ידולגו כברירת מחדל.')
 if(!found.length)return
 const done=document.createElement('button');done.className='primary';done.textContent=tr('Format & save','עיבוד ושמירה');items.append(done);done.onclick=commit
}
document.addEventListener('paste',e=>{
 if(song||modal.open||chart.open||band.active()||libraryView()!=='songs'||$('#settings')?.open)return
 const files=[...e.clipboardData.files]
 if(files.length){e.preventDefault();batch(files);return}
 const text=e.clipboardData.getData('text/plain')
 if(text){e.preventDefault();let {i}=suggest(text);edit(i>=0&&!list[i].text?i:-1);fillText(text)}
})
document.addEventListener('dragover',e=>{if(!song&&!modal.open&&libraryView()==='songs'&&!$('#settings')?.open)e.preventDefault()})
document.addEventListener('drop',e=>{if(!song&&!modal.open&&libraryView()==='songs'&&!$('#settings')?.open){e.preventDefault();if(band.active())return;batch([...e.dataTransfer.files])}})
