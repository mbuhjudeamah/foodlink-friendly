
create type public.app_role as enum ('admin','donor','organization');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  org_name text not null default '',
  contact_name text not null default '',
  phone text not null default '',
  location text not null default '',
  account_type text not null default 'donor',
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Read own roles or admin" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin')));

create policy "Signed-in users read profiles" on public.profiles for select to authenticated using (true);
create policy "Users update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create or replace function public.protect_profile_fields()
returns trigger language plpgsql set search_path = public as $$
begin
  new.account_type := old.account_type;
  new.is_demo := old.is_demo;
  new.id := old.id;
  return new;
end $$;
create trigger profiles_protect before update on public.profiles
for each row when (current_user = 'authenticated') execute function public.protect_profile_fields();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare _type text := coalesce(new.raw_user_meta_data->>'account_type','donor');
begin
  if _type not in ('donor','organization') then _type := 'donor'; end if;
  insert into public.profiles (id, org_name, contact_name, phone, location, account_type, is_demo)
  values (new.id,
    left(coalesce(new.raw_user_meta_data->>'org_name',''),150),
    left(coalesce(new.raw_user_meta_data->>'contact_name',''),100),
    left(coalesce(new.raw_user_meta_data->>'phone',''),30),
    left(coalesce(new.raw_user_meta_data->>'location',''),150),
    _type,
    coalesce((new.raw_app_meta_data->>'is_demo')::boolean,false));
  insert into public.user_roles (user_id, role) values (new.id, _type::app_role);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create table public.donations (
  id uuid primary key default gen_random_uuid(),
  donor_id uuid not null references public.profiles(id) on delete cascade,
  food_name text not null check (char_length(food_name) between 1 and 120),
  category text not null,
  description text not null default '' check (char_length(description) <= 1000),
  quantity numeric not null check (quantity > 0),
  unit text not null,
  pickup_location text not null check (char_length(pickup_location) between 1 and 200),
  deadline timestamptz not null,
  image_url text,
  storage_info text not null default '' check (char_length(storage_info) <= 500),
  status text not null default 'available' check (status in ('available','reserved','completed','removed')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index donations_donor_idx on public.donations (donor_id, created_at desc);
create index donations_status_idx on public.donations (status, deadline);
grant select, insert, update, delete on public.donations to authenticated;
grant all on public.donations to service_role;
alter table public.donations enable row level security;

create table public.donation_requests (
  id uuid primary key default gen_random_uuid(),
  donation_id uuid not null references public.donations(id) on delete cascade,
  organization_id uuid not null references public.profiles(id) on delete cascade,
  requested_quantity numeric not null check (requested_quantity > 0),
  note text not null default '' check (char_length(note) <= 500),
  status text not null default 'pending' check (status in ('pending','approved','declined','collected','completed','cancelled')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index requests_donation_idx on public.donation_requests (donation_id);
create index requests_org_idx on public.donation_requests (organization_id, created_at desc);
create unique index requests_one_active on public.donation_requests (donation_id, organization_id)
  where status in ('pending','approved','collected');
grant select, insert, update on public.donation_requests to authenticated;
grant all on public.donation_requests to service_role;
alter table public.donation_requests enable row level security;

create table public.collection_records (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.donation_requests(id) on delete cascade,
  status text not null,
  actor_id uuid,
  created_at timestamptz not null default now()
);
create index collection_records_request_idx on public.collection_records (request_id, created_at);
grant select on public.collection_records to authenticated;
grant all on public.collection_records to service_role;
alter table public.collection_records enable row level security;

create or replace function public.owns_donation(_donation_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.donations where id = _donation_id and donor_id = auth.uid()) $$;
create or replace function public.my_requested_donation_ids()
returns setof uuid language sql stable security definer set search_path = public
as $$ select donation_id from public.donation_requests where organization_id = auth.uid() $$;
create or replace function public.can_see_request(_request_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.donation_requests r join public.donations d on d.id = r.donation_id
  where r.id = _request_id and (r.organization_id = auth.uid() or d.donor_id = auth.uid())) $$;
revoke execute on function public.owns_donation(uuid) from public, anon;
revoke execute on function public.my_requested_donation_ids() from public, anon;
revoke execute on function public.can_see_request(uuid) from public, anon;
grant execute on function public.owns_donation(uuid), public.my_requested_donation_ids(), public.can_see_request(uuid) to authenticated, service_role;

create policy "View donations" on public.donations for select to authenticated using (
  status = 'available' or donor_id = (select auth.uid())
  or id in (select public.my_requested_donation_ids())
  or (select public.has_role((select auth.uid()),'admin')));
create policy "Donors create donations" on public.donations for insert to authenticated with check (
  donor_id = (select auth.uid()) and status = 'available'
  and (select public.has_role((select auth.uid()),'donor')));
create policy "Donors or admins update donations" on public.donations for update to authenticated
  using (donor_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin')))
  with check (donor_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin')));
create policy "Donors or admins delete donations" on public.donations for delete to authenticated
  using (donor_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin')));

create policy "View requests" on public.donation_requests for select to authenticated using (
  organization_id = (select auth.uid()) or public.owns_donation(donation_id)
  or (select public.has_role((select auth.uid()),'admin')));
create policy "Organizations request" on public.donation_requests for insert to authenticated with check (
  organization_id = (select auth.uid()) and status = 'pending'
  and (select public.has_role((select auth.uid()),'organization'))
  and exists (select 1 from public.donations d where d.id = donation_id and d.status = 'available'));
create policy "Parties update requests" on public.donation_requests for update to authenticated
  using (organization_id = (select auth.uid()) or public.owns_donation(donation_id))
  with check (organization_id = (select auth.uid()) or public.owns_donation(donation_id));

create policy "View collection records" on public.collection_records for select to authenticated using (
  public.can_see_request(request_id) or (select public.has_role((select auth.uid()),'admin')));

create or replace function public.validate_request_update()
returns trigger language plpgsql security definer set search_path = public as $$
declare _is_donor boolean; _is_org boolean;
begin
  if new.donation_id <> old.donation_id or new.organization_id <> old.organization_id
     or new.requested_quantity <> old.requested_quantity then
    raise exception 'Request details cannot be changed';
  end if;
  if new.status = old.status then new.updated_at := now(); return new; end if;
  if auth.uid() is null then new.updated_at := now(); return new; end if;
  _is_donor := exists (select 1 from donations where id = new.donation_id and donor_id = auth.uid());
  _is_org := new.organization_id = auth.uid();
  if old.status = 'pending' and new.status in ('approved','declined') and _is_donor then null;
  elsif old.status = 'pending' and new.status = 'cancelled' and _is_org then null;
  elsif old.status = 'pending' and new.status = 'declined' and pg_trigger_depth() > 1 then null;
  elsif old.status = 'approved' and new.status = 'collected' and (_is_donor or _is_org) then null;
  elsif old.status = 'collected' and new.status = 'completed' and (_is_donor or _is_org) then null;
  else raise exception 'Status change from % to % is not allowed', old.status, new.status;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger requests_validate before update on public.donation_requests
for each row execute function public.validate_request_update();

create or replace function public.after_request_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status <> old.status then
    insert into collection_records (request_id, status, actor_id) values (new.id, new.status, auth.uid());
  end if;
  if tg_op = 'UPDATE' and new.status <> old.status then
    if new.status = 'approved' then
      update donations set status = 'reserved' where id = new.donation_id and status = 'available';
      update donation_requests set status = 'declined'
        where donation_id = new.donation_id and id <> new.id and status = 'pending';
    elsif new.status = 'completed' then
      update donations set status = 'completed' where id = new.donation_id;
    end if;
  end if;
  return new;
end $$;
create trigger requests_after after insert or update on public.donation_requests
for each row execute function public.after_request_change();

create policy "Donation images public read" on storage.objects for select to anon, authenticated
  using (bucket_id = 'donation-images');
create policy "Users upload own donation images" on storage.objects for insert to authenticated
  with check (bucket_id = 'donation-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
