-- Security checks for the schema. Run on a database built from
-- fake_supabase.sql + migrations + seed.sql. Every check raises on failure.
\set ON_ERROR_STOP 1
reset role;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'sam@redmarsh.example'),
  ('00000000-0000-0000-0000-00000000000b', 'priya@kingsmere.example'),
  ('00000000-0000-0000-0000-00000000000c', 'nobody@example.com'),
  ('00000000-0000-0000-0000-00000000000d', 'boss@fixturefinder.example'),
  ('00000000-0000-0000-0000-00000000000e', 'new@redmarsh.example');
update profiles set club_id = (select id from clubs where name = 'Redmarsh United'), club_role = 'admin', full_name = 'Sam Patel', phone = '07700 900999'
  where email = 'sam@redmarsh.example';
update profiles set club_id = (select id from clubs where name = 'Kingsmere City') where email = 'priya@kingsmere.example';
update profiles set is_platform_admin = true where email = 'boss@fixturefinder.example';

create or replace function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if not ok then raise exception 'FAIL: %', label; end if;
  raise notice 'ok: %', label;
end $$;
grant execute on function pg_temp.check(boolean, text) to anon, authenticated;

-- 1. A user with no club sees nothing
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
select pg_temp.check((select count(*) from posts) = 0, 'no-club user sees no posts');
select pg_temp.check((select count(*) from clubs) = 0, 'no-club user sees no clubs');

-- 2. Anonymous visitors can apply but read nothing
reset role; set role anon; reset request.jwt.claim.sub;
insert into club_applications (club_name, category, contact_name, contact_email) values ('Test Rovers', 'cat3', 'Tess Test', 'tess@test.example');
select pg_temp.check((select count(*) from clubs) = 0, 'anon sees no clubs');
select pg_temp.check((select count(*) from club_applications) = 0, 'anon cannot read applications');

-- 3. Redmarsh sees the board and the offers on its own requests
reset role; set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select pg_temp.check((select count(*) from posts where status = 'open') = 17, 'Redmarsh sees all 17 open posts');
select pg_temp.check((select count(*) from offers) = 4, 'Redmarsh sees the 4 offers on its requests');

-- 4. Kingsmere cannot see offers other clubs made to Redmarsh (offers are private)
reset role; set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select pg_temp.check((select count(*) from offers) = 0, 'Kingsmere cannot see other clubs offers');
insert into offers (post_id, club_id, created_by, for_date, team_age_group, will_host, message)
  select p.id, my_club_id(), auth.uid(), p.dates[1], 'u15', false, 'We can travel'
  from posts p join clubs c on c.id = p.club_id where c.name = 'Redmarsh United' and p.age_group = 'u15';
select pg_temp.check((select count(*) from offers) = 1, 'Kingsmere sees its own offer');

-- 5. Offer rules
do $$ begin
  insert into offers (post_id, club_id, created_by, for_date, team_age_group, will_host)
    select p.id, my_club_id(), auth.uid(), p.dates[1], 'u14', false
    from posts p join clubs c on c.id = p.club_id where c.name = 'Redmarsh United' and p.age_group = 'u18';
  raise exception 'FAIL: younger team offer accepted';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
  raise notice 'ok: younger age group rejected (%)', sqlerrm;
end $$;
do $$ begin
  insert into offers (post_id, club_id, created_by, for_date, team_age_group, will_host)
    select p.id, (select id from clubs where name = 'Redmarsh United'), auth.uid(), p.dates[1], 'u12', false
    from posts p join clubs c on c.id = p.club_id where c.name = 'Hollins Rovers';
  raise exception 'FAIL: offered as another club';
exception when insufficient_privilege then raise notice 'ok: cannot offer as another club';
end $$;

-- 6. Users cannot promote themselves or switch club
do $$ begin
  update profiles set is_platform_admin = true where id = auth.uid();
  raise exception 'FAIL: self-promotion allowed';
exception when insufficient_privilege then raise notice 'ok: cannot make self platform admin';
end $$;
do $$ begin
  update profiles set club_id = (select id from clubs where name = 'Redmarsh United') where id = auth.uid();
  raise exception 'FAIL: club switch allowed';
exception when insufficient_privilege then raise notice 'ok: cannot change own club';
end $$;
update profiles set full_name = 'Priya Okafor', job_title = 'Phase Ops' where id = auth.uid();
select pg_temp.check((select full_name from profiles where id = auth.uid()) = 'Priya Okafor', 'can edit own name');

