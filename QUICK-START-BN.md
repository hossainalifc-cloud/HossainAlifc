# Hossain Ali Website v1.5.0 — সহজ বাংলা সেটআপ গাইড

## ১. Windows-এ ওয়েবসাইট চালু করুন

1. `hossain-ali-website-v1.4-admin-first-final.zip` Extract করুন।
2. Windows-এ Node.js LTS ইনস্টল করুন: https://nodejs.org/
3. Extract করা project folder-এর `start_windows.bat`-এ Double Click করুন।
4. কালো Command Window খোলা রাখুন। সেখানে `http://localhost:5173` দেখালে Chrome-এ ওই ঠিকানা খুলুন।
5. Admin Login Screen: `http://localhost:5173/admin`

`index.html`-এ Double Click করে চালাবেন না। Local server চালিয়ে `localhost` URL ব্যবহার করুন।

## ২. Admin Dashboard চালু করতে Supabase সংযোগ

Admin login-এ আপনার নিজের Supabase Auth account-এর email/password লাগবে। কোনো default বা built-in password নেই।

1. https://supabase.com-এ sign in করে একটি Project তৈরি করুন।
2. Project-এর SQL Editor খুলুন। এই project-এর `supabase/schema.sql` ফাইলের সম্পূর্ণ SQL একবারে run করুন।
3. Project Settings → API থেকে Project URL এবং `anon` / publishable public key নিন।
4. Project folder-এর `config.js` খুলে placeholder values বদলান:

   ```js
   window.SITE_CONFIG = {
     SUPABASE_URL: "https://YOUR-PROJECT.supabase.co",
     SUPABASE_ANON_KEY: "YOUR_PUBLIC_ANON_KEY",
     STORAGE_BUCKET: "site-media"
   };
   ```

   `service_role` key কখনো `config.js`, HTML বা browser JavaScript-এ দেবেন না।

5. Supabase → Authentication → Users থেকে নিজের email দিয়ে user তৈরি করুন।
6. ওই user-এর UUID copy করুন। SQL Editor-এ এই query-তে UUID বসিয়ে run করুন:

   ```sql
   insert into public.admin_users(user_id)
   values ('YOUR-AUTH-USER-UUID');
   ```

7. Supabase → Authentication → URL Configuration-এ `http://localhost:5173/**` এবং আপনার live domain-এর URL অনুমোদন করুন।
8. লোকাল সাইট refresh করে `/admin`-এ নিজের Supabase email/password দিয়ে login করুন।

**গুরুত্বপূর্ণ:** Supabase সংযোগ না করলে public preview দেখা যাবে, কিন্তু Admin login, live content saving, review moderation, inquiry, booking ও image upload online-এ কাজ করবে না।

## ৩. Admin Dashboard — কী কী নিয়ন্ত্রণ করতে পারবেন

- **Brand & Header:** ব্র্যান্ডের নাম, tagline, গোল logo/profile photo, image fit, navigation label ও footer পরিচিতি।
- **Homepage:** Hero heading, intro, CTA text/destination, statistics ও তাদের links, About preview, expertise list, hero artwork, homepage section visibility।
- **Hero Client Video / YouTube Review:** Homepage-এর Hero-এর ডান পাশে ছোট video card চালু/বন্ধ, title, subtitle, YouTube URL, custom thumbnail URL, thumbnail image upload এবং card background color নিয়ন্ত্রণ।
- **About Me:** Biography, credentials, verification URL ও working approach।
- **Services & Sub-services:** Main service ও nested child service add/edit/delete, publish/unpublish, reorder, image, detail, deliverables এবং related portfolio/service links।
- **Portfolio:** Project title, client/channel, category, duration, overview, responsibilities, challenge, strategy, verified result, cover/gallery URLs, publish status ও related services।
- **Testimonials & Reviews:** নিজের genuine testimonial manually add/edit/delete; client website form দিয়ে review জমা দিতে পারবে। Client review pending থাকবে; Admin approve করলে প্রকাশিত হবে।
- **Courses & Learning:** YouTube ও Digital Marketing course create/edit/publish।
- **Custom Homepage Sections:** নতুন homepage section, image, content, CTA, display position, publish/hide/delete।
- **Custom Pages & Navigation:** নতুন page তৈরি, publish এবং main navigation-এ দেখানো/লুকানো।
- **Blog / FAQ:** add/edit/delete/reorder/publish।
- **Media Library:** Supabase Storage-এ ছবি upload করে URL কপি করুন; logo, hero, About, service, project, course, blog ও custom section-এর image field-এ বসান।
- **Contact & Social:** Facebook, Instagram, LinkedIn, X, Pinterest, YouTube, WhatsApp, contact details ও reply notes।
- **Consultation Booking / Inquiries:** client requests দেখা ও status update।
- **Hire & Payments:** Payoneer recipient email ও secure Payoneer Payment Request URL। Email নিজে checkout নয়।
- **SEO, Site Copy & Legal:** public section headings, labels, button text, metadata, privacy policy ও terms।

