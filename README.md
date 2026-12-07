# Hossain Ali — Professional Website (v3.7.0)

> **v3.7:** Services, Blog, FAQ, Courses, Custom homepage sections and Custom pages now use the same list-and-editor system as Certifications (tabs, drag / ▲ ▼ reorder, live preview, Save & Publish live). Portfolio page now has a proper H1 and page title. Safer build: internal files are no longer published, and `SITE_URL` fills the sitemap/robots/canonical. See `docs/CHANGES-v3.7-BN.md` and `GO-LIVE-BN.md`.

> **v3.4 FINAL:** Services heading "My All Services", highlighted tab panel, Certifications-style hover animation on service cards. See `docs/CHANGES-v3.4-BN.md`.

> **v3.3:** Services now has four tabs — YouTube, Digital Marketing, Paid Advertisement Management, Video Editing — and a bolder heading. See `docs/CHANGES-v3.3-BN.md`.

> **v3.2 highlight:** the Services section now has two tabs — **YouTube SEO** and **Digital Marketing** — with still (non-moving) cards. Tab names and on/off are in **Admin → Design & Extras → Services layout**. See `docs/CHANGES-v3.2-BN.md`.

> **v3.0 highlight:** new homepage section **Certifications & Experience** — three options in one row (Certifications · Employment History · Other Professional Experience) with auto-moving animated cards, a click pop-up, and certificate titles that open the certificate link. Managed from **Admin → Certifications & Experience**. See `docs/CHANGES-v3.0-BN.md`.

> **v2.9 highlights:** the Reviews panel in the admin now looks and works like Portfolio (list on the left, animated editor on the right) with add / edit / approve / unapprove / reject / delete / reorder, a one-click **Publish all genuine…** action, visitor-submitted reviews in the same panel, and optional Source (e.g. Upwork) and Date per review. Every other collection and list in the admin (Services, Blog, FAQ, Courses, Custom sections/pages, Tools, Payments, Steps, Tips, Why cards, Statistics…) uses the same style. See `docs/CHANGES-v2.9-BN.md`.

> **v2.7 highlights:** animated right-to-left testimonials with automatic star rating, full-review pop-up, View All Reviews / Show Less, a Typography panel (desktop/tablet/mobile), Tools I Use and Open for Work panels, Sections & Layout, 20 unpublished sample testimonials, a Supabase privacy fix and automated tests. See `docs/GUIDE-v2.7.md` (how to use) and `docs/AUDIT-REPORT-v2.7.md` (what changed and what was verified).

**Current package version: 3.7.0**

A responsive, YouTube-first professional portfolio website built from the supplied homepage screenshot. It includes public service pages, a no-code content dashboard, Supabase-backed contact/review/booking forms, and media upload support.

## 1. Project structure

```text
hossain-ali-website/
├── index.html                 Public website
├── admin.html                 Admin sign-in / dashboard
├── styles.css                 Public website styling and animations
├── admin.css                  Admin dashboard styling
├── app.js                     Public pages, routing, forms, calendar UI
├── admin.js                   Content management (sections, collections, login)
├── admin-extra.js             v1.5: inbox, all-text editor, publish/history, email settings, dialogs
├── backend.js                 Supabase integration
├── site-data.js               Initial editable website content
├── config.js                  Supabase project URL + public anon key
├── assets/                    Cropped artwork from the supplied screenshot
├── supabase/schema.sql        Database, RLS, Storage and booking RPC (re-run safe; includes v1.5 tables)
├── supabase/functions/notify  Optional email sender (Edge Function + Resend)
├── supabase/email-webhooks.sql  Optional: database triggers that call the email function
├── scripts/build.js           Static deployment build
├── server.js                  Local development server
├── vercel.json                Vercel build / route configuration
└── robots.txt, sitemap.xml    SEO starter files
```

## 2. Run locally on Windows

1. Extract the ZIP into a folder.
2. Install Node.js LTS if it is not already installed.
3. Double-click `start_windows.bat` or open Command Prompt in the project folder and run:

   ```bash
   npm run dev
   ```

4. Open `http://localhost:5173`.
5. Open `http://localhost:5173/admin` for the admin sign-in screen.