-- 7. Kingsmere cannot accept offers on Redmarsh posts, or edit them
do $$ begin
  perform accept_offer((select id from offers limit 1));
  raise exception 'FAIL: accepted another clubs offer';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
  raise notice 'ok: cannot accept on another clubs request';
end $$;
update posts set note = 'hacked' where club_id = (select id from clubs where name = 'Redmarsh United');
reset role;
select pg_temp.check((select count(*) from posts where note = 'hacked') = 0, 'cannot edit another clubs post');

-- 8. Midweek travel rule
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
do $$ begin
  insert into posts (club_id, created_by, kind, age_group, dates, max_travel_mins)
  values (my_club_id(), auth.uid(), 'request', 'u14', array[current_date + 1 + ((3 - extract(dow from current_date + 1)::int + 7) % 7)], 180);
  raise exception 'FAIL: 3 hr midweek allowed';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
  raise notice 'ok: midweek limit enforced (%)', sqlerrm;
end $$;
insert into posts (club_id, created_by, kind, age_group, dates, max_travel_mins, school_holiday)
values (my_club_id(), auth.uid(), 'request', 'u14', array[current_date + 1 + ((3 - extract(dow from current_date + 1)::int + 7) % 7)], 240, true);
select pg_temp.check(true, 'school holiday allows 4 hrs midweek');

-- 9. Accept one offer: others declined, request matched, contacts released to the two clubs
select pg_temp.check((select count(*) from match_contacts((select id from offers where message like 'Floodlit%'))) = 0, 'no contacts before acceptance');
select accept_offer((select id from offers where message like 'Floodlit%'));
select pg_temp.check((select status from posts where id = (select post_id from offers where message like 'Floodlit%')) = 'matched', 'request is matched');
select pg_temp.check((select count(*) from offers o join posts p on p.id = o.post_id where p.age_group = 'u15' and o.status = 'declined') = 3, 'other 3 offers declined');
select pg_temp.check((select count(*) from match_contacts((select id from offers where message like 'Floodlit%'))) = 2, 'requester sees both contacts');
reset role; set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select pg_temp.check((select count(*) from match_contacts((select id from offers where status = 'declined' limit 1))) = 0, 'declined club gets no contacts');
select pg_temp.check((select count(*) from posts where age_group = 'u15' and status = 'matched' and club_id <> my_club_id()) = 1, 'offering club still sees the closed request');

-- 10. Weekly: accepting one week keeps the rest open
reset role; set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select accept_offer((select id from offers where message like 'Happy to host%'));
select pg_temp.check((select status = 'open' and cardinality(dates) = 3 from posts where kind = 'weekly' and club_id = my_club_id()), 'weekly post keeps other weeks open');

-- 11. Invites: domain rule, email must match, then the user joins the club
update clubs set email_domain = 'redmarsh.example' where id = my_club_id();
do $$ begin
  insert into invites (club_id, email, invited_by) values (my_club_id(), 'someone@gmail.com', auth.uid());
  raise exception 'FAIL: off-domain invite';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
  raise notice 'ok: off-domain invite blocked';
end $$;
insert into invites (club_id, email, invited_by, token) values (my_club_id(), 'New@Redmarsh.example', auth.uid(), 'tok123');
reset role; set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
do $$ begin
  perform accept_invite('tok123');
  raise exception 'FAIL: wrong email accepted invite';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
  raise notice 'ok: invite needs matching email';
end $$;
reset role; set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000e';
select accept_invite('tok123');
select pg_temp.check((select count(*) from profiles) = 2, 'new member sees Redmarsh staff');
select pg_temp.check(not is_club_admin(), 'new member is not admin');
do $$ begin
  perform remove_staff('00000000-0000-0000-0000-00000000000a');
  raise exception 'FAIL: member removed admin';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
  raise notice 'ok: members cannot remove staff';
end $$;

-- 12. Platform admin approves an application
reset role; set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000d';
select pg_temp.check((select count(*) from club_applications) = 1, 'admin sees applications');
select pg_temp.check(length(admin_approve_application((select id from club_applications limit 1))) > 20, 'approval returns an invite token');
select pg_temp.check((select approved from clubs where name = 'Test Rovers'), 'club created and approved');
reset role; set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
do $$ begin
  perform admin_create_club('Sneaky FC', 'cat1', 'England', null, 'x@y.example');
  raise exception 'FAIL: non-admin created club';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
  raise notice 'ok: only platform admins create clubs';
end $$;
reset role;
