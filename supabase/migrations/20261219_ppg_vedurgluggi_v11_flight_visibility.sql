-- Veðurgluggi v11: per-flight visibility. Safe to run on the existing v10 schema.
-- Default is private. Other signed-in users may read only public flights.
-- Private flights are never readable by anyone except the owner.

alter table public.ppg_flights
  add column if not exists visibility text not null default 'private';

alter table public.ppg_flights
  drop constraint if exists ppg_flights_visibility;

alter table public.ppg_flights
  add constraint ppg_flights_visibility check (visibility in ('public', 'private'));

create index if not exists ppg_flights_public_user_idx
  on public.ppg_flights (user_id, flown_on desc)
  where visibility = 'public';

drop policy if exists ppg_flights_select on public.ppg_flights;
create policy ppg_flights_select
  on public.ppg_flights for select to authenticated
  using (
    (select auth.uid()) = user_id
    or visibility = 'public'
  );
