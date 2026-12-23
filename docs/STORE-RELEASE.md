# העלאת EasyPay ל-App Store ול-Google Play

האפליקציה לחנויות היא אותו קוד של האתר, עטוף ב-[Capacitor](https://capacitorjs.com). אין שרת ואין קוד נפרד לכל מערכת: כל שינוי באתר נכנס גם לאפליקציות אחרי `npm run cap:sync`.

| | |
| --- | --- |
| מזהה האפליקציה (Bundle ID / Application ID) | `io.github.amosha1231netizen.easypay` |
| שם בחנות | EasyPay (אפשר לשנות בחנות עצמה) |
| גרסה | `1.0.0`. ב-Android מספר הבנייה (versionCode) עולה לבד בכל ריצה של CI |
| מינימום | Android 8 (API 26), iOS 16. ב-iOS רק iPhone (אין צורך בצילומי iPad) |
| מדיניות פרטיות | `privacy.html`, יתפרסם ב-https://amosha1231-netizen.github.io/EasyPay/privacy.html |

> מזהה האפליקציה קבוע לתמיד אחרי ההעלאה הראשונה. אם רוצים מזהה אחר (למשל דומיין משלך), זה הזמן לשנות ב-`capacitor.config.json`, `android/app/build.gradle` ו-`ios/App/App.xcodeproj`.

## מה רק את/ה יכול/ה לעשות

1. **להפעיל GitHub Pages**: Settings > Pages > Source: GitHub Actions. בלי זה אין כתובת למדיניות הפרטיות, והקישורים שחברים מקבלים מהאפליקציה לא ייפתחו.
2. **חשבון Google Play Console**: https://play.google.com/console, תשלום חד-פעמי של 25$ ואימות זהות. חשבון אישי חדש צריך לעבור **בדיקה סגורה עם 12 בודקים לפחות במשך 14 יום** לפני שמותר לפרסם לכולם.
3. **חשבון Apple Developer**: https://developer.apple.com/programs, 99$ לשנה. להעלאה ל-App Store צריך **Mac עם Xcode** (או שירות בנייה בענן).
4. **מפתח העלאה ל-Android** (פעם אחת, לשמור במקום בטוח, אובדן = אי אפשר לעדכן):
   ```sh
   keytool -genkeypair -v -keystore easypay-upload.jks -alias easypay -keyalg RSA -keysize 2048 -validity 10000
   ```
   ואז ב-GitHub: Settings > Secrets and variables > Actions, להוסיף:
   - `ANDROID_KEYSTORE_BASE64`: הפלט של `base64 -w0 easypay-upload.jks`
   - `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`easypay`), `ANDROID_KEY_PASSWORD`

   מהרגע הזה כל ריצה של "Mobile apps" ב-Actions מייצרת קובץ `.aab` חתום להורדה. ב-Play Console להשאיר את **Play App Signing** מופעל (ברירת המחדל).
5. **למלא את טפסי החנויות** (הטקסטים מוכנים ב-[store-listing.md](store-listing.md)) ולשלוח לבדיקה.

## Google Play, צעד אחר צעד

1. Play Console > Create app: שם EasyPay, שפת ברירת מחדל עברית, App, Free.
2. Actions ב-GitHub > Mobile apps > הריצה האחרונה > להוריד את `easypay-android-<n>` ובתוכו `app-release.aab`.
3. Testing > Closed testing > Create release > להעלות את ה-aab. להוסיף 12+ בודקים (רשימת מיילים), לחכות 14 יום.
4. למלא: Store listing (טקסטים + צילומי מסך + אייקון 512 + Feature graphic 1024x500), Privacy policy URL, Data safety (ראו למטה), Content rating, Target audience (18+ או 13+), Ads: No.
5. אחרי 14 יום: Apply for production > Production > להעלות את אותו aab או חדש יותר.

## App Store, צעד אחר צעד (על Mac)

```sh
npm ci
npm run cap:sync
npx cap open ios
```

1. ב-Xcode: App target > Signing & Capabilities > לבחור את ה-Team שלך. ה-Bundle ID כבר מוגדר.
2. ב-App Store Connect: My Apps > + > New App, עם אותו Bundle ID.
3. ב-Xcode: Product > Archive > Distribute App > App Store Connect. בכל העלאה חדשה להעלות את Build (CURRENT_PROJECT_VERSION).
4. ב-App Store Connect: טקסטים, צילומי מסך 6.9 אינץ', Privacy Policy URL, App Privacy: "Data Not Collected", גיל 4+, ולשלוח לבדיקה. אפשר קודם TestFlight.

### סיכון ידוע ב-Apple
Apple דוחה לפעמים אפליקציות שהן "רק אתר בתוך מסגרת" (סעיף 4.2). מה שעוזר כאן: האפליקציה עובדת בלי אינטרנט (כל הקבצים בתוכה), שומרת חשבונות במכשיר ומשתמשת בחלון השיתוף של הטלפון. אם תהיה דחייה, הצעד הבא הוא להוסיף יכולות של הטלפון (למשל צילום חשבונית או אנשי קשר).

## תשובות לטפסי הפרטיות

- **Google Play, Data safety**: האפליקציה לא אוספת ולא משתפת מידע. "Does your app collect or share any of the required user data types?" → No. (המידע נשמר רק במכשיר ולא נשלח אלינו.)
- **Apple, App Privacy**: Data Not Collected.
- **הצפנה (Export compliance)**: כבר מוגדר ב-Info.plist שאין הצפנה מיוחדת, אז Apple לא תשאל.

## פקודות

| פקודה | מה היא עושה |
| --- | --- |
| `npm run build` | מעתיקה את קבצי האתר לתיקייה `www/` |
| `npm run cap:sync` | build ועדכון פרויקטי Android ו-iOS |
| `npm run cap:assets` | מייצרת מחדש אייקונים ומסך פתיחה מהתמונות ב-`assets/` |
| `npm run android:aab` | בנייה מקומית של aab (צריך Android SDK ו-`android/keystore.properties`, ראו `keystore.properties.example`) |
| `npm run ios:open` / `npm run android:open` | פתיחה ב-Xcode / Android Studio |

צריך Node 24 ומעלה (דרישה של Capacitor 9).
