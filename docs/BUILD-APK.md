# بناءُ APK / AAB — خطواتٌ دقيقة

> هذا الملفُّ يشرح كيف يُبنى ملفُّ أندرويد من هذا المشروع. **البناءُ
> نفسه لا يجري في بيئة الإعداد (sandbox)**: لا Java ولا Gradle ولا
> Android SDK فيها — وهي أدواتٌ تُثبَّت على جهازك لا على خادمٍ نصّيّ.

---

## ٠ · ما يلزم على جهازك

| الأداة | الإصدار | ملاحظة |
|---|---|---|
| Node.js | ≥ ١٨ | لتشغيل Capacitor |
| Java (JDK) | **١٧** | يطلبه Gradle ٨ (المرفق مع Capacitor ٦) |
| Android Studio | Hedgehog فأحدث | يجلب SDK + Build Tools + Emulator |
| Android SDK | Platform ٣٤ | من SDK Manager داخل Android Studio |

تأكّد من المتغيّرين:

```bash
echo $ANDROID_HOME          # .../Android/Sdk
java -version               # 17.x
```

---

## ١ · من المصدر إلى `www`

```bash
cd CivilDraft-main
npm install                 # devDependencies فقط (Capacitor + esbuild)
npm run build               # ← يُنتج dist/ ويقابل www في capacitor.config
```

`npm run build` يشغّل `gen-sw-core --check` (يضمن قائمةَ الكاش محدَّثة)
ثم `build-dist.js`. الناتجُ `dist/`.

> في هذه الحزمة تجد مجلّد `www/` جاهزاً إن أردت تجاوز هذه الخطوة —
> انسخه إلى جذر المشروع باسم `www`.

---

## ٢ · مزامنة منصّة أندرويد

المجلّدُ `android/` **موجودٌ في هذه الحزمة ومُهيّأٌ بالكامل** (الأيقونات،
شاشةُ البدء، الألوان، التوقيع). فلا تشغّل `npx cap add android` — سيُعيد
توليدَه ويُلغي التهيئة. المطلوبُ فقط:

```bash
npx cap sync android     # ينسخ www/ إلى android/app/src/main/assets/public
```

`android/app/src/main/assets/public` **مجلّدٌ مولَّدٌ ولا يُلتزَم**؛
إن كان غائباً فشغّل `npx cap sync android` قبل البناء، وإلّا عرض
التطبيقُ صفحةً بيضاء.

---

## ٣ · الأيقونات وشاشة البدء على أندرويد

المشروعُ يولّدها مسبقاً في `icons/android/` و`assets/`. ولأفضل نتيجة
(كلُّ الكثافات + الأيقونةُ التكيّفيّة + شاشاتُ البدء):

```bash
npx @capacitor/assets generate --android \
  --iconBackgroundColor "#0a0e18" \
  --splashBackgroundColor "#0a0e18" \
  --splashBackgroundColorDark "#0a0e18"
```

يقرأ من `assets/`:
`icon-only.png` (١٠٢٤) · `icon-foreground.png` · `icon-background.png` ·
`splash.png` · `splash-dark.png`.

وإن أردت اللصقَ اليدويّ بدل الأداة:

```
icons/android/mipmap-*/            →  android/app/src/main/res/mipmap-*/
icons/android/res/mipmap-anydpi-v26/ic_launcher*.xml
                                   →  android/app/src/main/res/mipmap-anydpi-v26/
icons/android/res/values/ic_launcher_background.xml
                                   →  android/app/src/main/res/values/
```

> ملاحظة: `mipmap-anydpi-v26` تُشير إلى `@mipmap/ic_launcher_foreground`،
> وهو موجودٌ في كلّ كثافةٍ في `icons/android/mipmap-XX/`.

---

## ٤ · البناء

```bash
# APK للتجربة (يُثبَّت مباشرة)
cd android && ./gradlew assembleDebug
#   → android/app/build/outputs/apk/debug/app-debug.apk

# نسخةٌ موقّعة للنشر
cd android && ./gradlew bundleRelease   # AAB لمتجر Play
cd android && ./gradlew assembleRelease # APK موقّع
```

أو بأمرٍ واحد من الجذر:

```bash
npm run android:apk      # build + sync + assembleDebug
npm run android:release  # build + sync + bundleRelease assembleRelease
```

---

## ٥ · التوقيع (مرّةً واحدة)

```bash
# ١) مفتاحٌ جديد (احفظه واحفظ كلمتَه — بلا نسخةٍ ثانية لا تُحدَّث)
keytool -genkey -v -keystore civildraft.keystore \
  -alias civildraft -keyalg RSA -keysize 2048 -validity 10000

# ٢) android/key.properties  (لا يُلتزَم في git)
storeFile=../civildraft.keystore
storePassword=***
keyAlias=civildraft
keyPassword=***

# ٣) في android/app/build.gradle — signingConfigs.release تقرأ الملفّ
```

المشروعُ يحمل مساعداً جاهزاً: `scripts/make-keystore.sh` (لينكس/ماك)
و`scripts/make-keystore.ps1` (ويندوز).

---

## ٦ · فحصٌ سريع بعد التثبيت

- الأيقونةُ على الشاشة الرئيسية: المخطّطُ النحاسيّ على بلاطةِ حبر —
  لا مربّعٌ أبيض.
- شاشةُ البدء: حبرٌ داكنٌ `#0a0e18` مع الرمز، بلا وميضٍ أبيض.
- الشريطُ العلويّ (StatusBar): `#0a0e18` بنصٍّ فاتح.
- الواجهةُ عربيةٌ RTL، والشريطُ السفليُّ للتنقّل يعمل، والرسمُ باللمس
  يفتح `#touchBar` بأزرار ٤٤px.
- خلفيّةُ الـWebView في `android/app/src/main/res/values/styles.xml`
  يُستحسن أن تكون `#0a0e18` لتفادي وميضِ أبيضَ قبل تحميل الصفحة.

---

## ٧ · إن فشل البناء

| الخطأ | السبب | الحل |
|---|---|---|
| `SDK location not found` | `ANDROID_HOME` غير مضبوط | `local.properties` فيه `sdk.dir=/path/to/Sdk` |
| `Unsupported class file major version` | JDK خاطئ | اضبط Gradle على JDK ١٧ |
| `Unable to find webDir "www"` | نسيتَ `npm run build` | شغّله أو انسخ `dist` باسم `www` |
| صفحةٌ بيضاء في التطبيق | `server.androidScheme` مع CSP | تأكّد أن `index.html` و`sw.js` و`src/` كلها منسوخة |
