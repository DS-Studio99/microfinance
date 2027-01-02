# SM Brac Panel — Microfinance Member Management

বাংলা UI-সহ মাইক্রোফাইন্যান্স সদস্য, VO, ঋণ, কিস্তি, কালেকশন, বকেয়া,
বই সংগ্রহ ও নোট ব্যবস্থাপনার ওয়েব অ্যাপ। Frontend React + Vite,
backend Supabase (Postgres, Auth, Storage), deployment Vercel।

## প্রধান সুবিধা

- সদস্য ও VO ব্যবস্থাপনা, VO enable/disable এবং পরের কিস্তির তারিখ
- আজ, আগামীকাল, পরের ৭ দিন, ১ম, ২য়, শেষ ও চলতি সালের কিস্তি রিপোর্ট
- বকেয়া, late payer ও মোট বকেয়া টাকার রিপোর্ট
- নতুন ঋণের আবেদন, বই সংগ্রহ, কালেকশন/খাতা ও নোট
- Asia/Dhaka সময় অনুযায়ী তারিখ ও চলতি সালের হিসাব
- Admin/staff role; profile ছাড়া কোনো data access নেই
- প্রতিটি user শুধু নিজের যোগ করা data edit/delete করতে পারে, তাও
  Settings-এর নিজের toggle চালু থাকলে; admin backup/restore ও
  সংশোধনের জন্য ব্যতিক্রম
- সম্পূর্ণ paginated backup, যাচাইসহ restore, restore-এর আগে cloud
  backup এবং admin-এর daily auto-backup
- Private `backups` Storage bucket; শুধু admin backup পড়তে/লিখতে পারে

## Local setup

প্রয়োজন: Node.js ও npm-এর বর্তমান LTS সংস্করণ এবং একটি Supabase project।

```bash
npm install
cp .env.example .env
npm run dev
```

`.env`-এ নিজের project-এর মান বসান:

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

`VITE_SUPABASE_ANON_KEY` browser-এ যায়; আসল সুরক্ষা RLS policy ও
public signup বন্ধ রাখা। `service_role` key, database password বা
Personal Access Token কখনো frontend `.env`, Git বা chat-এ দেবেন না।

অন্যান্য command:

```bash
npm run build
npm run lint
npm run preview
```

## নতুন Supabase project setup

> এই ধাপগুলো **নতুন/খালি project-এর জন্য**। Existing production
> project-এ baseline migration আবার চালাবেন না। Production schema
> বদলাতে হলে আগে backup নিয়ে আলাদা নতুন migration তৈরি করুন।

1. Supabase Dashboard-এ নতুন project তৈরি করুন।
2. **Authentication → Users**-এ প্রথম admin user তৈরি করুন।
   এই মুহূর্তে project-এ ঠিক একজন Auth user রাখুন, যাতে পরের
   migration তাকে দ্ব্যর্থহীনভাবে admin করতে পারে।
3. **SQL Editor**-এ ক্রমানুসারে চালান:
   1. `supabase/migrations/20270101000000_baseline_schema.sql`
   2. `supabase/migrations/20270101000100_security_roles_ownership.sql`
4. **Authentication → Sign In / Providers → Email**-এ
   **Allow new users to sign up** বন্ধ করুন। Existing user login করতে
   পারবে, কিন্তু অপরিচিত কেউ নিজে account খুলতে পারবে না।
5. **Storage**-এ `backups` bucket আছে এবং তা **Private** কিনা যাচাই করুন।
   Migration bucket তৈরি/Private করে এবং admin-only policy বসায়।
6. Project Settings/API থেকে Project URL ও anon public key নিয়ে
   local `.env` এবং Vercel Environment Variables-এ বসান।
7. App চালিয়ে admin login, সদস্য/VO data এবং Settings-এর backup
   সুবিধা যাচাই করুন।

Supabase CLI ব্যবহার করলে একই দুটি ফাইল `supabase/migrations/`-এর
ক্রমে apply হবে। CLI দিয়ে চালানোর আগেও প্রথম Auth user তৈরি ও
public signup বন্ধ করার ধাপগুলো Dashboard-এ সম্পন্ন করুন।

### একাধিক Auth user থাকলে admin seed

Security migration একাধিক Auth user থাকলে অনুমান করে admin বেছে নেয়
না। সেক্ষেত্রে SQL Editor-এ সঠিক email বসিয়ে আগে চালান:

```sql
INSERT INTO public.profiles (id, email, role)
SELECT id, email, 'admin'
FROM auth.users
WHERE email = 'admin@example.com'
ON CONFLICT (id) DO UPDATE
SET role = 'admin', email = EXCLUDED.email;
```

তারপর security migration আবার চালান।

### Staff যোগ করা

1. Dashboard-এর **Authentication → Users** থেকে staff user তৈরি করুন।
2. SQL Editor-এ তার profile যোগ করুন:

