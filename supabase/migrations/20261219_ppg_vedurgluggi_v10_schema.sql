-- Veðurgluggi v10: user accounts, flightbook, friends, messages, challenges.
-- Frontend uses these exact table and column names.
-- RLS is strict: TO authenticated and (select auth.uid()).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.ppg_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  display_name text not null default '',
  flighttrack_enabled boolean not null default false,
  flightlog_user_id text,
  syride_username text,
  share_flights_with_friends boolean not null default false,
  challenge_notifications_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ppg_profiles_username_len check (char_length(username) between 3 and 24),
  constraint ppg_profiles_username_format check (username ~ '^[A-Za-z0-9_]+$')
);

create unique index if not exists ppg_profiles_username_lower_idx
  on public.ppg_profiles (lower(username));

create table if not exists public.ppg_user_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  flown_to_ids text[] not null default '{}',
  favorite_to_ids text[] not null default '{}',
  favorite_station_ids text[] not null default '{}',
  favorite_pixweather_ids text[] not null default '{}',
  pilot_preset text not null default 'flugmadur',
  show_forecast_vs_actual boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.ppg_friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.ppg_profiles (id) on delete cascade,
  addressee_id uuid not null references public.ppg_profiles (id) on delete cascade,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ppg_friendships_status check (status in ('pending', 'accepted', 'declined')),
  constraint ppg_friendships_not_self check (requester_id <> addressee_id),
  constraint ppg_friendships_pair unique (requester_id, addressee_id)
);

create index if not exists ppg_friendships_addressee_idx on public.ppg_friendships (addressee_id, status);
create index if not exists ppg_friendships_requester_idx on public.ppg_friendships (requester_id, status);

create table if not exists public.ppg_flights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.ppg_profiles (id) on delete cascade,
  source text not null default 'manual',
  flown_on date,
  started_at timestamptz,
  duration_min numeric,
  max_alt_m numeric,
  max_distance_km numeric,
  launch_lat double precision,
  launch_lon double precision,
  to_id text,
  to_name text,
  notes text,
  created_at timestamptz not null default now(),
  constraint ppg_flights_source check (source in ('manual', 'igc', 'csv', 'flightlog', 'syride'))
);

create index if not exists ppg_flights_user_idx on public.ppg_flights (user_id, flown_on desc);
create index if not exists ppg_flights_to_idx on public.ppg_flights (to_id);

create table if not exists public.ppg_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.ppg_profiles (id) on delete cascade,
  recipient_id uuid not null references public.ppg_profiles (id) on delete cascade,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint ppg_messages_body_len check (char_length(body) between 1 and 2000),
  constraint ppg_messages_not_self check (sender_id <> recipient_id)
);

create index if not exists ppg_messages_pair_idx
  on public.ppg_messages (sender_id, recipient_id, created_at);
create index if not exists ppg_messages_recipient_unread_idx
  on public.ppg_messages (recipient_id, read_at);

create table if not exists public.ppg_challenges (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  title text not null,
  description text not null default '',
  period text not null,
  metric text not null,
  to_id text,
  to_ids text[] not null default '{}',
  starts_at timestamptz,
  ends_at timestamptz,
  created_by uuid references public.ppg_profiles (id) on delete set null,
  is_starter boolean not null default false,
  created_at timestamptz not null default now(),
  constraint ppg_challenges_period check (period in ('weekly', 'monthly')),
  constraint ppg_challenges_metric check (metric in ('distance_km', 'duration_min', 'flights_count', 'max_alt_m', 'to_count'))
);

create table if not exists public.ppg_challenge_entries (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.ppg_challenges (id) on delete cascade,
  user_id uuid not null references public.ppg_profiles (id) on delete cascade,
  best_value numeric not null default 0,
  verified boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint ppg_challenge_entries_unique unique (challenge_id, user_id)
);

create index if not exists ppg_challenge_entries_challenge_idx
  on public.ppg_challenge_entries (challenge_id, best_value desc);

create table if not exists public.ppg_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.ppg_profiles (id) on delete cascade,
  actor_id uuid references public.ppg_profiles (id) on delete set null,
  kind text not null,
  challenge_id uuid references public.ppg_challenges (id) on delete cascade,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint ppg_notifications_kind check (kind in ('challenge_join', 'challenge_record', 'friend_request', 'message'))
);

