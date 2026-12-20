-- Veðurgluggi v12: shared user-added takeoffs.
-- Safe to run on the existing v10/v11 schema.
-- Everyone, including signed-out visitors, can read the rows.
-- Only a signed-in user can insert, and only as themselves.
-- Only the user who added a place can delete it.

create table if not exists public.ppg_shared_takeoffs (
  id text primary key,
  user_id uuid not null references public.ppg_profiles (id) on delete cascade,
  name text not null,
  lat double precision not null,
  lon double precision not null,
  dir text not null default '',
  sector_center_deg double precision,
  sector_width_deg double precision,
  note text not null default '',
  created_at timestamptz not null default now(),
  constraint ppg_shared_takeoffs_id_len check (char_length(id) between 8 and 80),
  constraint ppg_shared_takeoffs_name_len check (char_length(name) between 1 and 80),
  constraint ppg_shared_takeoffs_lat check (lat between 63 and 67.6),
  constraint ppg_shared_takeoffs_lon check (lon between -25.5 and -12),
  constraint ppg_shared_takeoffs_note_len check (char_length(note) <= 240),
  constraint ppg_shared_takeoffs_sector_center check (
    sector_center_deg is null or (sector_center_deg >= 0 and sector_center_deg < 360)
  ),
  constraint ppg_shared_takeoffs_sector_width check (
    sector_width_deg is null or (sector_width_deg > 0 and sector_width_deg <= 360)
  )
);

create index if not exists ppg_shared_takeoffs_user_idx
  on public.ppg_shared_takeoffs (user_id, created_at desc);

revoke all on table public.ppg_shared_takeoffs from anon, public;
grant select on table public.ppg_shared_takeoffs to anon, authenticated;
grant insert, delete on table public.ppg_shared_takeoffs to authenticated;
grant select, insert, update, delete on table public.ppg_shared_takeoffs to service_role;

alter table public.ppg_shared_takeoffs enable row level security;

drop policy if exists ppg_shared_takeoffs_select on public.ppg_shared_takeoffs;
create policy ppg_shared_takeoffs_select
  on public.ppg_shared_takeoffs for select to anon, authenticated
  using (true);

drop policy if exists ppg_shared_takeoffs_insert on public.ppg_shared_takeoffs;
create policy ppg_shared_takeoffs_insert
  on public.ppg_shared_takeoffs for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists ppg_shared_takeoffs_delete on public.ppg_shared_takeoffs;
create policy ppg_shared_takeoffs_delete
  on public.ppg_shared_takeoffs for delete to authenticated
  using ((select auth.uid()) = user_id);
