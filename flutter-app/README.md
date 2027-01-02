# SM BRAC PANEL — Flutter Native (v1.1.2, full parity)

microfinance ওয়েব অ্যাপের Flutter native সংস্করণ। একই Supabase database, একই login ও data ব্যবহার করে।

## যা আছে

- Splash (navy, emblem, SM BRAC PANEL) + Login (email/password, বাংলা error)
- Dashboard: শুভেচ্ছা/তারিখ (Asia/Dhaka), মোট সদস্য/ভিও, আজ/আগামীকাল/৭ দিনের কিস্তি (সংখ্যা + টাকা), ১ম/২য়/চলতি বছর/শেষ কিস্তি বিশ্লেষণ, বকেয়া, দেরি করা সদস্য, পাওনা টাকা, আজ/আগামীকাল ঋণ ও সঞ্চয়, অন্যান্য সংখ্যা (কালেকশন/বই/নোট/খাতা)
- সদস্য তালিকা: search (নাম/সদস্য নম্বর/ফোন/ভিও), কার্ড, pull-to-refresh, যোগ/এডিট/ডিলেট
- কিস্তি: আজ / আগামীকাল / ৭ দিন পর ট্যাব, ভিও অনুযায়ী গ্রুপ, মোট টাকা
- Drawer + bottom navigation, role badge (অ্যাডমিন/স্টাফ), logout, native back button

সব হিসাব ওয়েব অ্যাপের `DashboardPage.jsx`, `lib/kisti.js`, `lib/date.js` থেকে হুবহু port করা (`lib/logic.dart`)। মাসিক কিস্তি = ঋণের ১০%।

সদস্য যোগ/এডিট/ডিলেট (ownership নিয়মসহ), ভিও তালিকা ও বিস্তারিত, সব কিস্তি রিপোর্ট (আজ/আগামীকাল/৭ দিন/১ম/২য়/চলতি বছর/শেষ), বকেয়া/লেটকারী/টোটাল পাওনা, কালেকশন, নতুন লোন, বই সংগ্রহ, নোট, খাতা, টাকা ক্যালকুলেটর, সেটিংস ও ব্যাকআপ/রিস্টোর (web-এর backup format v2-এর সঙ্গে compatible) + admin daily auto-backup।

## Package

- `com.smbrac.nativepanel` — Capacitor অ্যাপের (`com.smbrac.panel`) পাশাপাশি আলাদা অ্যাপ হিসেবে install হবে, তুলনা করা যাবে।
- Version 1.1.2 (versionCode 5), min Android 7.0 (API 24), target SDK 36।
- APK release-mode, debug key দিয়ে signed (Play Store-এর জন্য পরে release keystore লাগবে)।

## Build

Supabase URL ও anon key code-এ নেই; build-এর সময় `--dart-define` দিয়ে দিতে হয়:

```bash
flutter build apk --release --target-platform android-arm64 \
  --dart-define=SUPABASE_URL=<url> \
  --dart-define=SUPABASE_ANON_KEY=<anon key>
```

Anon key public client key; data সুরক্ষা RLS দিয়ে।

## Test

```bash
flutter test      # logic unit test (kisti/date/dashboard হিসাব)
flutter analyze
```

## Note: launcher icons

GitHub upload-এর সীমাবদ্ধতার কারণে `android/app/src/main/res/mipmap-*/ic_launcher*.png` (১৫টি PNG icon) এই folder-এ নেই। Build-এর আগে icon ফিরিয়ে আনতে হবে — যেমন `flutter_launcher_icons` package দিয়ে নিজের icon থেকে generate করা, অথবা তৈরি APK থেকে `res/mipmap-*` icon গুলো copy করা। Icon ছাড়া build ব্যর্থ হতে পারে।

প্রথমবার: `flutter pub get` চালিয়ে তারপর উপরের build command।