## ৪. Services মেনু কীভাবে কাজ করে

Public Services dropdown-এ **শুধু main / top-level service** দেখানো হয়, sub-service-এর লম্বা তালিকা নয়। YouTube Growth & SEO এবং Digital Marketing—এই দুটি গ্রুপে মূল সার্ভিসগুলো সাজানো থাকে।

কোনো main service card বা menu item-এ click করলে সেই service-এর detail page খুলবে। ওই detail page-এর ভিতরে তার child services / options সুন্দরভাবে দেখানো হবে। ফলে navigation পরিষ্কার থাকবে, কিন্তু প্রতিটি sub-service-এর আলাদা detail page ও Admin control থাকবে।

Admin → Services & Sub-services থেকে:

1. **Add New** চাপুন।
2. Main category বানাতে Parent Service ফাঁকা রাখুন।
3. কোনো service-এর ভিতরে option বানাতে Parent Service হিসেবে সেই main service বাছুন।
4. Name, summary, full detail, deliverables, icon, image ও publish status সেট করুন।
5. **Save Item**, তারপর উপরে **Save Website Changes** চাপুন।

## ৫. Hero video review card যোগ করুন

1. Admin → Homepage খুলুন।
2. **Hero client video / YouTube review** section-এ যান।
3. `YouTube video URL` field-এ আপনার আসল YouTube video link paste করুন।
4. চাইলে custom thumbnail URL দিন, অথবা `Upload Video Thumbnail` দিয়ে JPG/PNG/WebP thumbnail upload করুন।
5. Card title, subtitle এবং background color ঠিক করুন।
6. `Show the client video card on the homepage` enable করুন।
7. **Save Changes** চাপুন।

YouTube URL না থাকলে বা Enable না করলে card public website-এ দেখাবে না। Custom thumbnail না দিলে YouTube thumbnail auto-load করার চেষ্টা করবে। Card-এ click করলে video একটি modal window-তে play হবে।

**এই project update করার সময় আপনি কোনো video URL দেননি**, তাই card default অবস্থায় hidden রাখা হয়েছে। আপনার আসল video link বসালেই এটি প্রকাশ করা যাবে।

## ৬. Service, Portfolio ও Image edit

- Service detail page-এ child service-গুলো animated option list হিসেবে দেখাবে।
- Main service navigation-এ child service দেখানো হয় না; এতে dropdown পরিষ্কার থাকে।
- Service editor থেকে portfolio project checkbox দিয়ে link করুন। Portfolio editor থেকেও সংশ্লিষ্ট service link করুন।
- Image replace করতে Media Library-তে upload করে generated public URL সংশ্লিষ্ট image field-এ paste করুন। Header logo/profile image-এর জন্য Brand & Header-এ direct upload control-ও আছে।

## ৭. Online deploy — Vercel

1. GitHub-এ নতুন repository তৈরি করে project files upload করুন। `node_modules` বা secret key upload করবেন না।
2. https://vercel.com-এ GitHub repository import করুন।
3. Build command: `npm run build`; Output Directory: `dist`।
4. Deploy-এর আগে `config.js`-এ Supabase Project URL ও public anon/publishable key বসান।
5. Deploy হওয়ার পর public domain, `/admin`, video card (যদি enable করা হয়), services, contact ও testimonials পরীক্ষা করুন। Supabase Auth redirect URL-এ live domain যোগ করুন।
6. `robots.txt` এবং `sitemap.xml`-এ placeholder domain থাকলে নিজের domain বসান।

