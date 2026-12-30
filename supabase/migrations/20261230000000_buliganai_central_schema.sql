-- ============================================================
-- BuliganAI (Municipality of Hinigaran) — Central Supabase SQL
-- Migration: 20261230000000_buliganai_central_schema.sql
-- ============================================================

-- 1. Registered Citizens (synced from offline SQLite)
create table if not exists public.citizens (
  id text primary key,
  full_name text not null,
  phone_number text not null unique,
  barangay text not null,
  purok text default '',
  pin_hash text not null,
  created_at bigint not null,
  updated_at timestamptz not null default now(),
  synced_at timestamptz not null default now()
);

-- 2. Official MDRRMO Announcements / Advisories
create table if not exists public.announcements (
  id text primary key,
  title text not null,
  body text not null,
  severity text not null default 'info' check (severity in ('info', 'warning', 'critical')),
  author text not null default 'MDRRMO Hinigaran',
  barangay_scope text not null default 'All Barangays',
  is_active boolean not null default true,
  created_at bigint not null,
  updated_at timestamptz not null default now()
);

-- 3. Hinigaran Evacuation Centers (remotely updatable when online, cached offline)
create table if not exists public.evacuation_centers (
  id text primary key,
  barangay text not null,
  facility_name text not null,
  capacity_persons integer not null default 0,
  status text not null default 'standby' check (status in ('standby', 'open', 'full', 'closed')),
  location_details text not null,
  has_standby_generator boolean not null default false,
  contact_person text not null,
  updated_at timestamptz not null default now()
);

-- 4. Verified Hinigaran Emergency Hotlines
create table if not exists public.emergency_contacts (
  id text primary key,
  name text not null,
  agency text not null,
  phone text not null,
  alt_phone text,
  role text not null,
  location text not null,
  available_24_7 boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 5. Human-in-the-Loop (HITL) Admin Audit Logs
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_email text not null,
  action_type text not null,
  summary text not null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Row Level Security (RLS)
-- ============================================================
alter table public.citizens enable row level security;
alter table public.announcements enable row level security;
alter table public.evacuation_centers enable row level security;
alter table public.emergency_contacts enable row level security;
alter table public.admin_audit_logs enable row level security;

-- Drop existing policies safely so migration is re-runnable
drop policy if exists "Public read active announcements" on public.announcements;
drop policy if exists "Admin manage announcements" on public.announcements;
drop policy if exists "Public read evacuation centers" on public.evacuation_centers;
drop policy if exists "Admin manage evacuation centers" on public.evacuation_centers;
drop policy if exists "Public read emergency contacts" on public.emergency_contacts;
drop policy if exists "Admin manage emergency contacts" on public.emergency_contacts;
drop policy if exists "Admin manage citizens" on public.citizens;
drop policy if exists "Admin manage audit logs" on public.admin_audit_logs;

-- Public disaster info: any citizen app can READ; only signed-in MDRRMO Admin can WRITE
create policy "Public read active announcements"
  on public.announcements for select
  using (is_active = true);

create policy "Admin manage announcements"
  on public.announcements for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "Public read evacuation centers"
  on public.evacuation_centers for select
  using (true);

create policy "Admin manage evacuation centers"
  on public.evacuation_centers for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "Public read emergency contacts"
  on public.emergency_contacts for select
  using (true);

create policy "Admin manage emergency contacts"
  on public.emergency_contacts for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Citizens table: ONLY authenticated MDRRMO Admin can view/manage all citizen records
create policy "Admin manage citizens"
  on public.citizens for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Audit logs: ONLY authenticated MDRRMO Admin can read/insert
create policy "Admin manage audit logs"
  on public.admin_audit_logs for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- ============================================================
-- Safe Offline-to-Online Citizen Sync Function (RPC)
-- Lets a citizen phone sync its own profile without exposing
-- other citizens' phone numbers or records.
-- ============================================================
create or replace function public.sync_citizen_profile(
  p_id text,
  p_full_name text,
  p_phone_number text,
  p_barangay text,
  p_purok text,
  p_pin_hash text,
  p_created_at bigint
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.citizens (
    id, full_name, phone_number, barangay, purok, pin_hash, created_at, updated_at, synced_at
  )
  values (
    p_id, p_full_name, p_phone_number, p_barangay, coalesce(p_purok, ''), p_pin_hash, p_created_at, now(), now()
  )
  on conflict (phone_number) do update set
    full_name = excluded.full_name,
    barangay = excluded.barangay,
    purok = excluded.purok,
    pin_hash = excluded.pin_hash,
    updated_at = now(),
    synced_at = now()
  where public.citizens.id = excluded.id;
end;
$$;

grant execute on function public.sync_citizen_profile(text, text, text, text, text, text, bigint) to anon, authenticated;
