// in-memory Google mock running the real Code.gs
const fs=require('fs'),vm=require('vm'),cr=require('crypto');
module.exports=function(dir){
 const props={},cache={},books={},trashed=[],files={},mails=[],trig=[];let X,n=0,offset=0;
 const sheet=()=>{const R=[];return{R,getLastRow:()=>R.length,appendRow:r=>R.push([...r]),deleteRow:i=>R.splice(i-1,1),
  getRange:(r,c,h=1,w=1)=>({getValues:()=>Array.from({length:h},(_,i)=>Array.from({length:w},(_,j)=>(R[r-1+i]||[])[c-1+j]??'')),setValue:v=>{R[r-1][c-1]=v}})}};
 const book=()=>{const id='ss'+(++n),sheets={};return books[id]={sheets,getId:()=>id,insertSheet:t=>sheets[t]=sheet(),getSheetByName:t=>sheets[t]}};
 const by=b=>[...b].map(x=>x>127?x-256:x);
 const RD=Date;class D2 extends RD{constructor(...a){a.length?super(...a):super(RD.now()+offset)}static now(){return RD.now()+offset}}
 const file=b=>{const id='f'+(++n);files[id]=b;return{getId:()=>id}};
 const ctx={console,Date:D2,
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]??null,setProperty:(k,v)=>{if(String(v).length>9000)throw Error('prop big');props[k]=v},deleteProperty:k=>delete props[k],getProperties:()=>({...props}),deleteAllProperties:()=>{for(const k in props)delete props[k]}})},
  CacheService:{getScriptCache:()=>({get:k=>cache[k]??null,put:(k,v)=>cache[k]=v,remove:k=>delete cache[k]})},
  LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},SpreadsheetApp:{flush(){},create:book,openById:i=>{if(!books[i])throw Error('no book '+i);return books[i]}},
  DriveApp:{createFolder:()=>({getId:()=>'d',createFile:file}),getFolderById:i=>({createFile:file,setTrashed:()=>trashed.push(i)}),getFileById:i=>({getBlob:()=>files[i],setTrashed:()=>trashed.push(i)})},
  Utilities:{getUuid:()=>cr.randomUUID(),DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},computeDigest:(a,s)=>by(cr.createHash('sha256').update(s).digest()),computeHmacSha256Signature:(s,k)=>by(cr.createHmac('sha256',k).update(s).digest()),
   base64Decode:s=>Buffer.from(s,'base64'),base64Encode:b=>Buffer.from(b).toString('base64'),newBlob:(b,t,nm)=>({getBytes:()=>b,nm}),
   formatDate:(d,z,f)=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:z,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',weekday:'short',hourCycle:'h23'}).formatToParts(d).map(x=>[x.type,x.value]));
    return f.replace(/yyyy|MM|dd|HH|H|mm|ss|u/g,m=>({yyyy:p.year,MM:p.month,dd:p.day,HH:p.hour,H:String(+p.hour),mm:p.minute,ss:p.second,u:String(['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(p.weekday)+1)}[m]))}},
  MailApp:{getRemainingDailyQuota:()=>100-mails.length,sendEmail:(to,s,b,o)=>mails.push({to,s,b,att:(o.attachments||[]).length})},
  ScriptApp:{getProjectTriggers:()=>trig.map(h=>({getHandlerFunction:()=>h})),newTrigger:h=>({timeBased:()=>({everyMinutes:()=>({create:()=>trig.push(h)})})}),getService:()=>({getUrl:()=>'https://script.google.com/.../exec'})},
  Session:{getActiveUser:()=>({getEmail:()=>'a'}),getEffectiveUser:()=>({getEmail:()=>'a'})},
  Maps:{newGeocoder:()=>({setLanguage(){return this},setRegion(){return this},geocode:()=>({status:'OK',results:[{geometry:{location:{lat:X.geo?X.geo.lat:32.8226,lng:X.geo?X.geo.lng:35.0778}},formatted_address:X.geo?X.geo.a:'x'}]})})}};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync(dir+'/Code.gs','utf8'),ctx);
 return X={api:q=>JSON.parse(JSON.stringify(ctx.api(q))),tick:()=>{delete cache.tick;ctx.tick()},mails,trig,books,props,cache,trashed,shift:m=>offset=m*6e4};
};
