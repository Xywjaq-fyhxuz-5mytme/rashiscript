/* זמני: מנקה את נתוני הניסיון. התמונות עוברות לאשפה בדרייב. רק בעל המערכת, מתוך העורך. */
function resetAll() {
  var me = Session.getActiveUser().getEmail();
  if (!me || me !== Session.getEffectiveUser().getEmail()) throw new Error('רק בעל המערכת');
  var out = lock_(function () {
    var n = {}, s = ss_(), dir = P_().getProperty('dir');
    TABS.forEach(function (t) { var h = s.getSheetByName(t); n[t] = h.getLastRow(); if (n[t]) h.clear(); });
    n.pics = 0;
    if (dir) for (var it = DriveApp.getFolderById(dir).getFiles(); it.hasNext();) { it.next().setTrashed(true); n.pics++; }
    ['owner', 'key', 'sum'].forEach(function (k) { P_().deleteProperty(k); });
    bump_();
    return n;
  });
  console.log('האיפוס הושלם. נמחקו: אתרים ' + out.sites + ', עובדים ' + out.emps + ', סיורים ' + out.shifts + ', אירועים ' + out.events + ', תמונות ' + out.pics);
}
