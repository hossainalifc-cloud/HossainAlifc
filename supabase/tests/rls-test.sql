-- Row Level Security regression test. Run against a DISPOSABLE database that already has supabase/schema.sql applied
-- (and Supabase's auth/storage schemas, or the minimal stubs described in docs/TESTING.md).
-- Every check prints PASS or FAIL.
\set ON_ERROR_STOP off
\set admin '11111111-1111-1111-1111-111111111111'
\set other '22222222-2222-2222-2222-222222222222'
reset role;
insert into public.admin_users(user_id) values (:'admin') on conflict do nothing;
insert into public.site_content(id,content) values ('main','{"v":"live"}') on conflict (id) do update set content='{"v":"live"}';
insert into public.site_content(id,content) values ('draft','{"v":"secret-draft"}') on conflict (id) do update set content='{"v":"secret-draft"}';
delete from public.reviews;
insert into public.reviews(client,project,rating,text,status,admin_note) values ('Real Client','SEO',5,'Great','approved','PRIVATE NOTE'),('Waiting','SEO',3,'Hmm','pending',null);

create or replace function pg_temp.check(name text, ok boolean) returns void language plpgsql as $$ begin raise notice '% : %', case when ok then 'PASS' else 'FAIL' end, name; end $$;
grant execute on function pg_temp.check(text,boolean) to anon, authenticated;

-- ---------- anonymous visitor ----------
set role anon; select set_config('request.jwt.claim.sub','',false);
select pg_temp.check('anon sees only the live site_content row', (select count(*) from public.site_content)=1 and (select id from public.site_content)='main');
select pg_temp.check('anon cannot read the draft row', (select count(*) from public.site_content where id='draft')=0);
do $$ begin update public.site_content set content='{"hack":1}' where id='main'; perform pg_temp.check('anon cannot update live content', (select content->>'v' from public.site_content where id='main')='live'); exception when others then perform pg_temp.check('anon cannot update live content', true); end $$;
do $$ begin insert into public.site_content(id,content) values ('evil','{}'); perform pg_temp.check('anon cannot insert content', false); exception when others then perform pg_temp.check('anon cannot insert content', true); end $$;
do $$ declare n int; begin delete from public.site_content where id='main'; get diagnostics n = row_count; perform pg_temp.check('anon cannot delete content', n=0); exception when others then perform pg_temp.check('anon cannot delete content', true); end $$;
select pg_temp.check('anon cannot read reviews table directly (admin_note stays private)', (select count(*) from public.reviews)=0);
select pg_temp.check('anon reads approved reviews through the public view', (select count(*) from public.public_approved_reviews)=1);
select pg_temp.check('public view does not expose admin_note', not exists (select 1 from information_schema.columns where table_name='public_approved_reviews' and column_name='admin_note'));
do $$ begin insert into public.reviews(client,rating,text,status) values ('Visitor',5,'Nice','pending'); perform pg_temp.check('anon can submit a PENDING review', true); exception when others then perform pg_temp.check('anon can submit a PENDING review', false); end $$;
do $$ begin insert into public.reviews(client,rating,text,status) values ('Faker',5,'Self-approved','approved'); perform pg_temp.check('anon cannot self-approve a review', false); exception when others then perform pg_temp.check('anon cannot self-approve a review', true); end $$;
do $$ begin insert into public.reviews(client,rating,text,status) values ('Bad',9,'Rating out of range','pending'); perform pg_temp.check('rating outside 1-5 is rejected', false); exception when others then perform pg_temp.check('rating outside 1-5 is rejected', true); end $$;
do $$ begin insert into public.leads(name,email,details) values ('A','a@b.co','hello'); perform pg_temp.check('anon can submit a contact lead', true); exception when others then perform pg_temp.check('anon can submit a contact lead', false); end $$;
select pg_temp.check('anon cannot read leads', (select count(*) from public.leads)=0);
select pg_temp.check('anon cannot read version history', (select count(*) from public.site_content_versions)=0);
select pg_temp.check('anon cannot read email settings', (select count(*) from public.email_settings)=0);
do $$ begin insert into storage.objects(bucket_id,name) values ('site-media','x.png'); perform pg_temp.check('anon cannot upload media', false); exception when others then perform pg_temp.check('anon cannot upload media', true); end $$;

-- ---------- signed in, but NOT an administrator ----------
reset role; set role authenticated; select set_config('request.jwt.claim.sub',:'other',false);
select pg_temp.check('non-admin cannot read the draft row', (select count(*) from public.site_content where id='draft')=0);
do $$ declare n int; begin update public.site_content set content='{"hack":1}' where id='main'; get diagnostics n = row_count; perform pg_temp.check('non-admin cannot update live content', n=0); exception when others then perform pg_temp.check('non-admin cannot update live content', true); end $$;
do $$ begin insert into public.site_content(id,content) values ('draft2','{}'); perform pg_temp.check('non-admin cannot insert content', false); exception when others then perform pg_temp.check('non-admin cannot insert content', true); end $$;
select pg_temp.check('non-admin cannot read reviews table', (select count(*) from public.reviews)=0);
do $$ declare n int; begin update public.reviews set status='approved' where status='pending'; get diagnostics n = row_count; perform pg_temp.check('non-admin cannot approve reviews', n=0); exception when others then perform pg_temp.check('non-admin cannot approve reviews', true); end $$;
do $$ begin insert into storage.objects(bucket_id,name) values ('site-media','y.png'); perform pg_temp.check('non-admin cannot upload media', false); exception when others then perform pg_temp.check('non-admin cannot upload media', true); end $$;
select pg_temp.check('non-admin is not in admin_users', (select count(*) from public.admin_users)=0);

-- ---------- administrator ----------
reset role; set role authenticated; select set_config('request.jwt.claim.sub',:'admin',false);
select pg_temp.check('admin reads the draft row', (select content->>'v' from public.site_content where id='draft')='secret-draft');
do $$ declare n int; begin update public.site_content set content='{"v":"published"}' where id='main'; get diagnostics n = row_count; perform pg_temp.check('admin can publish (update main)', n=1); exception when others then perform pg_temp.check('admin can publish (update main)', false); end $$;
do $$ begin insert into public.site_content_versions(content,note) values ('{}','t'); perform pg_temp.check('admin can write version history', true); exception when others then perform pg_temp.check('admin can write version history', false); end $$;
select pg_temp.check('admin reads all reviews incl. admin_note', (select count(*) from public.reviews where admin_note='PRIVATE NOTE')=1);
do $$ declare n int; begin update public.reviews set status='approved' where status='pending'; get diagnostics n = row_count; perform pg_temp.check('admin can approve reviews', n>=1); exception when others then perform pg_temp.check('admin can approve reviews', false); end $$;
do $$ begin insert into storage.objects(bucket_id,name) values ('site-media','z.png'); perform pg_temp.check('admin can upload media', true); exception when others then perform pg_temp.check('admin can upload media', false); end $$;
select pg_temp.check('admin can read leads', (select count(*) from public.leads)>=1);
