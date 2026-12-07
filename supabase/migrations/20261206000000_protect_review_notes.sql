-- v2.7 security fix (safe to run more than once, non-destructive, keeps all data).
--
-- Problem: the policy "Public can read approved reviews" let any visitor run
--   select * from reviews where status = 'approved'
-- which also returned the PRIVATE admin_note column.
-- Fix: remove that policy. The website already reads approved reviews through the
-- public_approved_reviews view (id, client, project, rating, text, status, created_at only),
-- which keeps working because views run with their owner's privileges.
drop policy if exists "Public can read approved reviews" on public.reviews;

-- Re-assert the safe public view (no admin_note) in case an older copy exists.
create or replace view public.public_approved_reviews as
select id, client, project, rating, text, status, created_at
from public.reviews
where status = 'approved';
grant select on public.public_approved_reviews to anon, authenticated;

-- NOTE: testimonials (the animated cards, ratings and the 20 sample drafts) are stored inside
-- public.site_content (id 'draft' / 'main'), so they need no new table. They follow the existing
-- Save Draft -> Publish workflow, and the existing RLS already keeps the 'draft' row admin-only.
