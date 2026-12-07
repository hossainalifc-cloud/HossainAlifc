# v3.0 — Certifications & Experience সেকশন (ওয়েবসাইট + অ্যাডমিন)

## ১. ওয়েবসাইটে কী যোগ হয়েছে
হোমপেজে **Testimonials-এর ঠিক নিচে** নতুন সেকশন **"Certifications & Experience"**।

- **একই লাইনে তিনটা অপশন:** `Certifications` · `Employment History` · `Other Professional Experience`
  (মোবাইলেও তিনটা এক সারিতে থাকে, শুধু লেখা ছোট হয়)।
- যেটায় ক্লিক করবেন, নিচে সেটার কার্ডগুলো **নিজে নিজে ডান থেকে বামে চলতে থাকে** (Testimonials-এর মতো)।
  মাউস রাখলে থামে, সরালে আবার চলে। কার্ড কম হলে (যেমন Employment-এ ২টা) চলে না, সুন্দর করে মাঝখানে স্থির থাকে।
- **অ্যানিমেশন:** ট্যাবের লাল স্লাইডার, ট্যাব বদলালে কার্ডগুলো একে একে উঠে আসে, কার্ডে মাউস নিলে উপরে ওঠে + মাউসের সাথে গ্লো ঘোরে, পপ-আপ খোলা/বন্ধ অ্যানিমেশন।
- **কার্ডে ক্লিক করলে** পুরো বিবরণসহ পপ-আপ খোলে (Esc বা বাইরে ক্লিক করলে বন্ধ)।
- **সার্টিফিকেটের নামে ক্লিক করলে** সরাসরি সার্টিফিকেটের লিংকে নতুন ট্যাবে যায়। কার্ডে ও পপ-আপে আলাদা **"View certificate ↗"** বাটনও আছে।
  (লিংক না থাকলে নাম সাধারণ লেখা থাকে, ক্লিক করলে শুধু পপ-আপ খোলে।)
- ডার্ক ও লাইট দুই মোডেই কাজ করে।

## ২. আপনার দেওয়া ডেটা যা বসানো আছে
- **Certifications (৬টা):** YouTube SEO (ID সহ), YouTube Channel Monetization, Digital Marketing Pro, Google Ads Search, Google Ads Video, Google Analytics IQ।
  Google-এর তিনটার লিংক ও "Verified by Upwork" বসানো আছে।
- **Employment History (২টা):** Modern Sea Food Industries Ltd., Hotel Royal International Ltd.
- **Other Professional Experience (১টা):** Graphics Designer | Digital Marketing Specialist | YouTube Manager।

> **লক্ষ্য করুন:** YouTube SEO, YouTube Channel Monetization ও Digital Marketing Pro-এর জন্য ডকুমেন্টে কোনো সার্টিফিকেট লিংক ছিল না, তাই সেগুলোতে লিংক ফাঁকা। লিংক পেলে অ্যাডমিন থেকে বসালেই নামটা ক্লিকযোগ্য হয়ে যাবে।

## ৩. অ্যাডমিন প্যানেল
বাঁ মেনুতে **Testimonials & Reviews**-এর নিচে নতুন **"Certifications & Experience"**।

- বাঁ পাশে লিস্ট (৩টা ট্যাব: Certifications / Employment / Other), ডান পাশে অ্যানিমেটেড এডিটর + **লাইভ প্রিভিউ** (চলন্ত কার্ড কেমন দেখাবে এবং ক্লিক করলে পপ-আপ কেমন দেখাবে)।
- **+ Add**, এডিট, **Delete**, **Show on the website** টিক (মুছে না ফেলে লুকানো), ▲▼ বা টেনে ক্রম বদল।
- সার্টিফিকেটের ফিল্ড: নাম, Provider, Issued, Expiry, Certification ID, Verification note, **Certificate link**, Description।
- জবের ফিল্ড: Job title, Company, Period, Responsibilities।
- **Section settings:** সেকশন দেখাবে কি না, ছোট লেবেল, হেডিং, ভূমিকা, তিন ট্যাবের নাম, অ্যানিমেশনের গতি, বাটনের লেখা।
- লিংক শুধু `https://` বা `http://` হলে সেভ হয় (অন্য ধরনের লিংক আটকে দেয়)।
- **Sections & Layout**-এ সেকশনের ক্রম, ভিজিবিলিটি, স্পেস/ব্যাকগ্রাউন্ড বদলানো যায়। **Typography**-তে হেডিং, কার্ড টাইটেল ও বর্ণনার সাইজ বদলানো যায়।

## ৪. পাবলিশ করার ধাপ
1. নতুন ফাইল ডিপ্লয় করুন।
2. Admin → **Certifications & Experience** খুলুন, যা বদলাবেন তা **Save changes**।
3. উপরে ডানের সবুজ **Publish** চাপুন, তাহলেই পাবলিক সাইটে আসবে।

আগে থেকে সেভ করা কনটেন্ট মোছা হয় না। নতুন সেকশন নিজে থেকেই Testimonials-এর পরে বসে যায়।

## ৫. টেকনিক্যাল
- নতুন ফাইল: `credentials-ui.js`, `credentials.css`, `admin-credentials.js`।
- বদলানো ফাইল: `app.js`, `site-data.js`, `upgrade.js`, `admin.js`, `admin.css`, `typography.js`, `extras.js`, `index.html`, `admin.html`।
- ডেটা `site.credentials` এর ভেতরে থাকে, তাই ড্রাফট → পাবলিশ ও ভার্সন হিস্ট্রি আগের মতোই কাজ করে।
- কোনো Supabase/SQL পরিবর্তন লাগবে না। cache-bust ভার্সন 20261210।
