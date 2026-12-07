-- SECURITY: this file will contain your webhook secret once edited. Run it in the Supabase SQL Editor,
-- then do NOT commit/upload the edited version to GitHub (it is excluded from the website build on purpose).
-- Run this ONLY when you are ready to enable email (after deploying the `notify` function).
-- 1) Replace PROJECT_REF with your Supabase project reference (the xxxx in https://xxxx.supabase.co)
-- 2) Replace CHOOSE-A-LONG-RANDOM-SECRET with the same WEBHOOK_SECRET you set on the function.
-- If you see "schema supabase_functions does not exist", open Dashboard → Database → Webhooks once
-- and click "Enable webhooks", then run this file again.

drop trigger if exists notify_leads_insert    on public.leads;
drop trigger if exists notify_bookings_insert on public.bookings;
drop trigger if exists notify_bookings_update on public.bookings;
drop trigger if exists notify_reviews_insert  on public.reviews;

create trigger notify_leads_insert after insert on public.leads
for each row execute function supabase_functions.http_request(
  'https://PROJECT_REF.supabase.co/functions/v1/notify', 'POST',
  '{"Content-Type":"application/json","x-webhook-secret":"CHOOSE-A-LONG-RANDOM-SECRET"}', '{}', '5000');

create trigger notify_bookings_insert after insert on public.bookings
for each row execute function supabase_functions.http_request(
  'https://PROJECT_REF.supabase.co/functions/v1/notify', 'POST',
  '{"Content-Type":"application/json","x-webhook-secret":"CHOOSE-A-LONG-RANDOM-SECRET"}', '{}', '5000');

-- Fires when you confirm a booking in Admin → Inbox (sends the client their confirmation).
create trigger notify_bookings_update after update of status on public.bookings
for each row execute function supabase_functions.http_request(
  'https://PROJECT_REF.supabase.co/functions/v1/notify', 'POST',
  '{"Content-Type":"application/json","x-webhook-secret":"CHOOSE-A-LONG-RANDOM-SECRET"}', '{}', '5000');

create trigger notify_reviews_insert after insert on public.reviews
for each row execute function supabase_functions.http_request(
  'https://PROJECT_REF.supabase.co/functions/v1/notify', 'POST',
  '{"Content-Type":"application/json","x-webhook-secret":"CHOOSE-A-LONG-RANDOM-SECRET"}', '{}', '5000');
