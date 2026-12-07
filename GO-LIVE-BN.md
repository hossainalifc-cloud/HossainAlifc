# অনলাইন করার চেকলিস্ট (Vercel + Supabase)

এই ধাপগুলো না করলে ওয়েবসাইট খুলবে ঠিকই, কিন্তু ফর্ম আর অ্যাডমিন লগইন কাজ করবে না।

1. **Supabase প্রজেক্ট** খুলে SQL Editor-এ পুরো `supabase/schema.sql` চালান (বারবার চালানো নিরাপদ)। আগে থেকে ডাটাবেস থাকলে `supabase/migrations/20261206000000_protect_review_notes.sql`-ও একবার চালিয়ে নিন; নতুন ডাটাবেসে এটা schema.sql-এর ভেতরেই আছে।
2. Supabase → Authentication-এ নিজের অ্যাডমিন ইউজার বানান, তার UUID `admin_users` টেবিলে যোগ করুন।
3. **Vercel → Project Settings → Environment Variables**-এ এই ৪টি দিন:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY` (শুধু public/anon key। `service_role` কখনো নয়, বিল্ড সেটা আটকে দেয়)
   - `STORAGE_BUCKET` = `site-media`
   - `SITE_URL` = `https://আপনার-ডোমেইন` (শেষে স্ল্যাশ নেই)
4. Deploy করুন। বিল্ড লগে `config.js generated...` আর `Public address set to...` দেখা গেলে সব ঠিক।
5. `https://আপনার-ডোমেইন/admin` খুলে লগইন করুন, কিছু একটা এডিট করে **Publish** চাপুন, তারপর পাবলিক সাইটে দেখে নিন।
6. Contact ফর্ম থেকে একটা টেস্ট মেসেজ পাঠিয়ে Admin → Inbox-এ আসছে কিনা দেখুন।
7. (ঐচ্ছিক) ইমেইল নোটিফিকেশন চাইলে `supabase/functions/notify` আর `email-webhooks.sql` সেট করুন।
