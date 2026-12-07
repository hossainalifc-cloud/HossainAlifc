-- Hossain Ali professional website — Supabase schema
-- Run this file in Supabase SQL Editor using the project owner account.

create extension if not exists pgcrypto;

create table if not exists public.site_content (
  id text primary key,
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.site_content (id, content)
values ('main', '{}'::jsonb)
on conflict (id) do nothing;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_site_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 254),
  service text,
  budget text,
  details text not null check (char_length(details) between 1 and 3000),
  status text not null default 'new' check (status in ('new','contacted','completed','archived')),
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 254),
  notes text,
  booking_date date not null,
  booking_time time not null,
  timezone text not null default 'Asia/Dhaka',
  duration integer not null default 30 check (duration between 10 and 240),
  status text not null default 'pending' check (status in ('pending','confirmed','cancelled','completed')),
  created_at timestamptz not null default now()
);
create index if not exists bookings_date_idx on public.bookings(booking_date, booking_time);
create unique index if not exists one_confirmed_booking_per_slot on public.bookings(booking_date, booking_time) where status = 'confirmed';

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  client text not null check (char_length(client) between 1 and 90),
  project text,
  rating integer not null check (rating between 1 and 5),
  text text not null check (char_length(text) between 1 and 1500),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
alter table public.reviews drop column if exists email;

-- Only publish the fields needed to display a review. Email addresses are not collected.
create or replace view public.public_approved_reviews as
select id, client, project, rating, text, status, created_at
from public.reviews
where status = 'approved';
grant select on public.public_approved_reviews to anon, authenticated;

-- A minimal, privacy-preserving function: only confirmed times are exposed publicly.
create or replace function public.public_confirmed_booking_slots(p_date date)
returns table (booking_time time)
language sql
stable
security definer
set search_path = public
as $$
  select b.booking_time
  from public.bookings b
  where b.booking_date = p_date and b.status = 'confirmed';
$$;
revoke all on function public.public_confirmed_booking_slots(date) from public;
grant execute on function public.public_confirmed_booking_slots(date) to anon, authenticated;

alter table public.site_content enable row level security;
alter table public.admin_users enable row level security;
alter table public.leads enable row level security;
alter table public.bookings enable row level security;
alter table public.reviews enable row level security;

-- Public website visitors can read the public content document.
drop policy if exists "Public can read site content" on public.site_content;
create policy "Public can read site content" on public.site_content
for select to anon, authenticated using (id = 'main');
drop policy if exists "Admins can update site content" on public.site_content;
create policy "Admins can update site content" on public.site_content
for update to authenticated using (public.is_site_admin()) with check (public.is_site_admin());
drop policy if exists "Admins can insert site content" on public.site_content;
create policy "Admins can insert site content" on public.site_content
for insert to authenticated with check (public.is_site_admin());

-- An administrator can read only their own allowlist record.
drop policy if exists "Admins can read own admin record" on public.admin_users;
create policy "Admins can read own admin record" on public.admin_users
for select to authenticated using (user_id = auth.uid());

-- Public form submissions: insert only. Read/update/delete is admin-only.
drop policy if exists "Public can submit contact leads" on public.leads;
create policy "Public can submit contact leads" on public.leads
for insert to anon, authenticated with check (status = 'new');
drop policy if exists "Admins can manage leads" on public.leads;
create policy "Admins can manage leads" on public.leads
for all to authenticated using (public.is_site_admin()) with check (public.is_site_admin());

drop policy if exists "Public can request a booking" on public.bookings;
create policy "Public can request a booking" on public.bookings
for insert to anon, authenticated with check (status = 'pending' and booking_date >= current_date);
drop policy if exists "Admins can manage bookings" on public.bookings;
create policy "Admins can manage bookings" on public.bookings
for all to authenticated using (public.is_site_admin()) with check (public.is_site_admin());

drop policy if exists "Public can submit pending reviews" on public.reviews;
create policy "Public can submit pending reviews" on public.reviews
for insert to anon, authenticated with check (status = 'pending');
-- SECURITY (v2.7): the public must NOT read the reviews table directly, because it holds the private
-- admin_note column. Visitors read approved reviews only through the public_approved_reviews view above.
drop policy if exists "Public can read approved reviews" on public.reviews;
drop policy if exists "Admins can manage reviews" on public.reviews;
create policy "Admins can manage reviews" on public.reviews
for all to authenticated using (public.is_site_admin()) with check (public.is_site_admin());

-- Public image delivery; only allowlisted administrators can upload/change/delete.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 5242880, array['image/png','image/jpeg','image/webp','image/svg+xml'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/png','image/jpeg','image/webp','image/svg+xml'];

drop policy if exists "Public can read site media" on storage.objects;
create policy "Public can read site media" on storage.objects
for select to anon, authenticated using (bucket_id = 'site-media');
drop policy if exists "Admins can upload site media" on storage.objects;
create policy "Admins can upload site media" on storage.objects
for insert to authenticated with check (bucket_id = 'site-media' and public.is_site_admin());
drop policy if exists "Admins can update site media" on storage.objects;
create policy "Admins can update site media" on storage.objects
for update to authenticated using (bucket_id = 'site-media' and public.is_site_admin()) with check (bucket_id = 'site-media' and public.is_site_admin());
drop policy if exists "Admins can delete site media" on storage.objects;
create policy "Admins can delete site media" on storage.objects
for delete to authenticated using (bucket_id = 'site-media' and public.is_site_admin());

-- =====================================================================
-- v1.5.0 — draft/publish, version history, private notes, email settings
-- (safe to re-run)
-- =====================================================================

-- Private admin notes on inbox items.
alter table public.leads    add column if not exists admin_note text;
alter table public.bookings add column if not exists admin_note text;
alter table public.reviews  add column if not exists admin_note text;

-- The admin edits a private 'draft' row; 'Publish' copies it to the public 'main' row.
-- (The existing public policy only exposes id = 'main', so the draft stays private.)
insert into public.site_content (id, content) values ('draft', '{}'::jsonb) on conflict (id) do nothing;
drop policy if exists "Admins can read all site content" on public.site_content;
create policy "Admins can read all site content" on public.site_content
for select to authenticated using (public.is_site_admin());

-- Version history for restore / rollback.
create table if not exists public.site_content_versions (
  id uuid primary key default gen_random_uuid(),
  content jsonb not null,
  note text,
  created_at timestamptz not null default now()
);
alter table public.site_content_versions enable row level security;
drop policy if exists "Admins manage versions" on public.site_content_versions;
create policy "Admins manage versions" on public.site_content_versions
for all to authenticated using (public.is_site_admin()) with check (public.is_site_admin());

-- Email notification settings. Admin-only. The API key itself is NOT stored here
-- (it lives in Supabase function secrets).
create table if not exists public.email_settings (
  id text primary key,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.email_settings enable row level security;
drop policy if exists "Admins manage email settings" on public.email_settings;
create policy "Admins manage email settings" on public.email_settings
for all to authenticated using (public.is_site_admin()) with check (public.is_site_admin());

-- IMPORTANT: after creating your own user in Supabase Authentication, add that UUID:
-- insert into public.admin_users(user_id) values ('YOUR-AUTH-USER-UUID');