The public site can be previewed before connecting Supabase. Until Supabase is connected, form submissions and admin login are not live. A local preview submission may be stored in the current browser only.

## 3. Connect Supabase (required for live admin and online forms)

The website uses Supabase for hosted content, authentication, database records, and image storage.

1. Create a Supabase project at <https://supabase.com>.
2. Open **SQL Editor** in that project.
3. Run the complete SQL in `supabase/schema.sql`.
4. Open **Project Settings → API** and copy:
   - Project URL
   - `anon` / publishable public key
5. Open `config.js` and set the two values:

   ```js
   window.SITE_CONFIG = {
     SUPABASE_URL: "https://YOUR-PROJECT.supabase.co",
     SUPABASE_ANON_KEY: "YOUR_PUBLIC_ANON_KEY",
     STORAGE_BUCKET: "site-media"
   };
   ```

   The anon/publishable key is intended for browser use. **Never put a `service_role` key in `config.js`, HTML, or browser JavaScript.** The database RLS rules are the security boundary.

### Create your administrator account

1. In Supabase, open **Authentication → Users**.
2. Create your own user with your email and a strong password. Disable public sign-ups if you do not want visitors creating admin-capable accounts.
3. Copy the new user's UUID.
4. In SQL Editor, run this command with your actual UUID:

   ```sql
   insert into public.admin_users(user_id)
   values ('PASTE-YOUR-AUTH-USER-UUID-HERE');
   ```

5. In **Authentication → URL Configuration**, add your local and deployed website URLs to the allowed redirect URLs, for example:
   - `http://localhost:5173/**`
   - `https://YOUR-VERCEL-DOMAIN.vercel.app/**`
   - Your custom domain, when connected.
6. Visit `/admin` and sign in. Use **Admin Account** to update your profile or password. Password recovery is handled through Supabase email.

The database checks the signed-in user's UUID against `admin_users`. A visitor without an allowlisted UUID cannot access admin data or admin write operations.

## 4. Publish online with Vercel

1. Create a GitHub repository and upload the contents of this project folder. Add your Supabase URL and public anon key to `config.js` before deployment (the anon key is public by design).
2. Import the repository into Vercel.
3. Vercel should use the included `vercel.json`. The build command is `npm run build` and the output directory is `dist`.
4. Deploy. Test the public site and `/admin` after deployment.
5. Update `robots.txt` and `sitemap.xml`, replacing `https://YOUR-DOMAIN.example` with your real domain. Add your sitemap to Google Search Console.
6. Add the deployed domain to Supabase's allowed redirect URLs.

You can also build locally using `npm run build`; the generated static site will be in `dist/`.

## 5. Admin dashboard guide

The dashboard is designed for content editing without changing code:

- **Brand & Header:** brand name, tagline, round logo/profile image URL/upload, image-fit mode (contain for HA logo or cover for profile photo), CTA wording, navigation labels, footer copy.
- **Homepage:** hero heading, highlighted text, buttons, About preview, statistics, expertise list, hero artwork URL.
- **About Me:** profile biography, credentials, and working approach.
- **Services:** add/edit/delete services, reorder items with the Move Up / Move Down controls, choose YouTube or Digital category, feature/unfeature, and publish/unpublish.
- **Portfolio:** add case studies, client/channel names, responsibilities, challenges, strategy, verified results, links, image URLs, gallery URLs, and draft/published status.
- **Testimonials & Reviews:** maintain testimonials and approve/reject/delete review submissions.
- **Blog:** create, edit, and publish/unpublish blog posts with SEO metadata.
- **FAQ:** create, edit, delete, and publish/unpublish questions.
- **Media Library:** upload images to Supabase Storage and copy their public URLs into the relevant image URL fields.
- **Contact & Social:** update email, WhatsApp, phone, location, and Facebook, Instagram, LinkedIn, X, Pinterest, YouTube, and WhatsApp links.
- **Consultation Booking:** set timezone, meeting duration, weekdays, time slots, and review/confirm/cancel booking requests.
- **Hire & Payments:** edit Hire Me wording, display planned payment methods, and optionally show an external checkout URL after you have connected and verified a payment provider.
- **SEO, Site Copy & Legal:** edit page copy, SEO title/description/keywords, Privacy Policy, and Terms.
- **Admin Account:** update administrator email/profile and password.

