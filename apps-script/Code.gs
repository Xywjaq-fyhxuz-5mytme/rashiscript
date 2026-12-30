/* מערכת סיורי אבטחה: צד השרת. רץ בחשבון גוגל של בעל המערכת.
   לכל מנהל שנרשם יש גיליון נתונים ותיקיית תמונות משלו בדרייב, ואין גישה בין מנהלים. */
var TABS = ['sites', 'emps', 'shifts', 'events'];
var BRAND = 'RSY Security Group LTD';
var MAX_FAR = 300; // מטרים, ברירת מחדל

function doGet(e) {
  var t = HtmlService.createTemplateFromFile('App');
  t.role = e && e.parameter && e.parameter.p === 'manager' ? 'm' : 'w';
  return t.evaluate().setTitle(BRAND)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* הכניסה של האפליקציה העצמאית (מסך הבית). אותן בדיקות הרשאה כמו ב-api */
function doPost(e) {
  var q = null; try { q = JSON.parse(e.postData.contents); } catch (x) {}
  return ContentService.createTextOutput(JSON.stringify(api(q))).setMimeType(ContentService.MimeType.JSON);
}

function api(req) {
  try {
    T_ = null;
    var a = String(req && req.a), f = OPEN_.hasOwnProperty(a) ? OPEN_[a] : null;
    if (f) return { ok: true, d: f(req) };
    var who = auth_(req.token);
    if (!who) return { ok: false, login: true, err: 'צריך להתחבר מחדש' };
    var set = who.role === 'm' ? MANAGER_ : WORKER_;
    if (!set.hasOwnProperty(a)) return { ok: false, err: 'אין הרשאה' };
    return { ok: true, d: set[a](req, who) };
  } catch (x) {
    return { ok: false, user: !!(x && x.user), err: x && x.user ? x.message : 'תקלה זמנית, אפשר לנסות שוב', dbg: x && x.user ? undefined : String(x) };
  }
}
function fail_(m) { var e = new Error(m); e.user = true; throw e; }

/* ---------- אחסון ---------- */
function P_() { return PropertiesService.getScriptProperties(); }
function lock_(f) { var l = LockService.getScriptLock(); l.waitLock(25000); try { return f(); } finally { SpreadsheetApp.flush(); l.releaseLock(); } }
/* המנהל שהבקשה הנוכחית שייכת אליו. כל קריאה וכתיבה עוברות דרכו, וזה מה שמפריד בין מנהלים */
var T_ = null, SS_ = {};
function ss_() { if (!T_) throw new Error('no manager'); return SS_[T_.ss] || (SS_[T_.ss] = SpreadsheetApp.openById(T_.ss)); }
function mgr_(id) { return JSON.parse(P_().getProperty('m:' + id) || 'null'); }
function mgrs_() { var a = P_().getProperties(); return Object.keys(a).filter(function (k) { return k.indexOf('m:') === 0; }).map(function (k) { return JSON.parse(a[k]); }); }
function putMgr_(o) { P_().setProperty('m:' + o.id, JSON.stringify(o)); }
/* מאיזה טלפון של עובד מגיעים לאיזה מנהל: רשימה של "מנהל.עובד" */
function widx_(phone) { return JSON.parse(P_().getProperty('w:' + phone) || '[]'); }
function reidx_(eid, from, to) {
  var k = T_.id + '.' + eid, l;
  if (from) { l = widx_(from).filter(function (x) { return x !== k; }); if (l.length) P_().setProperty('w:' + from, JSON.stringify(l)); else P_().deleteProperty('w:' + from); }
  if (to) { l = widx_(to).filter(function (x) { return x !== k; }); l.push(k); P_().setProperty('w:' + to, JSON.stringify(l)); }
}
function rows_(t, max) {
  var s = ss_().getSheetByName(t), n = s.getLastRow();
  if (!n) return [];
  var from = t === 'events' ? Math.max(1, n - (max || 60) + 1) : 1;
  return s.getRange(from, 1, n - from + 1, 2).getValues().filter(function (r) { return r[0]; }).map(function (r) { return JSON.parse(r[1]); });
}
function find_(t, id) {
  if (t === 'events') { var s = ss_().getSheetByName(t), r = rowOf_(s, id); return r ? JSON.parse(s.getRange(r, 2, 1, 1).getValues()[0][0]) : null; }
  return rows_(t).filter(function (o) { return o.id === id; })[0] || null;
}
function rowOf_(s, id) {
  var n = s.getLastRow(); if (!n) return 0;
  var v = s.getRange(1, 1, n, 1).getValues();
  for (var i = 0; i < n; i++) if (v[i][0] === id) return i + 1;
  return 0;
}
function put_(t, o) {
  var s = ss_().getSheetByName(t), r = rowOf_(s, o.id), j = JSON.stringify(o);
  if (r) s.getRange(r, 2).setValue(j); else s.appendRow(t === 'events' ? [o.id, j, o.s || ''] : [o.id, j]);
}
function drop_(t, id) { var s = ss_().getSheetByName(t), r = rowOf_(s, id); if (r) s.deleteRow(r); }
function bump_() { P_().setProperty('rev:' + T_.id, Utilities.getUuid()); }
function folder_() {
  var k = 'dir:' + T_.id, id = P_().getProperty(k);
  if (id) return DriveApp.getFolderById(id);
  var f = DriveApp.createFolder('RSY סיורים, תמונות - ' + T_.name); P_().setProperty(k, f.getId()); return f;
}
function img_(data, name) {
  var m = /^data:image\/jpeg;base64,([A-Za-z0-9+\/=]+)$/.exec(String(data || ''));
  if (!m || m[1].length > 900000) fail_('התמונה לא תקינה');
  return folder_().createFile(Utilities.newBlob(Utilities.base64Decode(m[1]), 'image/jpeg', name + '.jpg')).getId();
}
function thumb_(d) { d = String(d || ''); return /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(d) && d.length < 4300 ? d : ''; }

/* ---------- כניסה ---------- */
function hex_(b) { return b.map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join(''); }
function hash_(pw, salt) {
  var h = salt + pw;
  for (var i = 0; i < 300; i++) h = hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + salt, Utilities.Charset.UTF_8));
  return h;
}
function sha_(s) { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)); }
function secret_() { var s = P_().getProperty('key'); if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); P_().setProperty('key', s); } return s; }
function sign_(s) { return hex_(Utilities.computeHmacSha256Signature(s, secret_())); }
function token_(role, id, salt) { var p = [role, id, salt.slice(0, 8), Date.now() + 180 * 864e5].join('|'); return p + '|' + sign_(p); }
function auth_(t) {
  var p = String(t || '').split('|'); if (p.length !== 5) return null;
  if (sign_(p.slice(0, 4).join('|')) !== p[4] || +p[3] < Date.now()) return null;
  var w = p[1].split('.'), o = mgr_(w[0]); if (!o) return null; T_ = o;
  if (p[0] === 'm') return o.salt.slice(0, 8) === p[2] ? { role: 'm', o: o } : null;
  var e = find_('emps', w[1]); return e && e.salt.slice(0, 8) === p[2] ? { role: 'w', e: e } : null;
}
function tel_(s) { return String(s || '').replace(/\D/g, '').replace(/^972/, '0'); }
function txt_(s, n) { return String(s == null ? '' : s).trim().slice(0, n); }
function throttle_(k) {
  var c = CacheService.getScriptCache(), n = +(c.get('f' + k) || 0);
  if (n >= 8) fail_('יותר מדי ניסיונות. אפשר לנסות שוב בעוד 10 דקות');
  return { bad: function (m) { c.put('f' + k, String(n + 1), 600); fail_(m || 'שם המשתמש או הסיסמה לא נכונים'); }, good: function () { c.remove('f' + k); } };
}
function pwOk_(p) { p = String(p || ''); if (p.length < 6) fail_('הסיסמה צריכה לפחות 6 תווים'); return p; }
function setPw_(o, pw) { o.salt = Utilities.getUuid(); o.pw = hash_(pw, o.salt); }
function byPhone_(phone) { return mgrs_().filter(function (m) { return m.phone === phone; })[0] || null; }
function few_(k, max, sec, m) { var c = CacheService.getScriptCache(), n = +(c.get(k) || 0); if (n >= max) fail_(m); c.put(k, String(n + 1), sec); }
function mailOk_(m) { m = txt_(m, 120); if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(m)) fail_('כתובת המייל לא תקינה'); return m; }

