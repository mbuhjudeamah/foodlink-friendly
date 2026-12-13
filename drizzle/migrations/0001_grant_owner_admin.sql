
create or replace function public.grant_owner_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if lower(new.email) = 'mbuhjude11@gmail.com' and new.email_confirmed_at is not null then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end $$;
create trigger on_auth_user_owner_admin after insert or update of email_confirmed_at on auth.users
for each row execute function public.grant_owner_admin();
insert into public.user_roles (user_id, role)
select id, 'admin' from auth.users where lower(email) = 'mbuhjude11@gmail.com' and email_confirmed_at is not null
on conflict do nothing;