create index if not exists ppg_notifications_user_idx
  on public.ppg_notifications (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Grants (Data API opt-in) + RLS
-- ---------------------------------------------------------------------------

revoke all on table public.ppg_profiles from anon, public;
revoke all on table public.ppg_user_state from anon, public;
revoke all on table public.ppg_friendships from anon, public;
revoke all on table public.ppg_flights from anon, public;
revoke all on table public.ppg_messages from anon, public;
revoke all on table public.ppg_challenges from anon, public;
revoke all on table public.ppg_challenge_entries from anon, public;
revoke all on table public.ppg_notifications from anon, public;

grant select, insert, update, delete on table public.ppg_profiles to authenticated;
grant select, insert, update, delete on table public.ppg_user_state to authenticated;
grant select, insert, update, delete on table public.ppg_friendships to authenticated;
grant select, insert, update, delete on table public.ppg_flights to authenticated;
grant select, insert, update, delete on table public.ppg_messages to authenticated;
grant select, insert, update, delete on table public.ppg_challenges to authenticated;
grant select, insert, update, delete on table public.ppg_challenge_entries to authenticated;
grant select, insert, update, delete on table public.ppg_notifications to authenticated;

grant select, insert, update, delete on table public.ppg_profiles to service_role;
grant select, insert, update, delete on table public.ppg_user_state to service_role;
grant select, insert, update, delete on table public.ppg_friendships to service_role;
grant select, insert, update, delete on table public.ppg_flights to service_role;
grant select, insert, update, delete on table public.ppg_messages to service_role;
grant select, insert, update, delete on table public.ppg_challenges to service_role;
grant select, insert, update, delete on table public.ppg_challenge_entries to service_role;
grant select, insert, update, delete on table public.ppg_notifications to service_role;

alter table public.ppg_profiles enable row level security;
alter table public.ppg_user_state enable row level security;
alter table public.ppg_friendships enable row level security;
alter table public.ppg_flights enable row level security;
alter table public.ppg_messages enable row level security;
alter table public.ppg_challenges enable row level security;
alter table public.ppg_challenge_entries enable row level security;
alter table public.ppg_notifications enable row level security;

-- Profiles: signed-in pilots can search each other; each user edits only their row.
drop policy if exists ppg_profiles_select on public.ppg_profiles;
create policy ppg_profiles_select
  on public.ppg_profiles for select to authenticated
  using (true);

drop policy if exists ppg_profiles_insert on public.ppg_profiles;
create policy ppg_profiles_insert
  on public.ppg_profiles for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists ppg_profiles_update on public.ppg_profiles;
create policy ppg_profiles_update
  on public.ppg_profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists ppg_profiles_delete on public.ppg_profiles;
create policy ppg_profiles_delete
  on public.ppg_profiles for delete to authenticated
  using ((select auth.uid()) = id);

-- User state: owner always; accepted friends may read flown TOs when sharing is on.
drop policy if exists ppg_user_state_select on public.ppg_user_state;
create policy ppg_user_state_select
  on public.ppg_user_state for select to authenticated
  using (
    (select auth.uid()) = user_id
    or exists (
      select 1
      from public.ppg_friendships f
      join public.ppg_profiles p on p.id = ppg_user_state.user_id
      where f.status = 'accepted'
        and p.share_flights_with_friends = true
        and (
          (f.requester_id = (select auth.uid()) and f.addressee_id = ppg_user_state.user_id)
          or (f.addressee_id = (select auth.uid()) and f.requester_id = ppg_user_state.user_id)
        )
    )
  );

drop policy if exists ppg_user_state_insert on public.ppg_user_state;
create policy ppg_user_state_insert
  on public.ppg_user_state for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists ppg_user_state_update on public.ppg_user_state;
create policy ppg_user_state_update
  on public.ppg_user_state for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists ppg_user_state_delete on public.ppg_user_state;
create policy ppg_user_state_delete
  on public.ppg_user_state for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Friendships
drop policy if exists ppg_friendships_select on public.ppg_friendships;
create policy ppg_friendships_select
  on public.ppg_friendships for select to authenticated
  using (
    (select auth.uid()) = requester_id
    or (select auth.uid()) = addressee_id
  );

drop policy if exists ppg_friendships_insert on public.ppg_friendships;
create policy ppg_friendships_insert
  on public.ppg_friendships for insert to authenticated
  with check ((select auth.uid()) = requester_id);

drop policy if exists ppg_friendships_update on public.ppg_friendships;
create policy ppg_friendships_update
  on public.ppg_friendships for update to authenticated
  using (
    (select auth.uid()) = requester_id
    or (select auth.uid()) = addressee_id
  )
  with check (
    (select auth.uid()) = requester_id
    or (select auth.uid()) = addressee_id
  );

drop policy if exists ppg_friendships_delete on public.ppg_friendships;
create policy ppg_friendships_delete
  on public.ppg_friendships for delete to authenticated
  using (
    (select auth.uid()) = requester_id
    or (select auth.uid()) = addressee_id
  );

-- Flights: owner, plus accepted friends when the owner shares flighttrack.
drop policy if exists ppg_flights_select on public.ppg_flights;
create policy ppg_flights_select
  on public.ppg_flights for select to authenticated
  using (
    (select auth.uid()) = user_id
    or exists (
      select 1
      from public.ppg_friendships f
      join public.ppg_profiles p on p.id = ppg_flights.user_id
      where f.status = 'accepted'
        and p.share_flights_with_friends = true
        and (
          (f.requester_id = (select auth.uid()) and f.addressee_id = ppg_flights.user_id)
          or (f.addressee_id = (select auth.uid()) and f.requester_id = ppg_flights.user_id)
        )
    )
  );

drop policy if exists ppg_flights_insert on public.ppg_flights;
create policy ppg_flights_insert
  on public.ppg_flights for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists ppg_flights_update on public.ppg_flights;
create policy ppg_flights_update
  on public.ppg_flights for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists ppg_flights_delete on public.ppg_flights;
create policy ppg_flights_delete
  on public.ppg_flights for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Messages: only the two accepted friends in the conversation.
drop policy if exists ppg_messages_select on public.ppg_messages;
create policy ppg_messages_select
  on public.ppg_messages for select to authenticated
  using (
    (select auth.uid()) = sender_id
    or (select auth.uid()) = recipient_id
  );

drop policy if exists ppg_messages_insert on public.ppg_messages;
create policy ppg_messages_insert
  on public.ppg_messages for insert to authenticated
  with check (
    (select auth.uid()) = sender_id
    and exists (
      select 1 from public.ppg_friendships f
      where f.status = 'accepted'
        and (
          (f.requester_id = sender_id and f.addressee_id = recipient_id)
          or (f.addressee_id = sender_id and f.requester_id = recipient_id)
        )
    )
  );

drop policy if exists ppg_messages_update on public.ppg_messages;
create policy ppg_messages_update
  on public.ppg_messages for update to authenticated
  using ((select auth.uid()) = recipient_id)
  with check ((select auth.uid()) = recipient_id);

drop policy if exists ppg_messages_delete on public.ppg_messages;
create policy ppg_messages_delete
  on public.ppg_messages for delete to authenticated
  using (
    (select auth.uid()) = sender_id
    or (select auth.uid()) = recipient_id
  );

-- Challenges
drop policy if exists ppg_challenges_select on public.ppg_challenges;
create policy ppg_challenges_select
  on public.ppg_challenges for select to authenticated
  using (true);

drop policy if exists ppg_challenges_insert on public.ppg_challenges;
create policy ppg_challenges_insert
  on public.ppg_challenges for insert to authenticated
  with check ((select auth.uid()) = created_by and is_starter = false);

drop policy if exists ppg_challenges_update on public.ppg_challenges;
create policy ppg_challenges_update
  on public.ppg_challenges for update to authenticated
  using ((select auth.uid()) = created_by and is_starter = false)
  with check ((select auth.uid()) = created_by and is_starter = false);

drop policy if exists ppg_challenges_delete on public.ppg_challenges;
create policy ppg_challenges_delete
  on public.ppg_challenges for delete to authenticated
  using ((select auth.uid()) = created_by and is_starter = false);

-- Challenge entries: leaderboard is readable; each pilot writes their own row.
drop policy if exists ppg_challenge_entries_select on public.ppg_challenge_entries;
create policy ppg_challenge_entries_select
  on public.ppg_challenge_entries for select to authenticated
  using (true);

drop policy if exists ppg_challenge_entries_insert on public.ppg_challenge_entries;
create policy ppg_challenge_entries_insert
  on public.ppg_challenge_entries for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists ppg_challenge_entries_update on public.ppg_challenge_entries;
create policy ppg_challenge_entries_update
  on public.ppg_challenge_entries for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists ppg_challenge_entries_delete on public.ppg_challenge_entries;
create policy ppg_challenge_entries_delete
  on public.ppg_challenge_entries for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Notifications: recipient reads/updates; actor may insert a notice for a friend.
drop policy if exists ppg_notifications_select on public.ppg_notifications;
create policy ppg_notifications_select
  on public.ppg_notifications for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists ppg_notifications_insert on public.ppg_notifications;
create policy ppg_notifications_insert
  on public.ppg_notifications for insert to authenticated
  with check (
    (select auth.uid()) = actor_id
    and user_id <> (select auth.uid())
  );

drop policy if exists ppg_notifications_update on public.ppg_notifications;
create policy ppg_notifications_update
  on public.ppg_notifications for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists ppg_notifications_delete on public.ppg_notifications;
create policy ppg_notifications_delete
  on public.ppg_notifications for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Signup trigger: create profile + empty user state
-- ---------------------------------------------------------------------------

create or replace function public.ppg_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  chosen_username text;
  chosen_display text;
begin
  chosen_username := nullif(trim(new.raw_user_meta_data->>'username'), '');
  chosen_display := coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), 'Flugmaður');
  if chosen_username is null or chosen_username !~ '^[A-Za-z0-9_]{3,24}$' then
    chosen_username := 'flugmadur_' || substr(replace(new.id::text, '-', ''), 1, 8);
  end if;
  insert into public.ppg_profiles (id, username, display_name)
  values (new.id, chosen_username, chosen_display)
  on conflict (id) do nothing;
  insert into public.ppg_user_state (user_id)
  values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke all on function public.ppg_handle_new_user() from public, anon, authenticated;