```sql
INSERT INTO public.profiles (id, email, role)
SELECT id, email, 'staff'
FROM auth.users
WHERE email = 'staff@example.com'
ON CONFLICT (id) DO UPDATE
SET role = 'staff', email = EXCLUDED.email;
```

Profile না থাকলে login হলেও app-এর data দেখা যাবে না। Staff নিজের
data edit/delete-এর toggle Settings থেকে বদলাতে পারে, কিন্তু নিজের
role বদলাতে পারে না।

## Database schema

Ordered migration দুটি:

| ক্রম | ফাইল | কাজ |
|---|---|---|
| 1 | `20270101000000_baseline_schema.sql` | `vo_groups`, `members`, `collections`, `loan_applications`, `book_collections`, `notes`, trigger, RLS ও API grant |
| 2 | `20270101000100_security_roles_ownership.sql` | `profiles`, admin/staff, owner-only edit/delete, private `backups` bucket ও Storage policy |

`supabase/archive/`-এর SQL শুধু ইতিহাস। Fresh setup-এ সেগুলো চালাবেন
না; বিস্তারিত ওই ফোল্ডারের README-তে আছে।

## Backup ও restore

- Settings থেকে admin manual JSON backup ডাউনলোড বা cloud-এ তুলতে পারে।
- Backup সব table pagination দিয়ে পড়ে; কোনো table পড়া না গেলে
  আংশিক backup তৈরি হয় না।
- নতুন backup format v2-তে version, তারিখ ও row count থাকে; পুরোনো
  `_meta`-ছাড়া v1 backup-ও restore করা যায়।
- Restore শুরুর আগে file যাচাই হয় এবং বর্তমান data-র একটি
  `pre_restore_backup_...json` cloud backup রাখা হয়।
- কোনো table restore fail হলে app “সফল” না বলে table অনুযায়ী
  ফলাফল দেখায়।
- Admin login থাকলে দিনে একবার `auto_backup_YYYY-MM-DD.json`
  তৈরি হয় এবং ১০ দিনের পুরোনো cloud backup cleanup হয়।

Restore বর্তমান row upsert করে; backup-এ নেই এমন নতুন row নিজে থেকে
মুছে ফেলে না। বড় restore-এর আগে আলাদা manual backupও ডাউনলোড করে
রাখা ভালো।

## Vercel deployment

1. Repository Vercel project-এর সঙ্গে যুক্ত করুন।
2. Environment Variables-এ `VITE_SUPABASE_URL` ও
   `VITE_SUPABASE_ANON_KEY` বসান।
3. Build command `npm run build`, output directory `dist`।
4. `main`-এ merge হলে production deployment হবে; PR-এ preview
   deployment যাচাই করে তারপর merge করুন।
5. Deploy-এর পর পুরোনো version দেখালে app পুরোপুরি বন্ধ করে আবার
   খুলুন। Service worker নতুন version পেলে একবার reload করে।

## Project structure

```text
src/
  components/   shared UI ও form modal
  hooks/        Supabase data hook
  lib/          Supabase client, Dhaka date, backup/restore
  pages/        route page
  store/        auth/profile state
public/
  manifest.json, sw.js, icon
supabase/
  migrations/   fresh setup-এর ordered SQL
  archive/      ঐতিহাসিক SQL, চালানোর জন্য নয়
```

## Development: lint, test ও build

পরিবর্তনের পর merge-এর আগে local-এ এই তিনটি চালান:

```bash
npm run lint   # code মান যাচাই (0 error থাকতে হবে)
npm test       # Vitest: Dhaka তারিখ, কিস্তির হিসাব, backup যাচাই
npm run build  # production build
```

GitHub Actions CI প্রতিটি push ও pull request-এ একই তিনটি
নিজে নিজে চালায় (`.github/workflows/ci.yml`)। CI লাল হলে
merge করবেন না — আগে কারণ ঠিক করুন।

### Commit message নিয়ম

Commit message অর্থবহ হবে, যাতে পরে দেখে বোঝা যায় কী বদলেছে।
"Auto update"-এর মতো অস্পষ্ট নাম ব্যবহার করবেন না।

- ভালো: `Step 5: code quality — lint to zero, shared kisti report`
- ভালো: `Fix current-year kisti filter to use Asia/Dhaka year`
- খারাপ: `Auto update`, `update`, `fix`

## নিরাপত্তা নোট

- Public signup বন্ধ রাখুন; নতুন user শুধু admin তৈরি করবে।
- প্রতিটি user-এর জন্য আলাদা Auth account ও profile ব্যবহার করুন।
- Repo public হলে পুরোনো Git history-তে থাকা কোনো credential
  আর গোপন ধরে নেওয়া যাবে না; প্রয়োজনে rotate করুন।
- Live database-এ SQL চালানোর আগে manual backup নিন এবং rollback
  পরিকল্পনা রাখুন।
