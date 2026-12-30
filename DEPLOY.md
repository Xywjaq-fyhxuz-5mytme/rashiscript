# פריסה ועדכון

מזהה הפריסה: `AKfycbyzsg5vXHfRN5I33Sv_1i5F6HpzRic5LyC00MbnYRJpD7-dbjGeD7ZSjUvGMVAnWl0d9g`

## עדכון
1. בתיקייה apps-script: `npx @google/clasp@3 push` ואז `npx @google/clasp@3 update-deployment <מזהה הפריסה>`. אף פעם לא create-deployment, כי זה מחליף את הקישורים.
2. בתיקייה הראשית: `node build.js apps-script/App.html https://script.google.com/macros/s/AKfycbyzsg5vXHfRN5I33Sv_1i5F6HpzRic5LyC00MbnYRJpD7-dbjGeD7ZSjUvGMVAnWl0d9g/exec`
3. commit ו-push. GitHub Pages מתעדכן לבד.

הקובץ .clasp.json (מזהה הפרויקט) לא נשמר כאן. יוצרים אותו מחדש עם `clasp clone-script`.

## בדיקות
`LC_ALL=C.UTF-8 node tests/full.js apps-script 412x900` (צריך Playwright)
`node tests/tenants.js apps-script` בודק את ההפרדה בין מנהלים

## מנהלים וסיסמאות
כל מי שיש לו את קישור הניהול יכול להירשם. לכל מנהל נוצרים בדרייב גיליון נתונים ותיקיית תמונות משלו, ואין גישה בין מנהלים.
שם המשתמש הוא מספר הטלפון. מנהל ששכח סיסמה לוחץ "שכחתי סיסמה" ומקבל קוד למייל. לעובד קובע המנהל סיסמה חדשה.
המיילים של כל המנהלים יוצאים מחשבון Google אחד, ויש להם מכסה יומית משותפת.

## קישורי האפליקציה
- עובדים: https://xywjaq-fyhxuz-5mytme.github.io/rashiscript/worker/
- ניהול: https://xywjaq-fyhxuz-5mytme.github.io/rashiscript/manager/
