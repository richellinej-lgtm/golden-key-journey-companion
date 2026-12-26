-- 1. Link a login to a prepared client only after verified email + recorded invitation from a current administrator
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.email_confirmed_at is null or new.email is null then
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
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_confirmed ON auth.users;
CREATE TRIGGER on_auth_user_confirmed AFTER UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW WHEN (old.email_confirmed_at IS NULL AND new.email_confirmed_at IS NOT NULL)
  EXECUTE FUNCTION public.handle_new_user();

-- The database records which signed-in administrator sent the invitation (cannot be set by hand)
CREATE OR REPLACE FUNCTION public.clients_stamp_invite()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.invited_by := case when new.invited_at is null then null else auth.uid() end;
  elsif new.invited_at is distinct from old.invited_at then
    new.invited_by := case when new.invited_at is null then null else auth.uid() end;
  else
    new.invited_by := old.invited_by;
  end if;
  return new;
end $function$;
REVOKE EXECUTE ON FUNCTION public.clients_stamp_invite() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS clients_stamp_invite ON public.clients;
CREATE TRIGGER clients_stamp_invite BEFORE INSERT OR UPDATE ON public.clients
  FOR EACH ROW EXECUTE FUNCTION public.clients_stamp_invite();

-- 2. Experience requests: clients cannot choose the status or the timestamp
CREATE OR REPLACE FUNCTION public.experience_requests_force_new()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is not null
     and not exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin') then
    new.status := 'new';
    new.created_at := now();
  end if;
  return new;
end $function$;

-- 3. Access history is written by the system only
CREATE OR REPLACE FUNCTION public.trip_clients_stamp_access()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then
      if new.access_status <> 'auto' then
        new.access_changed_by := auth.uid();
        new.access_changed_at := now();
      else
        new.access_changed_by := null;
        new.access_changed_at := null;
      end if;
    end if;
  elsif new.access_status is distinct from old.access_status then
    new.access_changed_by := auth.uid();
    new.access_changed_at := now();
  elsif auth.uid() is not null then
    new.access_changed_by := old.access_changed_by;
    new.access_changed_at := old.access_changed_at;
  end if;
  return new;
end $function$;
DROP TRIGGER IF EXISTS trip_clients_stamp_access ON public.trip_clients;
CREATE TRIGGER trip_clients_stamp_access BEFORE INSERT OR UPDATE ON public.trip_clients
  FOR EACH ROW EXECUTE FUNCTION public.trip_clients_stamp_access();