To publish edits, click **Save Changes** / **Save Website Changes**. New content is saved to Supabase and becomes available to public visitors after the page reloads.

## 6. Consultation calendar — important behavior

The site includes an in-page date and time picker. Reviewers are not asked for an email address, and only approved review fields are exposed publicly. A client submits a **meeting request**; it is saved in Supabase with `pending` status. You review it in **Admin → Consultation Booking** and confirm or cancel it. Only confirmed slots are hidden from future public availability.

The selected time is recorded in the configured site timezone shown to the visitor; it does not automatically convert to each visitor’s local timezone. This starter version does **not** automatically create a Google Calendar event, send a Calendly invite, or email the client an appointment confirmation. Those require an additional calendar/email integration and credentials. For now, confirm the requested time with the client after approving the request.

## 7. Important accuracy and production notes

- The supplied screenshot is used as the design reference and its HA mark / artwork panels are cropped into separate assets. The main page is real HTML/CSS/JavaScript, not one flattened screenshot.
- The image already visible in the supplied screenshot is reused for the hero artwork. No separate original portrait file was provided in this upload, so no face replacement or identity verification was performed.
- Starter public statistics use the screenshot-consistent `4+ Years`, `30+` channels, organic-first positioning, and the supplied certification wording. Higher figures such as `150+` managed channels / `120+` monetized channels are not pre-published because the supplied materials contain differing totals. You can edit the fields after validating your records.
- No client projects, results, or testimonials have been fabricated. Add only real projects and outcomes you can document and are permitted to share.
- Supabase RLS and authenticated admin access are implemented in `supabase/schema.sql`. This is a static-site architecture: the public anon key is visible by design; private service-role credentials are never used in the browser.
- Basic client-side validation and database constraints are included. A dedicated anti-spam service / rate-limited server-side form endpoint has not been added yet.
- There is no automatic email notification for new leads or bookings in this initial version.
- The Hire Me page submits a normal project inquiry to the same secure leads table. Payment methods are editable for future use; no payment processing is included. When enabled, a supplied HTTPS checkout URL is displayed as an external link only. Do not enable it until that provider link has been tested. For integrated bKash/Nagad/card checkout, build a secure server-side gateway integration; never collect payment credentials directly in this website.
- The brand logo is presented in a circular badge. The Admin → Brand & Header panel allows you to upload either a logo or profile photo and choose contain/cover fit.
- The Services dropdown now opens on hover for desktop and remains click/tap-operated on small touch screens. It closes with a short fade/slide transition.
- Scroll reveals, card hover effects, CTA micro-interactions, and a rotating testimonial carousel use lightweight CSS/IntersectionObserver animation. Reduced-motion preferences are respected.
- Layout colors and component structure are intentionally kept close to the supplied design. Most visible text, brand fields, logo, artwork URLs, lists, services, and website content can be edited in Admin. The underlying layout and visual styling are code-level design decisions, not a free-form drag-and-drop editor.

## 8. Troubleshooting

- **Admin says Supabase is not configured:** check that `config.js` contains the correct project URL and anon key, then hard-refresh the page.
- **Invalid login / not authorized:** confirm the user exists in Supabase Authentication and that their UUID is in `public.admin_users`.
- **Image upload fails:** verify `supabase/schema.sql` ran successfully and the `site-media` bucket exists with its policies.
- **Content does not update publicly:** confirm the admin save completed without error, then reload the public website. Check the Supabase `site_content` row with `id = 'main'`.
- **Password recovery redirect fails:** add the exact site URL to Supabase Authentication's allowed redirect URLs.

## 9. Tech stack

Vanilla JavaScript modules, semantic HTML, responsive CSS, Supabase Auth, Supabase PostgreSQL, Supabase Storage, Row Level Security, and Vercel static hosting. No frontend build dependencies are required.


## 10. Link relationships and final interaction update (v1.3.0)

