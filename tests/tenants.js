// הפרדה בין מנהלים, מול Code.gs האמיתי. הרצה: node tests/tenants.js apps-script
const M=require('./srv.js')(process.argv[2]);let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'PASS':'FAIL',n,c?'':x)};
const A=q=>{const r=M.api(q);if(!r.ok)throw Error(JSON.stringify(q).slice(0,80)+' '+JSON.stringify(r));return r.d},no=q=>!M.api(q).ok;
const mk=(i)=>A({a:'signup',name:'M'+i,phone:'050000000'+i,mail:`m${i}@x.co`,pw:'secret'+i}).token,T=[1,2,3].map(mk);ok('three managers',Object.keys(M.books).length===3);
const days=id=>Object.fromEntries([0,1,2,3,4,5,6].map(d=>[d,[id]])),st=t=>A({a:'state',token:t});
const site=T.map((t,i)=>A({a:'saveSite',token:t,site:{name:'S'+i,addr:'A',lat:32,lng:35,proof:[{k:'pic'}],pic:'data:image/jpeg;base64,AAAA'}}));
const E=(t,phone,pw,id,x={})=>({a:'saveEmp',token:t,emp:{first:'W'+pw,phone,pw,days:days(id),...x}});
const e0=A(E(T[0],'0521111111','worker0',site[0])),e1=A(E(T[1],'0521111111','worker1',site[1]));
ok('each sees only own',T.every((t,i)=>{const s=st(t);return s.sites.length===1&&s.sites[0].id===site[i]&&s.me.name==='M'+(i+1)})&&st(T[2]).emps.length===0);
ok('same worker+password at two managers refused',no(E(T[2],'0521111111','worker0',site[2])));
const wl=pw=>A({a:'login',role:'w',phone:'0521111111',pw}).token,w0=wl('worker0'),w1=wl('worker1');
ok('worker reaches own manager',A({a:'state',token:w0}).today[0].name==='S0'&&A({a:'state',token:w1}).today[0].name==='S1');
let r=T[0];ok('manager 1 cannot touch 2: edit site',no({a:'saveSite',token:r,site:{id:site[1],name:'x',addr:'x',proof:[{k:'pic'}]}}));
ok('cannot read photo of 2',A({a:'photo',token:r,t:'sites',id:site[1]})==='');ok('own photo works',A({a:'photo',token:r,t:'sites',id:site[0]}).length>20);
A({a:'delSite',token:r,id:site[1]});A({a:'delEmp',token:r,id:e1});ok('delete with foreign id does nothing',st(T[1]).sites.length===1&&st(T[1]).emps.length===1&&!!A({a:'state',token:w1}).today.length);
ok('cannot assign foreign site',(A(E(r,'0522222222','worker9',site[1])),st(r).emps.find(e=>e.phone==='0522222222').days[0].length===0));
ok('forged token refused',M.api({a:'state',token:T[0].replace(/^m\|[^|]+/,'m|'+T[1].split('|')[1])}).login===true&&M.api({a:'state',token:w0.replace(/^w/,'m')}).login===true);
ok('worker cannot use manager actions',no({a:'saveMe',token:w0,name:'x',phone:'0500000009',mail:'a@b.co'}));
let n=M.mails.length;A({a:'act',token:w1,id:'1',type:'drive'});ok('mail only to own manager',M.mails.length===n+1&&M.mails[n].to==='m2@x.co');ok('event only at own manager',st(T[1]).events.length===1&&st(T[0]).events.length===0&&st(T[1]).shifts.length===1&&!st(T[0]).shifts.length);
// phone change + delete keep login index right
A(E(T[0],'0523333333','worker7',site[0],{id:e0}));ok('phone change moves login',no({a:'login',role:'w',phone:'0521111111',pw:'worker7'})&&!!A({a:'login',role:'w',phone:'0523333333',pw:'worker7'}).token&&!!wl('worker1'));
A({a:'delEmp',token:T[0],id:e0});ok('deleted worker cannot log in',no({a:'login',role:'w',phone:'0523333333',pw:'worker7'})&&M.props['w:0523333333']===undefined);ok('manager phone taken refused',no({a:'saveMe',token:T[0],name:'M1',phone:'0500000002',mail:'a@b.co'}));
// late alerts per manager
const hm=t=>new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jerusalem',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(t),due=hm(Date.now()+3e5);
const by=id=>Object.fromEntries([0,1,2,3,4,5,6].map(d=>[d,{[id]:due}]));A(E(T[2],'0524444444','worker3',site[2],{by:by(site[2])}));A(E(T[0],'0525555555','worker4',site[0],{by:by(site[0])}));
n=M.mails.length;M.shift(15);M.tick();const L=M.mails.slice(n).filter(m=>m.s.includes('לא הגיע'));ok('late alerts go to the right managers',L.map(m=>m.to).sort().join()==='m1@x.co,m3@x.co',L.map(m=>m.to+m.s).join());M.shift(16);M.tick();ok('no duplicates',M.mails.slice(n).filter(m=>m.s.includes('לא הגיע')).length===2);M.shift(0);
// recovery
n=M.mails.length;A({a:'forgot',phone:'0509999999'});ok('unknown phone: no mail, same answer',M.mails.length===n);A({a:'forgot',phone:'0500000001'});const c=M.mails[n].s.match(/\d{6}/)[0];ok('code goes to owner',M.mails[n].to==='m1@x.co');
ok("code useless for another manager",no({a:'reset',phone:'0500000002',code:c,pw:'hacked1'}));ok('no code, no reset',no({a:'reset',phone:'0500000003',code:'',pw:'hacked1'}));const t2=A({a:'reset',phone:'0500000001',code:c,pw:'fresh12'}).token;ok('reset keeps data, kills old session',st(t2).sites.length===1&&M.api({a:'state',token:T[0]}).login);ok('code works once',no({a:'reset',phone:'0500000001',code:c,pw:'fresh99'}));
A({a:'forgot',phone:'0500000001'});A({a:'forgot',phone:'0500000001'});ok('codes limited per hour',no({a:'forgot',phone:'0500000001'}));
for(let i=0;i<8;i++)M.api({a:'login',role:'m'+i,phone:'0500000003',pw:'nope'+i});ok('guessing blocked even with odd role',!M.api({a:'login',role:'zz',phone:'0500000003',pw:'x'}).ok&&(()=>{for(let i=0;i<8;i++)M.api({a:'login',role:'m',phone:'0500000003',pw:'bad'+i});return no({a:'login',role:'m',phone:'0500000003',pw:'secret3'})})());
console.log('failures:',bad);process.exit(bad?1:0);
