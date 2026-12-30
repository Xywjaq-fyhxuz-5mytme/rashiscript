const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
exports.fs=fs;exports.chromium=chromium;
exports.shim=`<script>window.google={script:{run:new Proxy({},{get(_,k){const o={};let s,f;o.withSuccessHandler=h=>(s=h,o);o.withFailureHandler=h=>(f=h,o);o.api=q=>{fetch('/api',{method:'POST',body:JSON.stringify(q)}).then(r=>r.json()).then(s,f)};return o[k]}})}}</script>`;
exports.serve=(G,dir,stage)=>{const s=http.createServer((q,r)=>{if(q.url==='/api'){let b='';q.on('data',c=>b+=c).on('end',()=>r.end(JSON.stringify(G.api(JSON.parse(b)))));return}
 r.setHeader('content-type','text/html; charset=utf-8');if(stage&&q.url.startsWith('/stage'))return r.end(stage);
 r.end(fs.readFileSync(dir+'/App.html','utf8').replace('<?= role ?>',q.url.includes('manager')?'m':'w').replace('<head>','<head>'+exports.shim))}).listen(0);return{s,url:'http://localhost:'+s.address().port}};
exports.routes=async cx=>{
 await cx.route(/jsdelivr/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(__dirname+(r.request().url().includes('jsqr')?'/../src/jsQR.js':'/../src/qrcode.js'))}));
 await cx.route(/fonts\.googleapis/,r=>r.fulfill({contentType:'text/css',body:fs.readFileSync(__dirname+'/../src/rubik.css')}));
 await cx.route(/fonts\.gstatic/,r=>r.fulfill({contentType:'font/woff2',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(__dirname+'/../src/'+path.basename(r.request().url()))}));
 await cx.route(/maps\.google/,r=>r.fulfill({contentType:'text/html',body:'map'}));
 await cx.route(/waze/,r=>r.abort());};
const PLACES=exports.PLACES=[
 ['מחסני הדקל','דרך העצמאות 40, חיפה',32.815,35.002,'שער ראשי'],['קמפוס אלון','הברזל 12, תל אביב',32.109,34.838,'כניסת עובדים'],
 ['מגדלי השחף','שדרות ירושלים 8, אשדוד',31.80,34.65,'לובי'],['פארק תעשייה ארז','דרך חברון 60, באר שבע',31.24,34.80,'שער משאיות'],
 ['מרכז הגפן','יפו 97, ירושלים',31.787,35.212,'קומת חניון'],['מתחם המצפה','תל חי 20, קריית שמונה',33.207,35.57,'מחסן צפוני']];
// illustrative building pictures
exports.pics=async br=>{const p=await br.newPage({viewport:{width:900,height:600}});const out=[];const C=[['#7fb2e8','#dbeafc','#38527d'],['#f0b27a','#fde8d0','#7a4a3a'],['#8ac6c0','#e0f4f0','#2f5d5b'],['#e7c56b','#fff2cc','#6b5a35'],['#b5a5dd','#ece6fa','#4c3f7a'],['#9cc48a','#e8f5df','#3f6138']];
 for(let i=0;i<6;i++){const c=C[i],k=i%3;let b='';const W=[520,300,420][k],H=[230,400,300][k],x=(900-W)/2,y=480-H;b+=`<rect x="${x}" y="${y}" width="${W}" height="${H}" fill="${c[2]}"/><rect x="${x-14}" y="${y-14}" width="${W+28}" height="18" fill="#22304d"/>`;for(let r=0;r<Math.floor((H-110)/60);r++)for(let j=0;j<Math.floor(W/60);j++)b+=`<rect x="${x+16+j*60}" y="${y+24+r*60}" width="34" height="36" rx="3" fill="${(r+j+i)%3?'#ffe9a8':'#9fb6d8'}"/>`;b+=`<rect x="410" y="400" width="80" height="80" fill="#1b2740"/><rect x="418" y="408" width="30" height="72" fill="#6f8fc2"/><rect x="452" y="408" width="30" height="72" fill="#6f8fc2"/>`;
 const s=`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs><rect width="900" height="600" fill="url(#g)"/><circle cx="740" cy="110" r="46" fill="#fff" opacity=".8"/>${b}<rect y="480" width="900" height="120" fill="#6c7480"/><rect y="478" width="900" height="8" fill="#c5cad2"/><g fill="#3f7d4e"><circle cx="110" cy="420" r="52"/><circle cx="800" cy="425" r="46"/></g><g fill="#5b4632"><rect x="104" y="440" width="12" height="46"/><rect x="794" y="440" width="12" height="46"/></g></svg>`;
 await p.setContent('<body style="margin:0">'+s);const full=await p.screenshot({type:'jpeg',quality:80});await p.setContent('<body style="margin:0">'+s.replace('width="900" height="600"','width="80" height="53" viewBox="0 0 900 600"'));const th=await p.screenshot({type:'jpeg',quality:55,clip:{x:0,y:0,width:80,height:53}});
 out.push({buf:full,full:'data:image/jpeg;base64,'+full.toString('base64'),th:'data:image/jpeg;base64,'+th.toString('base64')})}await p.close();return out};
exports.seed=(G,pics,nSites)=>{const A=q=>{const r=G.api(q);if(!r.ok)throw Error(JSON.stringify(r));return r.d};
 const m=A({a:'signup',name:'רומן',phone:'0500000001',mail:'manager@example.com',pw:'demo1234'}).token;
 const ids=PLACES.slice(0,nSites).map((x,i)=>A({a:'saveSite',token:m,site:{name:x[0],addr:x[1],lat:x[2],lng:x[3],note:'קוד שער אצל המוקד',steps:['לבדוק שכל הדלתות נעולות','לוודא שהתאורה דולקת'],proof:[{k:'qr',name:x[4]},{k:'pic',name:'חזית המבנה'}],pic:pics[i].full,thumb:pics[i].th}}));
 const st=()=>A({a:'state',token:m});
 const days=l=>{const o={};for(let i=0;i<7;i++)o[i]=l;return o};
 const emp=(first,last,phone,l)=>A({a:'saveEmp',token:m,emp:{first,last,age:'34',phone,pw:'demo1234',days:days(l)}});
 const act=(phone,list)=>{const t=A({a:'login',role:'w',phone,pw:'demo1234'}).token;for(const [type,x]of list)A({a:'act',token:t,id:Math.random().toString(36),type,...x})};
 const shots=i=>{const s=st().sites.find(x=>x.id===ids[i]);return s.proof.map(p=>({id:p.id,photo:pics[i].full,thumb:pics[i].th,code:p.key?'PATROL:'+p.key:''}))};
 const loc=i=>({lat:PLACES[i][2]+.0003,lng:PLACES[i][3],acc:12});return{A,m,ids,emp,act,shots,loc,st}};