- The five homepage statistic cards now have contextual destinations by default: Experience → About, Channels Managed → Portfolio, Organic-first Approach → Organic Promotion service, Certified Digital Marketer → About / Credentials, and Trusted by Global Clients → Testimonials.
- In **Admin → Homepage**, edit each statistic's **Click destination** field and the hero / About CTA destination fields. Use an internal path such as `/testimonials` or a full HTTPS URL.
- In **Admin → About Me**, add a separate public verification/profile URL for each credential. Leave the field blank if you do not have a genuine public credential link.
- Every service card and portfolio card is now a complete clickable link, with a small hover/press animation. The portfolio category filter continues to work with the full-card links.
- In **Admin → Services & Sub-services**, connect a service to portfolio projects and related services using the visual multi-select checkbox fields. In **Admin → Portfolio**, connect a case study to services using **Related services** checkboxes. No ID copying is needed; linked items appear on each other's detail pages.
- The Testimonials carousel continues to rotate automatically and supports previous/next controls. Only approved reviews are displayed.
- The Contact page now shows an editable reply-time note and spam-folder reminder. Change both in **Admin → Contact & Social**.
- Animation intensity is slightly increased for service cards, portfolio cards, statistic links, credential links, and reveal transitions. Reduced-motion preferences remain respected.

## 11. Payoneer setup and limits

- Open **Admin → Hire & Payments** and enter the Payoneer account email. It remains hidden from visitors unless **Show Payoneer recipient email publicly** is enabled.
- A Payoneer email address is recipient information, not a checkout link. To accept payment through the website, create a Payment Request in Payoneer and paste the HTTPS Payment Request URL into **Payoneer Payment Request / checkout URL**.
- Keep **Enable the payment link** off until you have opened and tested the Payoneer URL, checked the recipient, currency, and requested amount, and confirmed the payment flow in your Payoneer account.
- The website only opens the secure external payment URL. It does not process payments, store payment credentials, create invoices, handle refunds, or receive payment webhooks. Direct Payoneer API/payment integration is not included.

## 12. Build and test report

See [`docs/TEST-REPORT.md`](docs/TEST-REPORT.md) for the checks completed and the integrations that still require your own Supabase/Vercel setup.

---

## Version 1.3.0 — Admin-first content architecture

This release extends the current site rather than redesigning it. The public website retains the YouTube-first home structure, colors, HA round mark, portfolio and testimonial style, and restrained premium motion.

### Extensible Admin modules

- **Services & Sub-services:** service entries are stored in `site_content.content.services`. Child records use `parentId` to connect to a top-level service. A published child route is `/services/<parent-id>/<child-id>`. Create a parent first; then add a service and select that parent. The owner can add as many child services as needed.
- **Courses & Learning:** `site_content.content.courses` supports YouTube/Creator Growth and Social Media/Digital Marketing course categories. Draft courses stay hidden; a published course adds the Courses navigation item and uses `/courses/<course-id>` for details.
- **Custom Homepage Sections:** `site_content.content.customSections` stores sections that can be placed before Services, Why Choose Me, Portfolio, Testimonials, FAQ, or the final CTA. Each entry supports heading, eyebrow, paragraph copy, optional image, bullet items, optional CTA, publish status, and ordering.
- **Custom Pages & Navigation:** `site_content.content.customPages` stores owner-created pages. Published pages may be added to the main navigation and use `/pages/<page-id>`. Brand & Header also controls visibility of standard navigation links; Homepage controls visibility of the standard homepage sections without deleting their content.
- **Visual relationship controls:** Related services and portfolio projects are selected with Admin checkboxes. Service-detail pages can show related child/peer services and related portfolio work; portfolio case studies can link back to related services.
- **Reviews:** public client submissions are inserted into `public.reviews` with `pending` status. Admin approval makes them visible via `public.public_approved_reviews`. The owner can also add manual testimonials from Admin; set those to `approved` only when the review is genuine and publication is authorized.

### Existing content migration

The `meta.contentVersion` field is now `3`. If a previously saved site-content JSON document has no version marker or has a version below 3, the public app and Admin add any missing default sub-service records once. After the Admin saves the upgraded site content, the version marker is 3. Later deletions are not automatically restored.

### Routing and deploy

`vercel.json` includes rewrites for nested service details, courses, and custom pages. The included local `server.js` already falls back to `index.html` for extensionless public routes. Run `npm run build` to create `dist/` and deploy that folder to Vercel with the configured build command and output directory.

