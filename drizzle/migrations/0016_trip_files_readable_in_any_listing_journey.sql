create or replace function public.can_read_trip_file(_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if _name is null or split_part(_name, '/', 1) !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  return exists (select 1 from public.trip_documents d where d.storage_path = _name and public.can_view_trip(d.trip_id))
      or exists (select 1 from public.itinerary_items i where i.image_url = 'private:' || _name and public.can_view_trip(i.trip_id))
      or exists (select 1 from public.trips t where t.cover_image_url = 'private:' || _name and public.can_view_trip(t.id));
end $$;

revoke all on function public.can_read_trip_file(text) from public, anon;
grant execute on function public.can_read_trip_file(text) to authenticated, service_role;

create index if not exists trip_documents_storage_path_idx on public.trip_documents (storage_path);
create index if not exists itinerary_items_private_image_idx on public.itinerary_items (image_url) where image_url like 'private:%';