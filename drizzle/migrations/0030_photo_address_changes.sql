ALTER TABLE public.document_address_changes
  ADD COLUMN kind text NOT NULL DEFAULT 'document' CHECK (kind IN ('document', 'photo'));

CREATE FUNCTION public.repoint_trip_photo(_old text, _new text) RETURNS integer
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
declare
  _items integer;
  _covers integer;
begin
  if not coalesce(public.has_role(auth.uid(), 'admin'), false) then
    raise exception 'Only administrators can change photo addresses.';
  end if;
  if _old is null or _new is null or _old = _new
     or _old !~* '^private:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/photos/[^/]+$'
     or _new !~* '^private:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/photos/[^/]+$'
     or split_part(_old, '/', 1) <> split_part(_new, '/', 1) then
    raise exception 'A photo can only move to a new address inside its own folder.';
  end if;
  update public.itinerary_items set image_url = _new where image_url = _old;
  get diagnostics _items = row_count;
  update public.trips set cover_image_url = _new where cover_image_url = _old;
  get diagnostics _covers = row_count;
  return _items + _covers;
end $$;

REVOKE ALL ON FUNCTION public.repoint_trip_photo(text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.repoint_trip_photo(text, text) TO authenticated, service_role;