### Admin save workflow

For collection modules, create/edit an item and press **Save Item**. Then press **Save Website Changes**. For single-form settings, press **Save Changes**. Supabase must be configured and the signed-in Auth user must be allowlisted in `public.admin_users` before remote changes can be saved.

### Limits

This is a content-management dashboard, not a drag-and-drop visual page builder. Existing text, navigation links, media, services, relationships, courses, custom sections/pages, blog posts, FAQs, legal copy and publication status are manageable in Admin. New interaction types or changes to the underlying layout/component system still require a code update. Browser visual testing, live Supabase testing, Vercel deployment, payment provider integration, and calendar/email integrations must be completed in the owner's environment before production launch.


## Version 1.4.0 — compact Services navigation and Hero video review

- Public Services dropdown lists only published top-level services. Detailed child services are available from their parent service detail page.
- Main service cards no longer list every child service as chips, keeping the page less cluttered.
- Admin → Homepage now includes an optional Hero client video / YouTube review card. Configure enable status, title, subtitle, YouTube URL, thumbnail URL/upload, and card background color.
- The video card appears on the right side of the homepage Hero only after a valid YouTube URL is supplied and the feature is enabled. Clicking it opens a video modal; the actual client video URL must be supplied by the site owner.
- The YouTube video link was not present in the current update request, so the spotlight remains disabled by default.
- See `QUICK-START-BN.md` for the exact setup steps and `docs/TEST-REPORT.md` for completed versus uncompleted tests.


## Version 1.5.0 — Professional admin panel

The public website's look and layout are unchanged (a before/after full-page screenshot comparison was pixel-identical). The admin panel was extended:

- **Works immediately, no database:** if `config.js` has no Supabase values, the sign-in page offers **Continue in local preview mode**. Everything below works, stored in this browser only. Connect Supabase when you want it live for real visitors.
- **Draft → Publish:** every Save goes to a private draft. The **Publish** button (top right) copies it to the live site and records a restore point. **Preview draft** opens the site showing the draft. **Admin → Publish & History** lets you restore an older version, discard unpublished changes, and download/import a JSON backup.
- **All Text Editor:** search and edit any line of text on the website (headings, buttons, descriptions, footer, legal pages, custom sections), grouped by section.
- **Button & Fixed Texts:** replace the few labels that are built into page code, plus your own find-and-replace for any exact text.
- **Inbox:** inquiries, **hire orders**, consultation bookings and reviews in one list with search, status updates, private notes, reply-by-email, approve/reject, confirm/cancel and CSV export. The Dashboard shows recent activity.
- **Delete protection:** every delete asks for confirmation, and published versions can be restored.
- **Email notifications (optional, OFF by default):** Admin → Email Notifications. When enabled: you get an email for each new inquiry, hire order, booking and review; clients get an automatic "received" email and a "confirmed" email when you confirm their booking; you can be BCC'd on client emails. All subjects/bodies are editable. Nothing is sent until you complete the one-time setup below, and the site works fully without it.

### Enabling email later (one time)

1. Create a Resend account, verify your domain, create an API key.
2. In this folder: `supabase functions deploy notify --no-verify-jwt` then `supabase secrets set RESEND_API_KEY=re_xxx WEBHOOK_SECRET=a-long-random-string`.
3. Replace `PROJECT_REF` and the secret in `supabase/email-webhooks.sql` and run it in the Supabase SQL Editor.
4. In Admin → Email Notifications: enter your email, switch it on, save, press **Send test email**.

The API key lives only in Supabase function secrets. It is never in the website or the database.

### Upgrading an existing Supabase project

Run the updated `supabase/schema.sql` again (it is safe to re-run). It adds the draft row, `site_content_versions`, `email_settings` and private note columns. Until you run it, Publish & History and Email settings will show an error message, and saving may fail on the `draft` row policy.

### Known limits

- The homepage's standard sections can be shown/hidden but not re-ordered; use Custom Homepage Sections for new blocks. It is still a content dashboard, not a drag-and-drop page builder.
- Local preview mode cannot send email, and uploaded images are embedded in the browser's storage (600 KB limit each).
- Public forms have no anti-spam service yet.
