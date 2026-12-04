
create type public.app_role as enum ('admin','client');
create type public.trip_status as enum ('draft','published','archived');
create type public.item_category as enum ('flight','accommodation','excursion','transfer','car_rental','chauffeur','dining','other');
create type public.payment_status as enum ('pending','partial','paid','overdue');
create type public.request_status as enum ('new','in_progress','confirmed','declined');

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
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "own roles readable" on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "admins manage roles" on public.user_roles for all to authenticated
  using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique,
  full_name text not null,
  email text not null unique,
  phone text,
  home_city text,
  notes text,
  invited_at timestamptz,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.clients to authenticated;
grant all on public.clients to service_role;
alter table public.clients enable row level security;
create policy "admins manage clients" on public.clients for all to authenticated
  using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "client reads self" on public.clients for select to authenticated using (user_id = auth.uid());

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  destination text not null,
  country text,
  cover_image_url text,
  start_date date,
  end_date date,
  summary text,
  status trip_status not null default 'draft',
  is_template boolean not null default false,
  concierge_name text default 'Your Golden Key Concierge',
  concierge_whatsapp text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.trips to authenticated;
grant all on public.trips to service_role;
alter table public.trips enable row level security;

create table public.trip_clients (
  trip_id uuid not null references public.trips(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  primary key (trip_id, client_id)
);
grant select, insert, update, delete on public.trip_clients to authenticated;
grant all on public.trip_clients to service_role;
alter table public.trip_clients enable row level security;

create or replace function public.can_view_trip(_trip_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role(auth.uid(),'admin') or exists (
    select 1 from public.trip_clients tc
    join public.clients c on c.id = tc.client_id
    join public.trips t on t.id = tc.trip_id
    where tc.trip_id = _trip_id and c.user_id = auth.uid() and t.status = 'published' and not t.is_template)
$$;
revoke execute on function public.can_view_trip(uuid) from public, anon;
grant execute on function public.can_view_trip(uuid) to authenticated, service_role;

create policy "admins manage trips" on public.trips for all to authenticated
  using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "clients view assigned trips" on public.trips for select to authenticated using (public.can_view_trip(id));
create policy "admins manage assignments" on public.trip_clients for all to authenticated
  using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "clients view own assignments" on public.trip_clients for select to authenticated
  using (exists (select 1 from public.clients c where c.id = client_id and c.user_id = auth.uid()));

create table public.itinerary_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  day_date date,
  start_time time,
  end_time time,
  category item_category not null default 'other',
  title text not null,
  description text,
  location text,
  meeting_point text,
  provider text,
  confirmation_code text,
  instructions text,
  image_url text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.itinerary_items to authenticated;
grant all on public.itinerary_items to service_role;
alter table public.itinerary_items enable row level security;
create policy "admins manage items" on public.itinerary_items for all to authenticated
  using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "clients view items" on public.itinerary_items for select to authenticated using (public.can_view_trip(trip_id));

create table public.trip_documents (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  title text not null,
  kind text not null default 'confirmation',
  storage_path text not null,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.trip_documents to authenticated;
grant all on public.trip_documents to service_role;
alter table public.trip_documents enable row level security;
create policy "admins manage docs" on public.trip_documents for all to authenticated
  using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "clients view docs" on public.trip_documents for select to authenticated using (public.can_view_trip(trip_id));

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  description text not null,
  amount numeric(12,2) not null default 0,
  amount_paid numeric(12,2) not null default 0,
  currency text not null default 'USD',
  due_date date,
  status payment_status not null default 'pending',
  payment_link text,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.payments to authenticated;
grant all on public.payments to service_role;
alter table public.payments enable row level security;
create policy "admins manage payments" on public.payments for all to authenticated
  using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "clients view payments" on public.payments for select to authenticated using (public.can_view_trip(trip_id));

create table public.experiences (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  destination text not null,
  category text not null default 'Experience',
  description text,
  image_url text,
  price_from numeric(12,2),
  currency text not null default 'USD',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.experiences to authenticated;
grant all on public.experiences to service_role;
alter table public.experiences enable row level security;
create policy "admins manage experiences" on public.experiences for all to authenticated
  using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "signed in view active experiences" on public.experiences for select to authenticated using (active);

create table public.experience_requests (
  id uuid primary key default gen_random_uuid(),
  experience_id uuid references public.experiences(id) on delete set null,
  trip_id uuid references public.trips(id) on delete set null,
  user_id uuid not null default auth.uid(),
  preferred_date date,
  guests int default 2,
  notes text,
  status request_status not null default 'new',
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.experience_requests to authenticated;
grant all on public.experience_requests to service_role;
alter table public.experience_requests enable row level security;
create policy "admins manage requests" on public.experience_requests for all to authenticated
  using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "clients view own requests" on public.experience_requests for select to authenticated using (user_id = auth.uid());
create policy "clients create own requests" on public.experience_requests for insert to authenticated
  with check (user_id = auth.uid() and (trip_id is null or public.can_view_trip(trip_id)));

-- On signup: link to invited client by email; first user ever becomes admin.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles(user_id, role) values (new.id, 'admin');
  end if;
  update public.clients set user_id = new.id where lower(email) = lower(new.email) and user_id is null;
  if found then
    insert into public.user_roles(user_id, role) values (new.id, 'client') on conflict do nothing;
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Private storage
create policy "admins manage trip files" on storage.objects for all to authenticated
  using (bucket_id = 'trip-files' and public.has_role(auth.uid(),'admin'))
  with check (bucket_id = 'trip-files' and public.has_role(auth.uid(),'admin'));
create policy "clients read assigned trip files" on storage.objects for select to authenticated
  using (bucket_id = 'trip-files' and public.can_view_trip(((storage.foldername(name))[1])::uuid));
