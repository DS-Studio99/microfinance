# SM BRAC PANEL — Capacitor Android App

এটা microfinance web app-এর (repo-র root-এ থাকা React app) Capacitor Android wrap।
Web app-এর source এখানে আবার দেওয়া হয়নি — সেটা repo-র root-এই আছে। এই ফোল্ডারে
শুধু Android project আর Capacitor config আছে।

- **Version:** 1.1 (versionCode 2)
- **Package:** `com.smbrac.panel`
- **App name:** SM BRAC PANEL
- **Min Android:** 8.0 (API 26), target/compile SDK 36
- **Capacitor:** `@capacitor/core`, `@capacitor/android`, `@capacitor/cli` ^9.2.1,
  `@capacitor/app` ^9.0.3 (root `package.json`-এ আছে)

## Back button আচরণ

Web app-এর `src/main.jsx`-এ `@capacitor/app`-এর `backButton` listener আছে:
ভিতরের page-এ back দিলে আগের page-এ ফেরে, Dashboard/Login-এ back দিলে app
বন্ধ না হয়ে background-এ minimize হয়।

## Build করার নিয়ম

Repo root থেকে:

```bash
npm install
```

Root-এ `.env` ফাইল বানান (আসল মান নিজের Supabase project থেকে নিন,
কখনো commit করবেন না):

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR-ANON-KEY
```

তারপর web build করে Android-এ sync করুন। `capacitor.config.json`-এর
`webDir` হলো `dist`, তাই config আর `android/` ফোল্ডার root-এ থাকলে
সবচেয়ে সহজ হয়:

```bash
cp capacitor-app/capacitor.config.json .
cp -r capacitor-app/android .
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

APK পাওয়া যাবে `android/app/build/outputs/apk/debug/`-এ।
Release/Play Store-এর জন্য নিজের keystore দিয়ে signed AAB বানাতে হবে
(keystore বা তার password কখনো repo-তে রাখবেন না)।

> দ্রষ্টব্য: `android/capacitor.settings.gradle`-এ `../node_modules/...`
> path ধরা আছে, তাই `android/` ফোল্ডারটা root-এ (node_modules-এর পাশে)
> রেখে build করাই ঠিক পদ্ধতি। `npx cap sync` চালালে এই generated
> ফাইলগুলো নিজে থেকেই update হয়ে যায়।

## যা বাদ গেছে (binary ফাইল)

আপলোড ব্যবস্থা শুধু text ফাইল নেয়, তাই binary ফাইলগুলো এখানে নেই:

- **Launcher icon PNG** (mipmap-*/ic_launcher*.png) — বদলে একই icon
  **vector XML** আকারে দেওয়া হয়েছে
  (`res/drawable/ic_launcher.xml`, `ic_launcher_foreground.xml`,
  `res/mipmap-anydpi*/ic_launcher*.xml`), তাই icon হারায়নি।
- **Splash PNG** (drawable-*/splash.png) — বদলে `res/drawable/splash.xml`
  vector layer-list দেওয়া হয়েছে (navy পটভূমি + মাঝখানে emblem)।
  আসল PNG splash চাইলে `@capacitor/assets` দিয়ে generate করা যাবে।
- **`gradle/wrapper/gradle-wrapper.jar`** — `gradle wrapper` চালালেই
  ফিরে আসবে, অথবা Android Studio দিয়ে project খুললেই তৈরি হয়ে যাবে।

কোনো `.env`, key, token বা password এই ফোল্ডারে নেই।
