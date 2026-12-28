create or replace function public.can_read_trip_file(_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  _folder text := split_part(coalesce(_name, ''), '/', 1);
  _trip uuid;
begin
  if _folder !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  _trip := _folder::uuid;
  if not public.can_view_trip(_trip) then
    return false;
  end if;
  return exists (select 1 from public.trip_documents d where d.trip_id = _trip and d.storage_path = _name)
      or exists (select 1 from public.itinerary_items i where i.trip_id = _trip and i.image_url = 'private:' || _name)
      or exists (select 1 from public.trips t where t.id = _trip and t.cover_image_url = 'private:' || _name);
end $$;

revoke all on function public.can_read_trip_file(text) from public, anon;
grant execute on function public.can_read_trip_file(text) to authenticated, service_role;

create index if not exists trip_documents_trip_path_idx on public.trip_documents (trip_id, storage_path);

drop policy if exists "clients read assigned trip files" on storage.objects;
create policy "clients read assigned trip files" on storage.objects for select to authenticated
  using (bucket_id = 'trip-files' and public.can_read_trip_file(name));