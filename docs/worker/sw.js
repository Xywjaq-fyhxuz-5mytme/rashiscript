// נפתח גם בלי קליטה. גרסה חדשה נטענת כשיש רשת
const C='patrol-w-300dc15927',F=['./','../lib/rubik.css','../lib/latin.woff2','../lib/hebrew.woff2','../lib/qrcode.js','../lib/jsQR.js'];
addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('patrol-w-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 if(r.mode==='navigate')e.respondWith(fetch(r,{signal:AbortSignal.timeout?.(6000)}).then(x=>{if(x.ok){const y=x.clone();caches.open(C).then(c=>c.put('./',y))}return x}).catch(()=>caches.open(C).then(c=>c.match('./'))));
 else e.respondWith(caches.open(C).then(c=>c.match(r)).then(x=>x||fetch(r)))});