var OPEN_ = {
  hello: function () { return { ready: true }; },
  /* כל מי שיש לו את קישור הניהול יכול להירשם, ומקבל מערכת ריקה משלו */
  signup: function (r) {
    var name = txt_(r.name, 60), phone = tel_(r.phone), pw = String(r.pw || '');
    if (!name || phone.length < 9) fail_('צריך שם ומספר טלפון מלא');
    var mail = mailOk_(r.mail); pwOk_(pw);
    return lock_(function () {
      if (byPhone_(phone)) fail_('הטלפון הזה כבר רשום. אפשר להיכנס, או לאפס סיסמה');
      few_('signups', 20, 3600, 'יותר מדי הרשמות בשעה האחרונה. אפשר לנסות שוב מאוחר יותר');
      var o = { id: 'm' + Utilities.getUuid().slice(0, 12), name: name, phone: phone, mail: mail, sum: '21' }, s = SpreadsheetApp.create('RSY סיורים, נתונים - ' + name);
      TABS.forEach(function (t) { s.insertSheet(t); });
      o.ss = s.getId(); setPw_(o, pw); putMgr_(o); T_ = o; timer_(); bump_();
      return { token: token_('m', o.id, o.salt) };
    });
  },
  login: function (r) {
    var phone = tel_(r.phone), role = r.role === 'm' ? 'm' : 'w', g = throttle_(role + phone), pw = String(r.pw || ''), o, hit = null;
    if (role === 'm') { o = byPhone_(phone); if (o && hash_(pw, o.salt) === o.pw) hit = { id: o.id, salt: o.salt }; }
    else widx_(phone).some(function (k) {
      var x = k.split('.'); T_ = mgr_(x[0]); if (!T_) return false;
      var e = find_('emps', x[1]); if (e && hash_(pw, e.salt) === e.pw) hit = { id: k, salt: e.salt }; return !!hit;
    });
    if (!hit) g.bad();
    g.good();
    return { token: token_(role, hit.id, hit.salt) };
  },
  /* שכחתי סיסמה: קוד בן 6 ספרות למייל של המנהל, תקף ל-15 דקות. התשובה זהה גם אם הטלפון לא רשום */
  forgot: function (r) {
    var phone = tel_(r.phone); if (phone.length < 9) fail_('צריך מספר טלפון מלא');
    few_('fg' + phone, 3, 3600, 'כבר נשלחו כמה קודים. אפשר לנסות שוב בעוד שעה');
    var o = byPhone_(phone); if (!o) return;
    if (MailApp.getRemainingDailyQuota() < 1) fail_('אי אפשר לשלוח מייל כרגע. אפשר לנסות שוב מחר');
    var code = ('00000' + parseInt(Utilities.getUuid().slice(0, 8), 16) % 1000000).slice(-6);
    CacheService.getScriptCache().put('rc' + o.id, sha_(o.id + code), 900);
    MailApp.sendEmail(o.mail, 'קוד לאיפוס הסיסמה: ' + code, 'הקוד לאיפוס הסיסמה שלך הוא ' + code + '\nהוא תקף ל-15 דקות. אם לא ביקשת אותו, אפשר להתעלם מהמייל.', { name: BRAND });
  },
  reset: function (r) {
    var phone = tel_(r.phone), g = throttle_('rs' + phone), pw = pwOk_(r.pw), o = byPhone_(phone), c = CacheService.getScriptCache(), h = o && c.get('rc' + o.id);
    if (!h || h !== sha_(o.id + String(r.code || '').replace(/\D/g, ''))) g.bad('הקוד לא נכון, או שעבר הזמן שלו');
    return lock_(function () {
      o = mgr_(o.id); setPw_(o, pw); putMgr_(o); c.remove('rc' + o.id); c.remove('fm' + phone); g.good();
      return { token: token_('m', o.id, o.salt) };
    });
  }
};

