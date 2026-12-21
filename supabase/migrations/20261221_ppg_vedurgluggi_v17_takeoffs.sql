-- Veðurgluggi v17: private takeoffs and admin approval of shared takeoffs.
-- Safe to run on the existing v12 shared-takeoff schema.

alter table public.ppg_shared_takeoffs
  add column if not exists status text not null default 'approved';

alter table public.ppg_shared_takeoffs
  drop constraint if exists ppg_shared_takeoffs_status;

alter table public.ppg_shared_takeoffs
  add constraint ppg_shared_takeoffs_status check (status in ('pending', 'approved', 'rejected'));

update public.ppg_shared_takeoffs set status = 'approved' where status is null or status = '';

create table if not exists public.ppg_admins (
  user_id uuid primary key references public.ppg_profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

insert into public.ppg_admins (user_id)
select id from public.ppg_profiles
where lower(username) in ('throstur', 'throsturfh', 'thorstur', 'throstur_fh')
on conflict (user_id) do nothing;

create table if not exists public.ppg_private_takeoffs (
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
  constraint ppg_private_takeoffs_id_len check (char_length(id) between 8 and 80),
  constraint ppg_private_takeoffs_name_len check (char_length(name) between 1 and 80),
  constraint ppg_private_takeoffs_lat check (lat between 63 and 67.6),
  constraint ppg_private_takeoffs_lon check (lon between -25.5 and -12),
  constraint ppg_private_takeoffs_note_len check (char_length(note) <= 240)
);

create index if not exists ppg_private_takeoffs_user_idx
  on public.ppg_private_takeoffs (user_id, created_at desc);

create or replace function public.ppg_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.ppg_admins a where a.user_id = (select auth.uid())
  );
$$;

revoke all on function public.ppg_is_admin() from public;
grant execute on function public.ppg_is_admin() to anon, authenticated;

revoke all on table public.ppg_admins from anon, public;
grant select on table public.ppg_admins to authenticated;
grant select, insert, update, delete on table public.ppg_admins to service_role;

alter table public.ppg_admins enable row level security;
drop policy if exists ppg_admins_select on public.ppg_admins;
create policy ppg_admins_select
  on public.ppg_admins for select to authenticated
  using ((select auth.uid()) = user_id or public.ppg_is_admin());

revoke all on table public.ppg_private_takeoffs from anon, public;
grant select, insert, update, delete on table public.ppg_private_takeoffs to authenticated;
grant select, insert, update, delete on table public.ppg_private_takeoffs to service_role;

alter table public.ppg_private_takeoffs enable row level security;

drop policy if exists ppg_private_takeoffs_select on public.ppg_private_takeoffs;
create policy ppg_private_takeoffs_select
  on public.ppg_private_takeoffs for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists ppg_private_takeoffs_insert on public.ppg_private_takeoffs;
create policy ppg_private_takeoffs_insert
  on public.ppg_private_takeoffs for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists ppg_private_takeoffs_update on public.ppg_private_takeoffs;
create policy ppg_private_takeoffs_update
  on public.ppg_private_takeoffs for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists ppg_private_takeoffs_delete on public.ppg_private_takeoffs;
create policy ppg_private_takeoffs_delete
  on public.ppg_private_takeoffs for delete to authenticated
  using ((select auth.uid()) = user_id);

grant update on table public.ppg_shared_takeoffs to authenticated;

drop policy if exists ppg_shared_takeoffs_select on public.ppg_shared_takeoffs;
create policy ppg_shared_takeoffs_select
  on public.ppg_shared_takeoffs for select to anon, authenticated
  using (
    status = 'approved'
    or (select auth.uid()) = user_id
    or public.ppg_is_admin()
  );

drop policy if exists ppg_shared_takeoffs_insert on public.ppg_shared_takeoffs;
create policy ppg_shared_takeoffs_insert
  on public.ppg_shared_takeoffs for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and status = 'pending'
  );

drop policy if exists ppg_shared_takeoffs_update on public.ppg_shared_takeoffs;
create policy ppg_shared_takeoffs_update
  on public.ppg_shared_takeoffs for update to authenticated
  using (public.ppg_is_admin() or (select auth.uid()) = user_id)
  with check (public.ppg_is_admin() or ((select auth.uid()) = user_id and status = 'pending'));

drop policy if exists ppg_shared_takeoffs_delete on public.ppg_shared_takeoffs;
create policy ppg_shared_takeoffs_delete
  on public.ppg_shared_takeoffs for delete to authenticated
  using ((select auth.uid()) = user_id or public.ppg_is_admin());