## ৮. যাচাইয়ের অবস্থা ও সীমাবদ্ধতা

- JavaScript module syntax checks, CSS brace balance, static production build, ZIP integrity এবং local HTTP smoke checks সম্পন্ন হয়েছে।
- Local smoke test-এ homepage, `/admin`, public detail routes, CSS/JS এবং local artwork সফল HTTP response দিয়েছে।
- এই execution environment-এ Chromium headless run time-out করেছে; তাই mouse hover, modal playback, responsive visual alignment ও animation-এর full browser visual test নিশ্চিত করা যায়নি। নিজের Chrome-এ চালিয়ে এগুলো একবার দেখে নিন।
- Supabase project credentials না থাকায় live authentication, database CRUD, storage upload, review moderation ও booking submission end-to-end পরীক্ষা করা যায়নি।
- আপনার YouTube video link এই request-এ অন্তর্ভুক্ত ছিল না; video card তাই default hidden। Admin-এ URL ও enable setting আছে।
- Payoneer email নিজে payment gateway নয়। Payoneer থেকে তৈরি secure Payment Request URL বসিয়ে test না করে payment button enable করবেন না।
- Admin থেকে text, images (Media Library URL), services, portfolio, testimonials, courses, custom sections/pages, navigation, social links, SEO copy ও visibility নিয়ন্ত্রণ করা যায়। তবে নতুন ধরনের feature/widget, layout grid, theme system বা interaction code-level change ছাড়া তৈরি করা যায় না; এটি full drag-and-drop website builder নয়।

আরও detail `README.md` এবং `docs/TEST-REPORT.md`-এ আছে।


---

## নতুন অ্যাডমিন প্যানেল (v1.5.0)

**এখনই চালিয়ে দেখুন (Supabase ছাড়া):** `/admin` খুলে **Continue in local preview mode** চাপুন। সব সুবিধা কাজ করবে, তবে ডেটা শুধু এই ব্রাউজারে থাকবে। আসল ওয়েবসাইটের জন্য পরে Supabase যুক্ত করুন।

**যা যা পাবেন**

1. **All Text Editor:** ওয়েবসাইটের যেকোনো লাইন সার্চ করে বদলান।
2. **Button & Fixed Texts:** কোডে বসানো বাটনের লেখা (যেমন "Send Inquiry →") বদলান।
3. **Save → Publish:** Save করলে লেখা শুধু Draft-এ যায়। উপরের ডানদিকের সবুজ **Publish** বাটন চাপলে তবেই ওয়েবসাইটে লাইভ হয়। **Preview draft** দিয়ে আগে দেখে নিতে পারবেন।
4. **Publish & History:** আগের ভার্সনে ফিরে যান, বদলগুলো বাতিল করুন, Backup ডাউনলোড করুন।
5. **Inbox:** Inquiry, Hire Order, Consultation Booking ও Review এক জায়গায়। Status বদলান, গোপন নোট লিখুন, Reply করুন, CSV নিন।
6. **Delete করার আগে নিশ্চিতকরণ** আসে।
7. **Email Notifications (এখন বন্ধ):** পরে চালু করলে নতুন Inquiry, Order বা Booking এলে আপনার কাছে মেইল যাবে, আর ক্লায়েন্টের কাছেও অটোমেটিক মেইল যাবে। Booking Confirm করলে ক্লায়েন্ট Confirmation মেইল পাবে। মেইল ছাড়াই সবকিছু চলে।

**Email চালু করার ধাপ (পরে, একবার):** Resend অ্যাকাউন্ট ও API key নিন, `supabase functions deploy notify --no-verify-jwt` চালান, `supabase secrets set RESEND_API_KEY=... WEBHOOK_SECRET=...` দিন, `supabase/email-webhooks.sql` এডিট করে SQL Editor-এ run করুন, তারপর অ্যাডমিনে Email Notifications চালু করে **Send test email** চাপুন।

**পুরনো Supabase প্রজেক্ট থাকলে:** আপডেট হওয়া `supabase/schema.sql` আবার run করুন (বারবার run করলে সমস্যা নেই)।
