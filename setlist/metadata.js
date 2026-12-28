'use strict'
// Editable companion tabs. Column A holds the stable key. Songs!G is never touched here.
const metadata=(()=>{
 const columns={"Insights":["Song ID","Title","TL;DR","Key","Scales","Improvisation","Arrangement","Recording URL"],"Members":["Member ID","Name","Role","Instruments","Favorite song IDs","Status"]}
 const range=t=>t+'!A1:'+String.fromCharCode(64+columns[t].length)
 const read=async(req,base,sheets)=>{
  const tabs=Object.keys(columns).filter(t=>sheets.some(s=>s.properties.title===t))
  const result={}
  if(!tabs.length)return result
  const response=await req(base+'/values:batchGet?valueRenderOption=UNFORMATTED_VALUE&'+tabs.map(t=>'ranges='+range(t)).join('&'))
  for(const [i,t] of tabs.entries()){
   const rows=response.valueRanges[i].values||[]
   if(JSON.stringify(rows[0])!==JSON.stringify(columns[t])){result[t]={invalid:true,rows:[]};continue}
   const seen=new Set()
   result[t]={rows:[]}
   result[t].rows=rows.slice(1).map(r=>{
    const row=columns[t].map((_,k)=>String(r[k]??''))
    if(row[0]&&seen.has(row[0]))result[t].invalid=true
    seen.add(row[0])
    return row
   })
  }
  return result
 }
 const find=(data,t,id)=>data?.extra?.[t]?.rows.find(r=>r[0]===id)
 function set(data,t,row){
  data.extra??={}
  const target=(data.extra[t]??={rows:[]}).rows
  const i=target.findIndex(r=>r[0]===row[0])
  if(i<0)target.push(row)
  else target[i]=row
 }
 function stage(data,t,row){
  if(data.extra?.[t]?.invalid)throw Error('Check the '+t+' headings and IDs in Sheets.')
  const pending=data.pendingMeta??=[]
  const prior=pending.find(e=>e.t===t&&e.row[0]===row[0])
  const from=prior?prior.from:find(data,t,row[0])||[]
  if(prior)pending.splice(pending.indexOf(prior),1)
  if(row.some((v,k)=>v!==(from[k]||'')))pending.push({t,from,row})
  set(data,t,row)
 }
 async function publish(req,base,cloud,local,reload){
  for(const change of [...local.pendingMeta||[]]){
   if(!local.pendingMeta.includes(change)||change.conflict)continue
   const {t,row,from}=change
   if(!cloud.extra[t]){
    const sheetId=crypto.getRandomValues(new Uint32Array(1))[0]>>>1
    await req(base+':batchUpdate','POST',{requests:[
     {addSheet:{properties:{title:t,sheetId,gridProperties:{rowCount:150,columnCount:columns[t].length,frozenRowCount:1}}}},
     {updateCells:{start:{sheetId,rowIndex:0,columnIndex:0},rows:[{values:columns[t].map(stringValue=>({userEnteredValue:{stringValue}}))}],fields:'userEnteredValue'}}
    ]})
    cloud=await reload()
   }
   if(cloud.extra[t]?.invalid)throw Error('Check the '+t+' headings and IDs in Sheets.')
   const current=find(cloud,t,row[0])
   const keys=row.map((v,k)=>k).filter(k=>k&&row[k]!== (from[k]||''))
   if((from.length&&!current)||current&&keys.some(k=>current[k]!==row[k]&&current[k]!== (from[k]||''))){
    change.conflict=true;continue
   }
   if(!current){
    await req(base+'/values/'+range(t)+':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS','POST',{values:[row]})
   }else{
    // Submit only fields that changed, preserving independent edits made directly in Sheets.
    const index=cloud.extra[t].rows.indexOf(current)+2
    const data=keys.filter(k=>row[k]!==current[k]).map(k=>({range:t+'!'+String.fromCharCode(65+k)+index,values:[[row[k]]]}))
    if(data.length)await req(base+'/values:batchUpdate','POST',{valueInputOption:'RAW',data})
   }
   cloud=await reload()
   const check=find(cloud,t,row[0])
   if(check&&keys.every(k=>check[k]===row[k])){
    local.pendingMeta=local.pendingMeta.filter(e=>e!==change)
    const newer=local.pendingMeta.find(e=>e.t===t&&e.row[0]===row[0])
    if(newer)newer.from=row
   }else change.conflict=true
  }
  return cloud
 }
 function merge(local,cloud){
  local.extra=cloud.extra
  for(const {t,row} of local.pendingMeta||[])set(local,t,row)
 }
 return {columns,read,find,stage,publish,merge}
})()
