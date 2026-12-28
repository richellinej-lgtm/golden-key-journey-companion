-- A sign-in proves the address only when the account was created by, and is only connected to, email (invitation/password link) or Google.
create or replace function public.signin_proves_email(_user_id uuid, _app_meta jsonb)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(_app_meta->>'provider', '') in ('email', 'google')
     and not exists (
       select 1
         from jsonb_array_elements_text(
                case when jsonb_typeof(_app_meta->'providers') = 'array' then _app_meta->'providers' else '[]'::jsonb end) p
        where p not in ('email', 'google'))
     and not exists (
       select 1 from auth.identities i
        where i.user_id = _user_id and i.provider not in ('email', 'google'));
$$;
revoke all on function public.signin_proves_email(uuid, jsonb) from public, anon, authenticated;

create or replace function public.handle_new_user()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  if new.email_confirmed_at is null or new.email is null then
    return new;
  end if;
  if not public.signin_proves_email(new.id, new.raw_app_meta_data) then
    return new;
  end if;
  update public.clients c set user_id = new.id
   where c.id = (
     select c2.id from public.clients c2
      where lower(c2.email) = lower(new.email)
        and c2.user_id is null
        and c2.access_enabled
        and c2.invited_at is not null
        and exists (select 1 from public.user_roles r where r.user_id = c2.invited_by and r.role = 'admin')
      order by c2.created_at
      limit 1)
     and not exists (select 1 from public.clients o where o.user_id = new.id);
  if found then
    insert into public.user_roles(user_id, role) values (new.id, 'client') on conflict do nothing;
  end if;
  return new;
end $function$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;