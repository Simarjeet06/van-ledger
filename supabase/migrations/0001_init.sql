-- Van Ledger: initial schema
-- Run this once in the Supabase SQL editor (or via `supabase db push`).

-- ---------------------------------------------------------------------------
-- Users
-- ---------------------------------------------------------------------------

-- Phone numbers allowed to sign up themselves as admins (papa, brother, cousin).
-- Drivers never sign up; an admin creates their account.
create table public.admin_allowlist (
  phone text primary key check (phone ~ '^[6-9][0-9]{9}$'),
  name  text not null
);

create table public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  username       text not null unique check (username ~ '^[a-z0-9_]{3,30}$'),
  full_name      text not null,
  phone          text not null unique check (phone ~ '^[6-9][0-9]{9}$'),
  role           text not null check (role in ('admin', 'driver')),
  shift          text check (shift in ('day', 'night')),
  monthly_salary numeric(10, 2) check (monthly_salary >= 0),
  active         boolean not null default true,
  created_at     timestamptz not null default now(),
  -- drivers must have a shift and salary; admins have neither
  constraint driver_fields check (
    (role = 'driver' and shift is not null and monthly_salary is not null)
    or (role = 'admin' and shift is null and monthly_salary is null)
  )
);

-- ---------------------------------------------------------------------------
-- Helpers used by row-level security
-- ---------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role = 'admin' and active
  );
$$;

create or replace function public.my_driver_shift()
returns text
language sql stable security definer set search_path = public
as $$
  select shift from profiles where id = auth.uid() and role = 'driver' and active;
$$;

-- India time, so "today" matches the van's day rather than UTC.
create or replace function public.today_ist()
returns date
language sql stable
as $$
  select (now() at time zone 'Asia/Kolkata')::date;
$$;

-- ---------------------------------------------------------------------------
-- Money
-- ---------------------------------------------------------------------------