drop trigger if exists ppg_on_auth_user_created on auth.users;
create trigger ppg_on_auth_user_created
  after insert on auth.users
  for each row execute function public.ppg_handle_new_user();

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------

alter table public.ppg_messages replica identity full;
alter table public.ppg_notifications replica identity full;
alter table public.ppg_friendships replica identity full;
alter table public.ppg_challenge_entries replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ppg_messages'
  ) then
    alter publication supabase_realtime add table public.ppg_messages;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ppg_notifications'
  ) then
    alter publication supabase_realtime add table public.ppg_notifications;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ppg_friendships'
  ) then
    alter publication supabase_realtime add table public.ppg_friendships;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ppg_challenge_entries'
  ) then
    alter publication supabase_realtime add table public.ppg_challenge_entries;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Five starter challenges. Hafrafell matches both hopp-7 and hopp-6.
-- ---------------------------------------------------------------------------

insert into public.ppg_challenges (
  id, slug, title, description, period, metric, to_id, to_ids, is_starter
) values
  (
    '11111111-1111-4111-8111-111111111101',
    'hafrafell-lengsta-vika',
    'Hafrafell: lengsta flug vikunnar',
    'Lengsta flug í km frá Hafrafelli. Gildir bæði Hafrafell 1 (hopp-7) og Hafrafell 3 (hopp-6).',
    'weekly',
    'distance_km',
    'hopp-7',
    array['hopp-7', 'hopp-6'],
    true
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'flest-flug-vika',
    'Flest flug vikunnar',
    'Skráðu sem flest flug á þessari viku.',
    'weekly',
    'flights_count',
    null,
    '{}',
    true
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'hafrafell-timi-vika',
    'Hafrafell: lengsti flugtími vikunnar',
    'Lengsti flugtími í mínútum frá Hafrafelli. Gildir bæði hopp-7 og hopp-6.',
    'weekly',
    'duration_min',
    'hopp-7',
    array['hopp-7', 'hopp-6'],
    true
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'lengsti-timi-manudur',
    'Lengsti flugtími mánaðarins',
    'Lengsta flug mánaðarins, mælt í mínútum.',
    'monthly',
    'duration_min',
    null,
    '{}',
    true
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'flestir-stadir-manudur',
    'Flestir tökustaðir mánaðarins',
    'Fljúgðu á sem flesta ólíka tökustaði í þessum mánuði.',
    'monthly',
    'to_count',
    null,
    '{}',
    true
  )
on conflict (id) do update set
  slug = excluded.slug,
  title = excluded.title,
  description = excluded.description,
  period = excluded.period,
  metric = excluded.metric,
  to_id = excluded.to_id,
  to_ids = excluded.to_ids,
  is_starter = true;
