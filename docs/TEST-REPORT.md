# Hossain Ali Website — v1.5.0 Verification Report

Verification date: 5 December 2026

## What changed
Admin panel only (plus invisible hooks in `backend.js` and one `textOverrides` block in `app.js`). Public layout and styling were not changed.

## Tested in headless Chromium (local preview mode, desktop 1440px and mobile 390px)
All checks passed with no JavaScript errors:
- Local-mode sign-in; dashboard recent-activity card
- All Text Editor search and edit; Save to draft; "unpublished changes" indicator
- Live site unchanged before publish; `?preview=draft` shows the draft; live site updates after Publish
- Button & Fixed Texts override applied on the public Contact page
- Real public form submissions (contact, hire, booking) appear in Inbox; hire request classified as an order
- Status change, private note, search, CSV export, delete with Cancel and Confirm
- Email settings save (defaults OFF); history lists the published version; discard draft resets to live
- Delete confirmation on content collections
- No horizontal scrolling on the mobile admin (checked on all panels tested: texts, versions, email, home, services, booking, dashboard, inbox)
- Public home page full-page screenshot before vs after: pixel-identical

## Not verified (needs your accounts)
- **Supabase path:** sign-in, RLS policies, draft/publish rows, version table, email_settings, inbox queries and booking confirmation were not run against a live Supabase project. The new SQL was written to be re-runnable but was not executed.
- **Email:** the `notify` Edge Function compiles (esbuild), but was not deployed or run, and no email was sent through Resend. The webhook SQL was not executed.
- Image upload to Supabase Storage; Vercel deployment.

## Before launch
1. Run `supabase/schema.sql`; create your admin user and add its UUID to `admin_users`.
2. Sign in, make a change, Publish, reload the public site to confirm it appears.
3. Submit a test inquiry and booking; confirm both appear in Inbox; confirm the booking.
4. Optional: set up email (README), then use Send test email.