/* ---------- מנהל ---------- */
function url_() { try { return ScriptApp.getService().getUrl() || ''; } catch (e) { return ''; } }
var MANAGER_ = {
  state: function (r, w) {
    var rev = P_().getProperty('rev:' + T_.id);
    if (r.rev && r.rev === rev) return { same: true };
    return {
      rev: rev, url: url_(), me: { name: w.o.name, phone: w.o.phone, mail: w.o.mail, sum: w.o.sum }, date: opDate_(Date.now()),
      sites: rows_('sites'), events: rows_('events').reverse(), shifts: rows_('shifts'),
      emps: rows_('emps').map(function (e) { return { id: e.id, first: e.first, last: e.last, age: e.age, phone: e.phone, days: e.days, by: e.by || {} }; })
    };
  },
  geocode: function (r) {
    var g = Maps.newGeocoder().setLanguage('he').setRegion('il').geocode(txt_(r.addr, 200));
    if (g.status !== 'OK' || !g.results.length) return null;
    var x = g.results[0]; return { lat: x.geometry.location.lat, lng: x.geometry.location.lng, found: x.formatted_address };
  },
  saveSite: function (r) {
    var s = r.site || {}, name = txt_(s.name, 80), addr = txt_(s.addr, 160);
    if (!name || !addr) fail_('צריך למלא שם וכתובת');
    var lat = s.lat == null ? null : +s.lat, lng = s.lng == null ? null : +s.lng;
    if (lat !== null && !(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) fail_('המיקום לא תקין');
    var file = s.pic ? img_(s.pic, 'אתר ' + name) : null;
    return lock_(function () {
      var o = s.id ? find_('sites', s.id) : null; if (s.id && !o) fail_('האתר כבר נמחק');
      o = o || { id: 's' + Utilities.getUuid().slice(0, 12) };
      o.name = name; o.addr = addr; o.lat = lat; o.lng = lng; o.note = txt_(s.note, 1000);
      o.far = Math.min(5000, Math.max(50, +s.far || MAX_FAR));
      o.steps = (s.steps || []).map(function (x) { return txt_(x, 300); }).filter(String).slice(0, 40);
      var old = {}; (o.proof || []).forEach(function (p) { old[p.id] = p; });
      o.proof = (s.proof || []).slice(0, 10).map(function (p) {
        var k = p.k === 'qr' ? 'qr' : 'pic', was = old[p.id], n = { id: was ? was.id : 'p' + Utilities.getUuid().slice(0, 12), k: k, name: txt_(p.name, 60) };
        if (k === 'qr') n.key = was && was.key || Utilities.getUuid(); return n;
      });
      if (!o.proof.length) fail_('צריך לבחור לפחות דבר אחד שהעובד מצלם');
      if (file) { o.pic = file; o.thumb = thumb_(s.thumb); }
      put_('sites', o); bump_(); return o.id;
    });
  },
  delSite: function (r) {
    return lock_(function () {
      rows_('emps').forEach(function (e) {
        var ch = false; Object.keys(e.days).forEach(function (d) { var n = e.days[d].filter(function (i) { return i !== r.id; }); if (n.length !== e.days[d].length) { e.days[d] = n; ch = true; } });
        if (ch) put_('emps', e);
      });
      drop_('sites', r.id); bump_();
    });
  },
  saveEmp: function (r) {
    var e = r.emp || {}, phone = tel_(e.phone), first = txt_(e.first, 40), pw = String(e.pw || '');
    if (!first || phone.length < 9) fail_('צריך שם פרטי ומספר טלפון מלא');
    if (!e.id || pw) pwOk_(pw);
    return lock_(function () {
      var all = rows_('emps'); if (all.some(function (x) { return x.phone === phone && x.id !== e.id; })) fail_('כבר יש עובד עם הטלפון הזה');
      var o = e.id ? all.filter(function (x) { return x.id === e.id; })[0] : { id: 'w' + Utilities.getUuid().slice(0, 12) }; if (!o) fail_('העובד כבר נמחק');
      var was = o.phone, me = T_; // אותו עובד אצל שני מנהלים: הסיסמה קובעת לאיזה מהם נכנסים, אז היא חייבת להיות שונה
      if (pw) { var same = widx_(phone).some(function (k) { var x = k.split('.'); if (x[0] === me.id) return false; T_ = mgr_(x[0]); var y = T_ && find_('emps', x[1]); return !!y && hash_(pw, y.salt) === y.pw; }); T_ = me; if (same) fail_('צריך לבחור סיסמה אחרת לעובד הזה'); }
      var ok = {}; rows_('sites').forEach(function (s) { ok[s.id] = 1; });
      o.first = first; o.last = txt_(e.last, 40); o.age = txt_(e.age, 3); o.phone = phone; o.days = {}; o.by = {}; o.mod = Date.now();
      var td = opDate_(Date.now()), D = e.days || {};
      Object.keys(D).filter(function (d) { return /^[0-6]$/.test(d) || (/^\d{4}-\d\d-\d\d$/.test(d) && d >= td); }).slice(0, 60).forEach(function (d) {
        o.days[d] = (D[d] || []).filter(function (i, k, a) { return ok[i] && a.indexOf(i) === k; });
        var b = (e.by || {})[d] || {}; o.by[d] = {};
        o.days[d].forEach(function (i) { if (/^([01]\d|2[0-3]):[0-5]\d$/.test(b[i])) o.by[d][i] = b[i]; });
      });
      if (pw) setPw_(o, pw);
      put_('emps', o); if (was !== phone) reidx_(o.id, was, phone); bump_(); return o.id;
    });
  },
  delEmp: function (r) { return lock_(function () { var e = find_('emps', r.id); drop_('shifts', r.id); drop_('emps', r.id); if (e) reidx_(e.id, e.phone, ''); bump_(); }); },
  endShift: function (r) { return lock_(function () { drop_('shifts', r.id); bump_(); }); },
  saveMe: function (r) {
    var name = txt_(r.name, 60), phone = tel_(r.phone), mail = mailOk_(r.mail); if (!name || phone.length < 9) fail_('צריך שם ומספר טלפון מלא');
    if (r.pw) { pwOk_(r.pw); var g = throttle_('pw' + T_.id); if (hash_(String(r.old || ''), T_.salt) !== T_.pw) g.bad('הסיסמה הנוכחית לא נכונה'); g.good(); }
    return lock_(function () {
      var o = mgr_(T_.id), x = byPhone_(phone); if (x && x.id !== o.id) fail_('הטלפון הזה כבר רשום אצל מנהל אחר');
      o.mail = mail; if (r.sum === '' || /^([01]?\d|2[0-3])$/.test(r.sum)) o.sum = String(r.sum); o.name = name; o.phone = phone; if (r.pw) setPw_(o, String(r.pw));
      putMgr_(o); T_ = o; bump_(); return { token: token_('m', o.id, o.salt) };
    });
  },
  history: function (r) { // הביקורים האחרונים באתר
    var s = ss_().getSheetByName('events'), n = s.getLastRow(), out = []; if (!n) return out;
    var v = s.getRange(1, 3, n, 1).getValues();
    for (var i = n - 1; i >= 0 && out.length < 6; i--) if (v[i][0] === r.id) { var e = JSON.parse(s.getRange(i + 1, 2, 1, 1).getValues()[0][0]); if (e.shots || e.type === 'miss') out.push(e); }
    return out;
  },
  photo: function (r) {
    var o = find_(r.t === 'sites' ? 'sites' : 'events', r.id), pid = o && (r.t === 'sites' ? o.pic : (o.shots && o.shots[+r.n || 0] || {}).pic); if (!pid) return '';
    return 'data:image/jpeg;base64,' + Utilities.base64Encode(DriveApp.getFileById(pid).getBlob().getBytes());
  }
};

/* ---------- עובד ---------- */
function dist_(a, b, c, d) { var r = Math.PI / 180, x = Math.pow(Math.sin((c - a) * r / 2), 2) + Math.cos(a * r) * Math.cos(c * r) * Math.pow(Math.sin((d - b) * r / 2), 2); return Math.round(12742000 * Math.asin(Math.sqrt(x))); }
/* יום עבודה מתחיל ב-04:00, כדי שמשמרת לילה שנמשכת אחרי חצות תישאר באותו יום */
var NIGHT_ = 4 * 36e5;
function opDate_(t) { return Utilities.formatDate(new Date(t - NIGHT_), 'Asia/Jerusalem', 'yyyy-MM-dd'); }
function opDay_(t) { return +Utilities.formatDate(new Date(t - NIGHT_), 'Asia/Jerusalem', 'u') % 7; }
function plan_(e, t) { var k = opDate_(t); if (!e.days[k]) k = opDay_(t); return { ids: e.days[k] || [], by: (e.by || {})[k] || {} }; }
function today_(e) {
  var m = {}; rows_('sites').forEach(function (s) { m[s.id] = s; });
  return plan_(e, Date.now()).ids.map(function (i) { return m[i]; }).filter(Boolean).map(function (s) {
    return { id: s.id, name: s.name, addr: s.addr, lat: s.lat, lng: s.lng, far: s.far, note: s.note, steps: s.steps, thumb: s.thumb, proof: s.proof.map(function (p) { return { id: p.id, k: p.k, name: p.name, qh: p.key ? sha_('PATROL:' + p.key) : '' }; }) };
  });
}
var WORKER_ = {
  state: function (r, w) {
    var h = find_('shifts', w.e.id);
    if (h && Date.now() - h.t > 18 * 36e5) { // סיור שנשכח פתוח מאתמול
      lock_(function () { drop_('shifts', w.e.id); put_('events', { id: 'e' + Utilities.getUuid(), at: Date.now(), type: 'lost', who: nm_(w.e), site: h.stops[h.i].name, s: h.stops[h.i].id }); bump_(); }); h = null;
    }
    return { name: w.e.first, day: opDay_(Date.now()), today: today_(w.e), shift: h };
  },
  /* כל פעולה מגיעה עם מזהה משלה, כך ששליחה חוזרת אחרי ניתוק לא נרשמת פעמיים */
  act: function (r, w) {
    var up = {}, last = null, ev = null, e = w.e, type = String(r.type), id = 'a' + txt_(r.id, 40);
    if ((type === 'done' || type === 'report') && !find_('events', id)) (r.shots || []).slice(0, 10).forEach(function (x) { up[x.id] = { pic: img_(x.photo, nm_(e)), thumb: thumb_(x.thumb), code: txt_(x.code, 100) }; });
    var res = lock_(function () {
      if (find_('events', id)) return { dup: true };
      var h = find_('shifts', e.id), s, now = Date.now(), at = Math.min(now, +r.at || now);
      ev = { id: id, at: at, type: type, who: nm_(e), e: e.id }; if (now - at > 3e5) ev.late = true;
      if (type === 'drive') {
        if (!h) { var stops = today_(e).map(function (x) { delete x.thumb; return x; }); if (!stops.length) fail_('אין אתרים להיום'); h = { id: e.id, t: now, i: 0, step: 'drive', stops: stops }; ev.type = 'start'; ev.to = stops[0].name; }
        else { if (h.step !== 'ready') fail_('סדר הפעולות השתנה'); ev.type = 'leave'; ev.site = h.stops[h.i - 1].name; ev.to = h.stops[h.i].name; last = h.last; h.step = 'drive'; }
        put_('shifts', h);
      } else if (type === 'arrive') {
        if (!h || h.step !== 'drive') fail_('סדר הפעולות השתנה');
        s = h.stops[h.i]; ev.site = s.name; ev.s = s.id;
        if (r.lat == null) { ev.far = true; ev.loc = 'העובד המשיך בלי לשתף מיקום'; }
        else {
          ev.lat = +r.lat; ev.lng = +r.lng; var acc = Math.round(+r.acc || 0);
          if (s.lat == null) ev.loc = 'המיקום התקבל, אבל לאתר לא הוגדר מיקום להשוואה';
          else { var m = dist_(ev.lat, ev.lng, s.lat, s.lng); ev.far = m - Math.min(acc, 200) > s.far; ev.loc = (ev.far ? 'אזהרה, המיקום הוא ' : 'מיקום מאומת, ') + (m < 1000 ? m + ' מטר' : (m / 1000).toFixed(1) + ' ק"מ') + ' מהאתר'; }
        }
        h.step = 'on'; put_('shifts', h);
      } else if (type === 'done') {
        if (!h || h.step !== 'on') fail_('סדר הפעולות השתנה');
        s = h.stops[h.i]; ev.site = s.name; ev.s = s.id; ev.note = txt_(r.note, 1000);
        ev.shots = s.proof.map(function (p) {
          var u = up[p.id]; if (!u) fail_('חסרה תמונה: ' + (p.name || s.name));
          return { k: p.k, name: p.name, pic: u.pic, thumb: u.thumb, ok: p.k !== 'qr' || (!!u.code && sha_(u.code) === p.qh) };
        });
        h.last = { note: ev.note, shots: ev.shots.map(function (x) { return { k: x.k, name: x.name, pic: x.pic, ok: x.ok }; }) }; h.i++;
        if (h.i >= h.stops.length) { ev.type = 'end'; last = h.last; drop_('shifts', e.id); } else { h.step = 'ready'; put_('shifts', h); }
      } else if (type === 'report') {
        ev.note = txt_(r.note, 1000); if (!ev.note && !Object.keys(up).length) fail_('צריך לכתוב מה קרה או לצרף תמונה');
        if (h) { s = h.stops[h.i]; ev.site = (h.step === 'on' ? '' : 'בדרך אל ') + s.name; ev.s = s.id; }
        ev.shots = Object.keys(up).map(function (k) { return { k: 'pic', name: '', pic: up[k].pic, thumb: up[k].thumb, ok: true }; });
        if (r.lat != null) { ev.lat = +r.lat; ev.lng = +r.lng; }
        last = { note: ev.note, shots: ev.shots };
      } else fail_('פעולה לא מוכרת');
      put_('events', ev); bump_(); return {};
    });
    if (!res.dup && ev && ev.type !== 'done') try { mail_(ev, last); } catch (x) { console.error(x); }
    return res;
  }
};
function nm_(e) { return (e.first + ' ' + (e.last || '')).trim(); }
function line_(v) {
  return { start: v.who + ' יצא לדרך אל ' + v.to, arrive: v.who + ' הגיע אל ' + v.site, leave: v.who + ' סיים ויצא מ' + v.site + ' אל ' + v.to, report: 'אירוע אצל ' + v.who + (v.site ? ', ' + v.site : ''), miss: v.who + ' לא הגיע אל ' + v.site + ' עד ' + v.by, end: v.who + ' סיים את ' + v.site + ' והשלים את הסיור' }[v.type];
}
function mail_(v, last) {
  var o = T_, left = MailApp.getRemainingDailyQuota(); var urgent = v.type === 'report' || v.type === 'miss' || v.far; if (!o || left < 1 || (left < 15 && !urgent)) return; // שומרים מיילים להתראות דחופות
  var b = [Utilities.formatDate(new Date(v.at), 'Asia/Jerusalem', 'HH:mm dd/MM/yyyy') + (v.late ? ' (נשלח באיחור, לא הייתה קליטה)' : ''), line_(v)], opt = { name: BRAND }, bad = v.far || v.type === 'miss';
  if (v.loc) b.push(v.loc);
  if (v.lat != null) b.push('https://www.google.com/maps?q=' + v.lat + ',' + v.lng);
  if (last) {
    last.shots.forEach(function (x, i) {
      if (!x.ok) bad = true;
      b.push((x.k === 'qr' ? 'ברקוד' : 'תמונה') + ' ' + (i + 1) + (x.name ? ', ' + x.name : '') + ': ' + (x.k !== 'qr' ? 'צולמה' : x.ok ? 'תואם לאתר' : 'לא זוהה בתמונה'));
    });
    if (last.note) b.push('הערת העובד: ' + last.note);
    opt.attachments = last.shots.map(function (x) { return DriveApp.getFileById(x.pic).getBlob(); });
  }
  if (left === 15) b.push('', 'המכסה היומית של גוגל כמעט נגמרה. עד שהיא מתחדשת יישלחו רק התראות דחופות, וכל השאר מופיע במסך הניהול.');
  MailApp.sendEmail(o.mail, (v.type === 'report' ? 'דחוף: ' : bad ? 'לבדיקה: ' : '') + line_(v), b.join('\n'), opt);
}

/* ---------- שעון: רץ לבד כל 10 דקות, בודק מי לא הגיע בזמן ושולח סיכום יומי ---------- */
function timer_() {
  if (!ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'tick'; })) ScriptApp.newTrigger('tick').timeBased().everyMinutes(10).create();
}
function tick() {
  var c = CacheService.getScriptCache(); if (c.get('tick')) return; c.put('tick', '1', 240);
  mgrs_().forEach(function (m) { T_ = m; try { tickOne_(); } catch (x) { console.error(x); } });
}
function tickOne_() {
  var now = Date.now(), hms = Utilities.formatDate(new Date(now - NIGHT_), 'Asia/Jerusalem', 'HH:mm:ss').split(':');
  var start = now - ((+hms[0] * 60 + +hms[1]) * 60 + +hms[2]) * 1000, day = opDate_(now); // תחילת יום העבודה, 04:00
  var names = {}, emps = rows_('emps'), out = []; if (!emps.length) return;
  var evs = rows_('events', 600);
  rows_('sites').forEach(function (s) { names[s.id] = s.name; });
  var came = function (e, i, from) { return evs.some(function (v) { return v.e === e && v.s === i && v.type === 'arrive' && v.at >= from; }); };
  emps.forEach(function (e) {
    var p = plan_(e, now);
    p.ids.forEach(function (i) {
      if (!p.by[i] || !names[i]) return;
      var h = p.by[i].split(':'), off = (+h[0] * 60 + +h[1] - 240 + 1440) % 1440, due = start + off * 6e4, id = 'm' + day + e.id + i;
      if (now < due || now - due > 3 * 36e5 || (e.mod || 0) > due || came(e.id, i, start) || evs.some(function (v) { return v.id === id; })) return;
      out.push({ id: id, at: now, type: 'miss', who: nm_(e), e: e.id, s: i, site: names[i], by: p.by[i] });
    });
  });
  if (out.length) {
    lock_(function () { out.forEach(function (v) { put_('events', v); }); bump_(); });
    out.forEach(function (v) { try { mail_(v); } catch (x) { console.error(x); } });
  }
  var o = T_, sk = 'sum:' + T_.id, today = Utilities.formatDate(new Date(now), 'Asia/Jerusalem', 'yyyy-MM-dd');
  if (o.sum !== '' && +Utilities.formatDate(new Date(now), 'Asia/Jerusalem', 'H') === +o.sum && P_().getProperty(sk) !== today) {
    P_().setProperty(sk, today); summary_(o, now, evs.concat(out), emps, names, start, came);
  }
}
function summary_(o, now, evs, emps, names, start, came) {
  var L = evs.filter(function (v) { return v.at > now - 864e5; }), b = [], t = function (v) { return Utilities.formatDate(new Date(v.at), 'Asia/Jerusalem', 'HH:mm'); };
  emps.forEach(function (e) {
    var a = L.filter(function (v) { return v.e === e.id && (v.type === 'arrive' || v.type === 'miss' || v.type === 'report'); }), left = plan_(e, now).ids.filter(function (i) { return names[i] && !came(e.id, i, start); });
    if (!a.length && !left.length) return;
    b.push(nm_(e)); a.forEach(function (v) { b.push('  ' + t(v) + ' ' + (v.type === 'arrive' ? 'הגיע אל ' + v.site + (v.far ? ' (המיקום לא אומת)' : '') : v.type === 'miss' ? 'לא הגיע בזמן אל ' + v.site : 'דיווח על אירוע: ' + v.note)); });
    if (left.length) b.push('  עוד לא ביקר היום: ' + left.map(function (i) { return names[i]; }).join(', '));
    b.push('');
  });
  if (b.length && MailApp.getRemainingDailyQuota() > 0) MailApp.sendEmail(o.mail, 'סיכום סיורים יומי, ' + Utilities.formatDate(new Date(now), 'Asia/Jerusalem', 'dd/MM'), '24 השעות האחרונות\n\n' + b.join('\n'), { name: BRAND });
}
