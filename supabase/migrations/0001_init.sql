-- Fixture finder: initial schema
-- Run this once in the Supabase SQL editor (or with `supabase db push`).


-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.academy_category as enum ('cat1', 'cat2', 'cat3', 'cas');
create type public.post_kind as enum ('request', 'weekly');
create type public.post_status as enum ('open', 'matched', 'cancelled');
create type public.home_away as enum ('home', 'away', 'either');
create type public.offer_status as enum ('pending', 'accepted', 'declined', 'withdrawn');
create type public.staff_role as enum ('admin', 'member');
create type public.application_status as enum ('pending', 'approved', 'rejected');

-- Age groups u9 to u21, in order. Used by checks below.
create or replace function public.age_rank(age text)
returns int language sql immutable as $$
  select case when age ~ '^u(9|1[0-9]|2[01])$' then substring(age from 2)::int else null end
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.clubs (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(name) between 2 and 80),
  category public.academy_category not null,
  country text not null default 'England'
    check (country in ('England', 'Wales', 'Scotland', 'Northern Ireland')),
  league text,
  postcode text,
  lat double precision,
  lng double precision,
  age_groups text[] not null default '{}',
  email_domain text,
  contact_name text,
  contact_email text,
  contact_phone text,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.venues (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  name text not null check (length(name) between 2 and 120),
  postcode text,
  surface text,
  floodlit boolean not null default false,
  notes text,
  created_at timestamptz not null default now()
);
create index venues_club_idx on public.venues (club_id);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  job_title text,
  phone text,
  club_id uuid references public.clubs (id) on delete set null,
  club_role public.staff_role not null default 'member',
  is_platform_admin boolean not null default false,
  alert_age_groups text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index profiles_club_idx on public.profiles (club_id);

-- A request (one date) or weekly availability (a list of chosen dates).
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  created_by uuid references public.profiles (id) on delete set null,
  kind public.post_kind not null default 'request',
  age_group text not null check (public.age_rank(age_group) is not null),
  dates date[] not null check (cardinality(dates) between 1 and 60),
  kickoff text check (length(kickoff) <= 40),
  format text check (length(format) <= 40),
  home_away public.home_away not null default 'either',
  same_category_only boolean not null default false,
  older_welcome boolean not null default false,
  max_travel_mins int not null default 120 check (max_travel_mins between 30 and 480),
  school_holiday boolean not null default false,
  note text check (length(note) <= 500),
  status public.post_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index posts_dates_idx on public.posts using gin (dates);
create index posts_club_idx on public.posts (club_id);
create index posts_status_idx on public.posts (status);

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  club_id uuid not null references public.clubs (id) on delete cascade,
  created_by uuid references public.profiles (id) on delete set null,
  for_date date not null,
  team_age_group text not null check (public.age_rank(team_age_group) is not null),
  will_host boolean not null default true,
  venue_id uuid references public.venues (id) on delete set null,
  kickoff text check (length(kickoff) <= 40),
  format text check (length(format) <= 40),
  message text check (length(message) <= 500),
  status public.offer_status not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz
);
create index offers_post_idx on public.offers (post_id);
create index offers_club_idx on public.offers (club_id);
-- One live offer per club, per post, per date.
create unique index offers_one_live_per_club
  on public.offers (post_id, club_id, for_date)
  where status in ('pending', 'accepted');
-- Only one accepted offer per post date.
create unique index offers_one_accepted_per_date
  on public.offers (post_id, for_date)
  where status = 'accepted';

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  club_id uuid not null references public.clubs (id) on delete cascade,
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role public.staff_role not null default 'member',
  invited_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  accepted_at timestamptz,
  accepted_by uuid references public.profiles (id) on delete set null
);
create index invites_club_idx on public.invites (club_id);

