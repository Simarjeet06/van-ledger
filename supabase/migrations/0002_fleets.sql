-- Van Ledger: fleets, and income visible to admins only.
-- Run once in the Supabase SQL editor after 0001_init.sql.
--
-- A fleet is one vehicle. Drivers, entries and fixed costs belong to a fleet,
-- so more vans can be added later without mixing up their money.
-- Drivers can no longer add or see payments received; only admins handle income.

begin;

-- ---------------------------------------------------------------------------
-- Fleets
-- ---------------------------------------------------------------------------

create table public.fleets (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(trim(name)) between 1 and 40),
  -- number plate, stored in capitals without spaces, e.g. PB10AB1234
  reg_number text unique check (reg_number ~ '^[A-Z0-9]{4,12}$'),
  vehicle    text,
  route      text,
  notes      text,
  -- fleets are never deleted (their entries must stay); they are switched off
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.fleets (name, vehicle) values ('Van 1', 'Bolero');

-- ---------------------------------------------------------------------------
-- Link everything to a fleet. Existing rows go to Van 1.
-- ---------------------------------------------------------------------------

alter table public.profiles add column fleet_id uuid references public.fleets (id);
update public.profiles set fleet_id = (select id from public.fleets where name = 'Van 1')
  where role = 'driver';
-- drivers belong to exactly one fleet; admins see every fleet
alter table public.profiles add constraint driver_has_fleet
  check ((role = 'driver') = (fleet_id is not null));

alter table public.fixed_costs add column fleet_id uuid references public.fleets (id);
alter table public.expenses add column fleet_id uuid references public.fleets (id);
alter table public.payments_received add column fleet_id uuid references public.fleets (id);

update public.fixed_costs set fleet_id = (select id from public.fleets where name = 'Van 1');
update public.expenses set fleet_id = (select id from public.fleets where name = 'Van 1');
update public.payments_received set fleet_id = (select id from public.fleets where name = 'Van 1');

alter table public.fixed_costs alter column fleet_id set not null;
alter table public.expenses alter column fleet_id set not null;
alter table public.payments_received alter column fleet_id set not null;

create index fixed_costs_fleet on public.fixed_costs (fleet_id);
create index expenses_fleet_date on public.expenses (fleet_id, entry_date);
create index payments_received_fleet_date on public.payments_received (fleet_id, entry_date);

-- ---------------------------------------------------------------------------
-- Access rules
-- ---------------------------------------------------------------------------

create or replace function public.my_driver_fleet()
returns uuid
language sql stable security definer set search_path = public
as $$
  select fleet_id from profiles where id = auth.uid() and role = 'driver' and active;
$$;

alter table public.fleets enable row level security;
grant select, insert, update on public.fleets to authenticated;

create policy "admin reads fleets" on public.fleets
  for select to authenticated using (public.is_admin());
create policy "admin adds fleets" on public.fleets
  for insert to authenticated with check (public.is_admin());
create policy "admin updates fleets" on public.fleets
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "driver reads own fleet" on public.fleets
  for select to authenticated using (id = public.my_driver_fleet());

-- Drivers add everyday expenses for their own fleet and shift only.
drop policy "driver adds expense" on public.expenses;
create policy "driver adds expense" on public.expenses
  for insert to authenticated with check (
    created_by = auth.uid()
    and fleet_id = public.my_driver_fleet()
    and shift = public.my_driver_shift()
    and category in ('diesel', 'food', 'repair', 'service', 'toll', 'other')
    and driver_id is null
    and fixed_cost_id is null
    and entry_date between public.today_ist() - 1 and public.today_ist()
  );

-- Income is admin-only: drivers can no longer add or read payments received.
drop policy "driver adds payment received" on public.payments_received;
drop policy "driver sees own recent payments" on public.payments_received;

create trigger fleets_audit after insert or update or delete on public.fleets
  for each row execute function public.write_audit();

commit;
