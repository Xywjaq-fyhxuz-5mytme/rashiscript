// בונה את docs/ (האפליקציה) מתוך App.html. הרצה: node build.js <App.html> <כתובת ה-exec>
const fs=require('fs'),path=require('path');const [,,app,exec]=process.argv,D=path.join(__dirname,'docs'),src=path.join(__dirname,'src');
const h=fs.readFileSync(app,'utf8'),once=(s,a,b)=>{if(s.split(a).length!==2)throw Error('missing: '+a);return s.replace(a,()=>b)};
const ver=require('crypto').createHash('sha1').update(h+exec).digest('hex').slice(0,10);
fs.mkdirSync(D+'/lib',{recursive:true});for(const f of fs.readdirSync(src))fs.copyFileSync(src+'/'+f,D+'/lib/'+f);
for(const [dir,role,name,short] of [['worker','w','RSY Security Group LTD','RSY סיורים'],['manager','m','RSY Security Group LTD, ניהול','RSY ניהול']]){fs.mkdirSync(D+'/'+dir,{recursive:true});let o=h;
 o=once(o,'<?= role ?>',role);o=once(o,'<title>RSY Security Group LTD</title>',`<title>${name}</title><meta name="theme-color" content="#0b0b0c"><meta name="robots" content="noindex"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black"><meta name="apple-mobile-web-app-title" content="${short}"><link rel="manifest" href="app.webmanifest"><link rel="icon" href="../lib/icon-192.png"><link rel="apple-touch-icon" href="../lib/icon-180.png"><script>window.WEB=${JSON.stringify(exec)};navigator.serviceWorker?.register('sw.js')</script>`);
 o=o.replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/,'<link rel="stylesheet" href="../lib/rubik.css">').replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/qrcode[^"]*/,'../lib/qrcode.js').replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/jsqr[^"]*/,'../lib/jsQR.js');
 fs.writeFileSync(`${D}/${dir}/index.html`,o);
 fs.writeFileSync(`${D}/${dir}/app.webmanifest`,JSON.stringify({id:'./',name,short_name:short,lang:'he',dir:'rtl',start_url:'./',scope:'./',display:'standalone',orientation:'portrait',background_color:'#0b0b0c',theme_color:'#0b0b0c',icons:[{src:'../lib/icon-192.png',sizes:'192x192',type:'image/png'},{src:'../lib/icon-512.png',sizes:'512x512',type:'image/png'},{src:'../lib/icon-mask.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]},null,1));
 fs.writeFileSync(`${D}/${dir}/sw.js`,`// נפתח גם בלי קליטה. גרסה חדשה נטענת כשיש רשת
const C='patrol-${role}-${ver}',F=['./','../lib/rubik.css','../lib/latin.woff2','../lib/hebrew.woff2','../lib/qrcode.js','../lib/jsQR.js'];
addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('patrol-${role}-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 if(r.mode==='navigate')e.respondWith(fetch(r,{signal:AbortSignal.timeout?.(6000)}).then(x=>{if(x.ok){const y=x.clone();caches.open(C).then(c=>c.put('./',y))}return x}).catch(()=>caches.open(C).then(c=>c.match('./'))));
 else e.respondWith(caches.open(C).then(c=>c.match(r)).then(x=>x||fetch(r)))});
`)}
fs.writeFileSync(D+'/index.html','<!DOCTYPE html><html lang="he"><meta charset="utf-8"><meta name="robots" content="noindex"><title>RSY Security Group LTD</title><meta http-equiv="refresh" content="0;url=worker/"><a href="worker/">כניסה</a></html>');fs.writeFileSync(D+'/.nojekyll','');console.log('built',ver);
