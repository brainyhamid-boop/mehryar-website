-- Run this whole file once in Supabase SQL Editor.
-- The admin email is checked against the signed Supabase Auth JWT; no service-role key is used.

create table if not exists public.site_content (
  id text primary key check (char_length(id) between 1 and 100),
  title text not null default '',
  body text not null default '',
  image_path text,
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  price bigint not null default 0 check (price >= 0),
  image_path text,
  is_published boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.site_content enable row level security;
alter table public.products enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.site_content to anon, authenticated;
grant insert, update, delete on public.site_content to authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;

drop policy if exists "Public can read site content" on public.site_content;
drop policy if exists "Admin manages site content" on public.site_content;
create policy "Public can read site content"
  on public.site_content for select to anon, authenticated using (true);
create policy "Admin manages site content"
  on public.site_content for all to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'brainyhamid@gmail.com')
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'brainyhamid@gmail.com');

drop policy if exists "Public can read published products" on public.products;
drop policy if exists "Admin manages products" on public.products;
create policy "Public can read published products"
  on public.products for select to anon, authenticated
  using (is_published or lower(coalesce(auth.jwt() ->> 'email', '')) = 'brainyhamid@gmail.com');
create policy "Admin manages products"
  on public.products for all to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'brainyhamid@gmail.com')
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'brainyhamid@gmail.com');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mehryar-media', 'mehryar-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view Mehryar media" on storage.objects;
drop policy if exists "Admin uploads Mehryar media" on storage.objects;
drop policy if exists "Admin updates Mehryar media" on storage.objects;
drop policy if exists "Admin deletes Mehryar media" on storage.objects;
create policy "Public can view Mehryar media"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'mehryar-media');
create policy "Admin uploads Mehryar media"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'mehryar-media'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'brainyhamid@gmail.com'
  );
create policy "Admin updates Mehryar media"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'mehryar-media'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'brainyhamid@gmail.com'
  )
  with check (
    bucket_id = 'mehryar-media'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'brainyhamid@gmail.com'
  );
create policy "Admin deletes Mehryar media"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'mehryar-media'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'brainyhamid@gmail.com'
  );



-- Public appointment requests: visitors may create requests but never read them.
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_name text not null check (char_length(trim(patient_name)) between 3 and 120),
  patient_phone text not null check (char_length(regexp_replace(patient_phone, '[^0-9]', '', 'g')) between 10 and 15),
  visit_date date not null,
  visit_time time without time zone not null,
  slot_minutes smallint not null default 15 check (slot_minutes = 15),
  status text not null default 'requested' check (status in ('requested', 'confirmed', 'cancelled', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint appointments_opening_schedule check (
    extract(dow from visit_date) between 0 and 4
    and visit_time >= time '12:00'
    and visit_time < time '19:00'
    and ((extract(hour from visit_time)::integer * 60 + extract(minute from visit_time)::integer - 720) % 15) = 0
    and extract(second from visit_time) = 0
  )
);

create unique index if not exists appointments_active_slot_unique
  on public.appointments (visit_date, visit_time)
  where status in ('requested', 'confirmed');

alter table public.appointments enable row level security;
revoke all on public.appointments from public, anon, authenticated;
grant insert (patient_name, patient_phone, visit_date, visit_time) on public.appointments to anon, authenticated;
grant select on public.appointments to authenticated;
grant update (status, updated_at) on public.appointments to authenticated;

drop policy if exists "Visitors can request an appointment" on public.appointments;
drop policy if exists "Admin can read appointment requests" on public.appointments;
drop policy if exists "Admin can update appointment requests" on public.appointments;
create policy "Visitors can request an appointment"
  on public.appointments for insert to anon, authenticated
  with check (status = 'requested' and slot_minutes = 15);
create policy "Admin can read appointment requests"
  on public.appointments for select to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'brainyhamid@gmail.com');
create policy "Admin can update appointment requests"
  on public.appointments for update to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'brainyhamid@gmail.com')
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'brainyhamid@gmail.com');

create or replace function public.booked_appointment_slots(p_date date)
returns table (visit_time time without time zone)
language sql
stable
security definer
set search_path = ''
as $$
  select a.visit_time
  from public.appointments as a
  where a.visit_date = p_date
    and a.status in ('requested', 'confirmed')
  order by a.visit_time;
$$;
revoke all on function public.booked_appointment_slots(date) from public, anon, authenticated;
grant execute on function public.booked_appointment_slots(date) to anon, authenticated;

create or replace function public.validate_appointment_request()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  tehran_now timestamp without time zone;
begin
  tehran_now := now() at time zone 'Asia/Tehran';
  if new.visit_date < tehran_now::date
    or (new.visit_date = tehran_now::date and new.visit_time <= tehran_now::time) then
    raise exception 'Appointment time must be in the future';
  end if;
  return new;
end;
$$;
drop trigger if exists validate_appointment_request_before_insert on public.appointments;
create trigger validate_appointment_request_before_insert
  before insert on public.appointments
  for each row execute function public.validate_appointment_request();
