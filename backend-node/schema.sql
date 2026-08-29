-- =====================================================================
-- ROADGUARD — Supabase database schema
-- Paste this into Supabase SQL Editor and click RUN.
-- (Dashboard -> SQL Editor -> New query -> paste -> Run)
-- =====================================================================

-- 1. Reports table (each row = one road-damage incident)
create table if not exists public.reports (
  id            uuid primary key default gen_random_uuid(),
  user_id       text,               -- who submitted (Supabase auth user id)
  reporter_email text,              -- submitter's email (for the dashboard)
  photo_url     text,
  damage_class  text,               -- "pothole" / "crack" / "manhole"
  confidence    float,
  severity_score float,
  severity_label text,              -- LOW / MEDIUM / HIGH / CRITICAL
  latitude      float,
  longitude     float,
  place_name    text,               -- human-readable location (reverse geocoded)
  report_count  int  default 1,     -- how many citizens reported this same damage
  status        text default 'reported',
  -- status flow: reported -> verified -> assigned -> in_progress -> completed -> closed
  assigned_team text,
  notes         text,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

-- 2. Optional: repair timeline (before/after photos + status changes)
create table if not exists public.repair_events (
  id         uuid primary key default gen_random_uuid(),
  report_id  uuid references public.reports(id) on delete cascade,
  status     text,
  photo_url  text,                  -- after-repair photo
  note       text,
  created_at timestamptz default now()
);

-- 3. Index for fast nearby-lookup (used by duplicate detection)
create index if not exists reports_lat_lng_idx on public.reports (latitude, longitude);

-- 4. (Optional) Allow anonymous reads for the public heatmap.
--    Enable Row Level Security in Auth -> Policies, or disable RLS for quick testing:
alter table public.reports enable row level security;

create policy "public read reports"
  on public.reports for select
  using (true);

create policy "public insert reports"
  on public.reports for insert
  with check (true);

create policy "public update reports"
  on public.reports for update
  using (true);

-- =====================================================================
-- 5. STORAGE POLICIES — REQUIRED for photo uploads to work!
--    (Without these, photo_url stays null because the anon key can't
--     write to the storage bucket.)
-- =====================================================================

create policy "public read reports bucket"
  on storage.objects for select
  using (bucket_id = 'reports');

create policy "public insert reports bucket"
  on storage.objects for insert
  with check (bucket_id = 'reports');

-- =====================================================================
-- 6. Add the annotated image column (if you already created the table,
--    this makes the new column without wiping data)
-- =====================================================================

alter table public.reports add column if not exists annotated_url text;

-- 7. Add the new columns for Phase 5 (dashboard)
alter table public.reports add column if not exists place_name text;
alter table public.reports add column if not exists reporter_email text;

-- 8. Admin message column (shown to the citizen when resolved/dismissed)
alter table public.reports add column if not exists admin_message text;