create table public.club_applications (
  id uuid primary key default gen_random_uuid(),
  club_name text not null check (length(club_name) between 2 and 80),
  category public.academy_category not null,
  country text not null default 'England',
  league text,
  contact_name text not null check (length(contact_name) between 2 and 80),
  contact_email text not null check (contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  contact_role text,
  message text check (length(message) <= 1000),
  status public.application_status not null default 'pending',
  club_id uuid references public.clubs (id) on delete set null,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Helper functions (security definer so policies don't recurse)
-- ---------------------------------------------------------------------------
create or replace function public.my_club_id()
returns uuid language sql stable security definer set search_path = public as $$
  select p.club_id from profiles p join clubs c on c.id = p.club_id
  where p.id = auth.uid() and c.approved
$$;

create or replace function public.is_platform_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_platform_admin from profiles where id = auth.uid()), false)
$$;

create or replace function public.is_club_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select club_role = 'admin' and club_id is not null from profiles where id = auth.uid()), false)
$$;

create or replace function public.post_club_id(p_post uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select club_id from posts where id = p_post
$$;

create or replace function public.club_offered_on(p_post uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from offers where post_id = p_post and club_id = public.my_club_id())
$$;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- Create a profile row for each new auth user.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name)
  values (new.id, new.email, nullif(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Posts: tidy dates and enforce the midweek travel rule.
create or replace function public.check_post()
returns trigger language plpgsql set search_path = public as $$
declare
  d date;
begin
  -- Sort and de-duplicate dates.
  new.dates := array(select distinct x from unnest(new.dates) x order by x);
  if tg_op = 'INSERT' and new.dates[1] < current_date then
    raise exception 'Dates must be today or later';
  end if;
  if new.kind = 'request' and cardinality(new.dates) <> 1 then
    raise exception 'A one-off request has exactly one date';
  end if;
  if not new.school_holiday and new.max_travel_mins > 120 then
    foreach d in array new.dates loop
      if extract(isodow from d) < 6 then
        raise exception 'Midweek games have a 2 hour travel limit. Tick "school holiday" to raise it.';
      end if;
    end loop;
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger posts_check
  before insert or update on public.posts
  for each row execute function public.check_post();

-- Offers: validate against the post before insert.
create or replace function public.check_offer()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  p posts%rowtype;
  my_cat academy_category;
  their_cat academy_category;
begin
  select * into p from posts where id = new.post_id;
  if not found then raise exception 'That request no longer exists'; end if;
  if p.status <> 'open' then raise exception 'That request is no longer open'; end if;
  if p.club_id = new.club_id then raise exception 'You cannot offer on your own request'; end if;
  if not (new.for_date = any (p.dates)) then raise exception 'Pick one of the dates on the request'; end if;
  if new.for_date < current_date then raise exception 'That date has passed'; end if;
  if new.team_age_group <> p.age_group then
    if not p.older_welcome or age_rank(new.team_age_group) < age_rank(p.age_group) then
      raise exception 'This request is for % only', p.age_group;
    end if;
  end if;
  if p.same_category_only then
    select category into my_cat from clubs where id = new.club_id;
    select category into their_cat from clubs where id = p.club_id;
    if my_cat is distinct from their_cat then
      raise exception 'This request is open to the same academy category only';
    end if;
  end if;
  if new.venue_id is not null and not exists (select 1 from venues where id = new.venue_id and club_id = new.club_id) then
    raise exception 'Pick one of your own venues';
  end if;
  new.status := 'pending';
  new.responded_at := null;
  return new;
end $$;

create trigger offers_check
  before insert on public.offers
  for each row execute function public.check_offer();

-- Invites: club admins may only invite addresses on the club's email domain (when set).
create or replace function public.check_invite()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  dom text;
begin
  new.email := lower(trim(new.email));
  if not is_platform_admin() then
    select email_domain into dom from clubs where id = new.club_id;
    if dom is not null and dom <> '' and split_part(new.email, '@', 2) <> lower(dom) then
      raise exception 'Invites must use the club email domain (@%)', dom;
    end if;
  end if;
  return new;
end $$;

create trigger invites_check
  before insert on public.invites
  for each row execute function public.check_invite();

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.clubs enable row level security;
alter table public.venues enable row level security;
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.offers enable row level security;
alter table public.invites enable row level security;
alter table public.club_applications enable row level security;

-- Clubs: staff of approved clubs see approved clubs. Club admins edit their own details.
create policy clubs_select on public.clubs for select to authenticated
  using ((approved and public.my_club_id() is not null) or id = public.my_club_id() or public.is_platform_admin());
create policy clubs_update on public.clubs for update to authenticated
  using ((id = public.my_club_id() and public.is_club_admin()) or public.is_platform_admin())
  with check ((id = public.my_club_id() and public.is_club_admin()) or public.is_platform_admin());

-- Venues: visible to all approved staff; managed by own club staff.
create policy venues_select on public.venues for select to authenticated
  using (public.my_club_id() is not null or public.is_platform_admin());
create policy venues_write on public.venues for all to authenticated
  using (club_id = public.my_club_id())
  with check (club_id = public.my_club_id());

-- Profiles: you, your club colleagues, and platform admins.
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or (club_id is not null and club_id = public.my_club_id()) or public.is_platform_admin());
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Posts: open posts are visible to every approved club. Your own club's posts always.
-- Posts you offered on stay visible to you after they close.
create policy posts_select on public.posts for select to authenticated
  using (
    (public.my_club_id() is not null and status = 'open')
    or club_id = public.my_club_id()
    or public.club_offered_on(id)
    or public.is_platform_admin()
  );
create policy posts_insert on public.posts for insert to authenticated
  with check (club_id = public.my_club_id() and created_by = auth.uid() and status = 'open');
create policy posts_update on public.posts for update to authenticated
  using (club_id = public.my_club_id() and status = 'open')
  with check (club_id = public.my_club_id() and status in ('open', 'cancelled'));

-- Offers: PRIVATE. Only the offering club and the requesting club can see an offer.
create policy offers_select on public.offers for select to authenticated
  using (club_id = public.my_club_id() or public.post_club_id(post_id) = public.my_club_id());
create policy offers_insert on public.offers for insert to authenticated
  with check (club_id = public.my_club_id() and created_by = auth.uid());
create policy offers_withdraw on public.offers for update to authenticated
  using (club_id = public.my_club_id() and status = 'pending')
  with check (club_id = public.my_club_id() and status in ('pending', 'withdrawn'));

-- Invites: club admins see and create their club's invites; platform admins see all.
create policy invites_select on public.invites for select to authenticated
  using ((club_id = public.my_club_id() and public.is_club_admin()) or public.is_platform_admin());
create policy invites_insert on public.invites for insert to authenticated
  with check (
    ((club_id = public.my_club_id() and public.is_club_admin()) or public.is_platform_admin())
    and invited_by = auth.uid() and accepted_at is null
  );
create policy invites_delete on public.invites for delete to authenticated
  using (((club_id = public.my_club_id() and public.is_club_admin()) or public.is_platform_admin()) and accepted_at is null);

-- Club applications: anyone can apply; only platform admins read and review.
create policy applications_insert on public.club_applications for insert to anon, authenticated
  with check (status = 'pending' and club_id is null and reviewed_at is null);
create policy applications_select on public.club_applications for select to authenticated
  using (public.is_platform_admin());
create policy applications_update on public.club_applications for update to authenticated
  using (public.is_platform_admin()) with check (public.is_platform_admin());

-- ---------------------------------------------------------------------------
-- Column privileges: stop users changing fields that must go through functions.
-- ---------------------------------------------------------------------------
revoke update on public.profiles from authenticated, anon;
grant update (full_name, job_title, phone, alert_age_groups) on public.profiles to authenticated;

revoke update on public.clubs from authenticated, anon;
grant update (league, postcode, lat, lng, age_groups, email_domain, contact_name, contact_email, contact_phone)
  on public.clubs to authenticated;

revoke update on public.posts from authenticated, anon;
grant update (dates, kickoff, format, home_away, same_category_only, older_welcome,
              max_travel_mins, school_holiday, note, status)
  on public.posts to authenticated;

revoke update on public.offers from authenticated, anon;
grant update (status, message) on public.offers to authenticated;

revoke update on public.invites from authenticated, anon;
revoke update on public.venues from anon;

-- ---------------------------------------------------------------------------
-- Functions the app calls (RPC)
-- ---------------------------------------------------------------------------

-- Accept one offer. Declines the other offers for that date and closes the request.
-- For weekly availability, only that week is taken off; the rest stay open.
create or replace function public.accept_offer(p_offer uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  o offers%rowtype;
  p posts%rowtype;
  remaining date[];
begin
  select * into o from offers where id = p_offer for update;
  if not found then raise exception 'Offer not found'; end if;
  select * into p from posts where id = o.post_id for update;
  if p.club_id is distinct from my_club_id() then raise exception 'Only the requesting club can accept offers'; end if;
  if p.status <> 'open' then raise exception 'This request is already closed'; end if;
  if o.status <> 'pending' then raise exception 'This offer is no longer available'; end if;
  if not (o.for_date = any (p.dates)) then raise exception 'That date is no longer on the request'; end if;

  update offers set status = 'accepted', responded_at = now() where id = o.id;
  update offers set status = 'declined', responded_at = now()
    where post_id = p.id and for_date = o.for_date and status = 'pending' and id <> o.id;

  if p.kind = 'request' then
    update posts set status = 'matched' where id = p.id;
  else
    remaining := array_remove(p.dates, o.for_date);
    if cardinality(remaining) = 0 then
      update posts set status = 'matched' where id = p.id;
    else
      update posts set dates = remaining where id = p.id;
    end if;
  end if;
end $$;

create or replace function public.decline_offer(p_offer uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  o offers%rowtype;
begin
  select * into o from offers where id = p_offer for update;
  if not found or post_club_id(o.post_id) is distinct from my_club_id() then
    raise exception 'Offer not found';
  end if;
  if o.status <> 'pending' then raise exception 'This offer is no longer pending'; end if;
  update offers set status = 'declined', responded_at = now() where id = o.id;
end $$;

-- Cancel a request: closes it and declines any pending offers.
create or replace function public.cancel_post(p_post uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if post_club_id(p_post) is distinct from my_club_id() then raise exception 'Request not found'; end if;
  update posts set status = 'cancelled' where id = p_post and status = 'open';
  update offers set status = 'declined', responded_at = now() where post_id = p_post and status = 'pending';
end $$;

-- Contact details, released only once an offer is accepted, to the two clubs involved.
create or replace function public.match_contacts(p_offer uuid)
returns table (side text, club_name text, person_name text, job_title text, email text, phone text)
language plpgsql stable security definer set search_path = public as $$
declare
  o offers%rowtype;
  p posts%rowtype;
begin
  select * into o from offers where id = p_offer;
  if not found or o.status <> 'accepted' then return; end if;
  select * into p from posts where id = o.post_id;
  if my_club_id() is null or my_club_id() not in (o.club_id, p.club_id) then return; end if;

  return query
    select 'requester'::text, c.name,
           coalesce(pr.full_name, c.contact_name), pr.job_title,
           coalesce(pr.email, c.contact_email), coalesce(pr.phone, c.contact_phone)
    from clubs c left join profiles pr on pr.id = p.created_by
    where c.id = p.club_id
    union all
    select 'offerer'::text, c.name,
           coalesce(pr.full_name, c.contact_name), pr.job_title,
           coalesce(pr.email, c.contact_email), coalesce(pr.phone, c.contact_phone)
    from clubs c left join profiles pr on pr.id = o.created_by
    where c.id = o.club_id;
end $$;

-- Invite links: show who the invite is for before sign-in.
create or replace function public.invite_info(p_token text)
returns table (club_name text, email text, role public.staff_role, valid boolean)
language sql stable security definer set search_path = public as $$
  select c.name, i.email, i.role, (i.accepted_at is null and i.expires_at > now())
  from invites i join clubs c on c.id = i.club_id
  where i.token = p_token
$$;

-- Join a club using an invite. The signed-in email must match the invite.
create or replace function public.accept_invite(p_token text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  i invites%rowtype;
  me profiles%rowtype;
begin
  select * into i from invites where token = p_token for update;
  if not found then raise exception 'Invite not found'; end if;
  if i.accepted_at is not null then raise exception 'This invite has already been used'; end if;
  if i.expires_at < now() then raise exception 'This invite has expired. Ask for a new one.'; end if;
  select * into me from profiles where id = auth.uid();
  if not found then raise exception 'Please sign in first'; end if;
  if lower(me.email) <> lower(i.email) then
    raise exception 'This invite is for %. Sign in with that email address.', i.email;
  end if;
  if me.club_id is not null and me.club_id <> i.club_id then
    raise exception 'You already belong to another club';
  end if;
  update profiles set club_id = i.club_id, club_role = i.role where id = me.id;
  update invites set accepted_at = now(), accepted_by = me.id where id = i.id;
  return i.club_id;
end $$;

-- Club admins manage their staff.
create or replace function public.set_staff_role(p_profile uuid, p_role public.staff_role)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_club_admin() then raise exception 'Only club admins can do this'; end if;
  if p_profile = auth.uid() then raise exception 'You cannot change your own role'; end if;
  update profiles set club_role = p_role where id = p_profile and club_id = my_club_id();
end $$;

create or replace function public.remove_staff(p_profile uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_club_admin() then raise exception 'Only club admins can do this'; end if;
  if p_profile = auth.uid() then raise exception 'You cannot remove yourself'; end if;
  update profiles set club_id = null, club_role = 'member' where id = p_profile and club_id = my_club_id();
end $$;

-- Platform admin: create an approved club and an admin invite for its first contact.
create or replace function public.admin_create_club(
  p_name text, p_category public.academy_category, p_country text, p_league text,
  p_contact_email text, p_contact_name text default null
) returns text language plpgsql security definer set search_path = public as $$
declare
  new_club uuid;
  tok text;
begin
  if not is_platform_admin() then raise exception 'Platform admins only'; end if;
  insert into clubs (name, category, country, league, contact_name, contact_email, approved)
  values (trim(p_name), p_category, coalesce(p_country, 'England'), nullif(trim(p_league), ''),
          nullif(trim(p_contact_name), ''), lower(trim(p_contact_email)), true)
  returning id into new_club;
  insert into invites (club_id, email, role, invited_by)
  values (new_club, p_contact_email, 'admin', auth.uid())
  returning token into tok;
  return tok;
end $$;

-- Platform admin: approve an application (creates the club and the admin invite).
create or replace function public.admin_approve_application(p_application uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  a club_applications%rowtype;
  tok text;
  new_club uuid;
begin
  if not is_platform_admin() then raise exception 'Platform admins only'; end if;
  select * into a from club_applications where id = p_application for update;
  if not found or a.status <> 'pending' then raise exception 'Application not found or already reviewed'; end if;
  tok := admin_create_club(a.club_name, a.category, a.country, a.league, a.contact_email, a.contact_name);
  select club_id into new_club from invites where token = tok;
  update club_applications set status = 'approved', reviewed_at = now(), club_id = new_club where id = a.id;
  return tok;
end $$;

-- Platform admin: invite someone to any club (e.g. a replacement contact).
create or replace function public.admin_invite(p_club uuid, p_email text, p_role public.staff_role)
returns text language plpgsql security definer set search_path = public as $$
declare tok text;
begin
  if not is_platform_admin() then raise exception 'Platform admins only'; end if;
  insert into invites (club_id, email, role, invited_by) values (p_club, p_email, p_role, auth.uid())
  returning token into tok;
  return tok;
end $$;

create or replace function public.admin_set_club_approved(p_club uuid, p_approved boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then raise exception 'Platform admins only'; end if;
  update clubs set approved = p_approved where id = p_club;
end $$;

-- Lock down function execution: only signed-in users, except invite_info.
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
grant execute on function public.invite_info(text) to anon;
grant execute on function public.age_rank(text) to anon;