create table public.fixed_costs (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  category   text not null check (category in ('emi', 'insurance', 'permit_tax', 'other')),
  amount     numeric(10, 2) not null check (amount > 0),
  due_day    int not null check (due_day between 1 and 28),
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.expenses (
  id            uuid primary key default gen_random_uuid(),
  entry_date    date not null,
  shift         text not null check (shift in ('day', 'night', 'common')),
  category      text not null check (category in (
                  'diesel', 'food', 'repair', 'service', 'toll', 'other',
                  'substitute', 'emi', 'insurance', 'permit_tax')),
  amount        numeric(10, 2) not null check (amount > 0),
  reason        text not null check (length(trim(reason)) > 0),
  odometer_km   int check (odometer_km >= 0),
  bill_path     text,
  -- for 'substitute': the regular driver whose salary is reduced
  driver_id     uuid references public.profiles (id),
  -- set when generated from a fixed cost, so a month is never posted twice
  fixed_cost_id uuid references public.fixed_costs (id) on delete set null,
  created_by    uuid not null default auth.uid() references public.profiles (id),
  created_at    timestamptz not null default now(),
  updated_by    uuid references public.profiles (id),
  updated_at    timestamptz,
  constraint substitute_needs_driver check ((category = 'substitute') = (driver_id is not null))
);

-- not partial, so it can back ON CONFLICT; NULLs never clash
create unique index expenses_fixed_cost_once on public.expenses (fixed_cost_id, entry_date);
create index expenses_date on public.expenses (entry_date);

create table public.payments_received (
  id           uuid primary key default gen_random_uuid(),
  -- the day the money was received
  entry_date   date not null,
  -- the days this payment covers (1 to 3 days are common)
  period_from  date not null,
  period_to    date not null,
  shift        text not null check (shift in ('day', 'night')),
  amount       numeric(10, 2) not null check (amount > 0),
  payer        text not null check (length(trim(payer)) > 0),
  note         text,
  bill_path    text,
  created_by   uuid not null default auth.uid() references public.profiles (id),
  created_at   timestamptz not null default now(),
  updated_by   uuid references public.profiles (id),
  updated_at   timestamptz,
  constraint period_order check (period_from <= period_to)
);

create index payments_received_date on public.payments_received (entry_date);

-- Advances and salary handed to a driver. These pay out the salary; they are not
-- extra expenditure (the salary itself is counted in the monthly summary).
create table public.driver_payments (
  id          uuid primary key default gen_random_uuid(),
  driver_id   uuid not null references public.profiles (id),
  pay_date    date not null,
  kind        text not null check (kind in ('advance', 'salary')),
  amount      numeric(10, 2) not null check (amount > 0),
  note        text,
  created_by  uuid not null default auth.uid() references public.profiles (id),
  created_at  timestamptz not null default now()
);

create index driver_payments_driver_date on public.driver_payments (driver_id, pay_date);

-- Fill in updated_by / updated_at on edits.
create or replace function public.stamp_update()
returns trigger
language plpgsql
as $$
begin
  new.updated_by := auth.uid();
  new.updated_at := now();
  return new;
end;
$$;

create trigger expenses_stamp before update on public.expenses
  for each row execute function public.stamp_update();
create trigger payments_received_stamp before update on public.payments_received
  for each row execute function public.stamp_update();

-- ---------------------------------------------------------------------------
-- Audit log: every insert, edit and delete, with who did it
-- ---------------------------------------------------------------------------

create table public.audit_log (
  id         bigint generated always as identity primary key,
  table_name text not null,
  row_id     uuid not null,
  action     text not null check (action in ('insert', 'update', 'delete')),
  changed_by uuid,
  changed_at timestamptz not null default now(),
  old_data   jsonb,
  new_data   jsonb
);

create index audit_log_row on public.audit_log (table_name, row_id);

create or replace function public.write_audit()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into audit_log (table_name, row_id, action, changed_by, old_data, new_data)
  values (
    tg_table_name,
    coalesce(new.id, old.id),
    lower(tg_op),
    auth.uid(),
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );
  return coalesce(new, old);
end;
$$;

create trigger expenses_audit after insert or update or delete on public.expenses
  for each row execute function public.write_audit();
create trigger payments_received_audit after insert or update or delete on public.payments_received
  for each row execute function public.write_audit();
create trigger driver_payments_audit after insert or update or delete on public.driver_payments
  for each row execute function public.write_audit();
create trigger fixed_costs_audit after insert or update or delete on public.fixed_costs
  for each row execute function public.write_audit();
create trigger profiles_audit after insert or update or delete on public.profiles
  for each row execute function public.write_audit();

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

alter table public.admin_allowlist   enable row level security;
alter table public.profiles          enable row level security;
alter table public.fixed_costs       enable row level security;
alter table public.expenses          enable row level security;
alter table public.payments_received enable row level security;
alter table public.driver_payments   enable row level security;
alter table public.audit_log         enable row level security;

-- admin_allowlist: no policies, so only the server (secret key) can read it.

create policy "own profile or admin" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "admin adds profiles" on public.profiles
  for insert to authenticated with check (public.is_admin());
create policy "admin updates profiles" on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "admin manages fixed costs" on public.fixed_costs
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "admin manages driver payments" on public.driver_payments
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "admin reads audit log" on public.audit_log
  for select to authenticated using (public.is_admin());

-- Expenses: admins do everything. Drivers can only add everyday expenses for
-- their own shift (today or yesterday, since night shifts cross midnight), and
-- can only see what they added in that window. No edits or deletes.
create policy "admin manages expenses" on public.expenses
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "driver adds expense" on public.expenses
  for insert to authenticated with check (
    created_by = auth.uid()
    and shift = public.my_driver_shift()
    and category in ('diesel', 'food', 'repair', 'service', 'toll', 'other')
    and driver_id is null
    and fixed_cost_id is null
    and entry_date between public.today_ist() - 1 and public.today_ist()
  );

create policy "driver sees own recent expenses" on public.expenses
  for select to authenticated using (
    created_by = auth.uid() and entry_date >= public.today_ist() - 1
  );

create policy "admin manages payments received" on public.payments_received
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "driver adds payment received" on public.payments_received
  for insert to authenticated with check (
    created_by = auth.uid()
    and shift = public.my_driver_shift()
    and entry_date between public.today_ist() - 1 and public.today_ist()
  );

create policy "driver sees own recent payments" on public.payments_received
  for select to authenticated using (
    created_by = auth.uid() and entry_date >= public.today_ist() - 1
  );

-- ---------------------------------------------------------------------------
-- Bill photos: private bucket, files stored under <user id>/...
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public) values ('bills', 'bills', false)
  on conflict (id) do nothing;

create policy "upload own bills" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'bills' and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "read own bills or admin" on storage.objects
  for select to authenticated using (
    bucket_id = 'bills'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

create policy "admin deletes bills" on storage.objects
  for delete to authenticated using (bucket_id = 'bills' and public.is_admin());
