import type { RealtimeChannel, User } from '@supabase/supabase-js';
import { parseChallengeRow, STARTER_CHALLENGES, type ChallengeDef } from './challenges';
import { flightVisibility, type FlightRecord } from './flights';
import { authRedirectUrl } from './authRedirect';
import { getSupabase, isSchemaMissing, SCHEMA_MISSING_IS } from './supabase';
import { resolveFriendRequest } from './friendships';
import { customSpotFromRow, rowFromCustomSpot } from './sharedTakeoffs';
import type { CustomSpot } from './storage';
import type { RemoteUserState } from './userLocal';
import type { PresetId } from '../types';

export interface CloudProfile {
  id: string;
  username: string;
  display_name: string;
  flighttrack_enabled: boolean;
  flightlog_user_id: string | null;
  syride_username: string | null;
  share_flights_with_friends: boolean;
  challenge_notifications_enabled: boolean;
}

export interface FriendshipRow {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: 'pending' | 'accepted' | 'declined';
}

export interface MessageRow {
  id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
}

export interface ChallengeEntryRow {
  id: string;
  challenge_id: string;
  user_id: string;
  best_value: number;
  verified: boolean;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  actor_id: string | null;
  kind: string;
  challenge_id: string | null;
  body: string;
  read_at: string | null;
  created_at: string;
}

export interface CloudResult<T> {
  data: T;
  error: string;
  schemaMissing: boolean;
}

function fail<T>(fallback: T, error: { code?: string; message?: string } | null, fallbackMessage: string): CloudResult<T> {
  const schemaMissing = isSchemaMissing(error);
  return {
    data: fallback,
    error: schemaMissing ? SCHEMA_MISSING_IS : (error?.message || fallbackMessage),
    schemaMissing,
  };
}

function ok<T>(data: T): CloudResult<T> {
  return { data, error: '', schemaMissing: false };
}

export async function currentUser(): Promise<User | null> {
  const { data } = await getSupabase().auth.getUser();
  return data.user ?? null;
}

export async function signInEmail(email: string, password: string): Promise<CloudResult<User | null>> {
  const { data, error } = await getSupabase().auth.signInWithPassword({ email, password });
  if (error) return fail(null, error, 'Innskráning mistókst.');
  return ok(data.user);
}

export async function signUpEmail(opts: {
  email: string;
  password: string;
  username: string;
  displayName: string;
}): Promise<CloudResult<User | null>> {
  const { data, error } = await getSupabase().auth.signUp({
    email: opts.email,
    password: opts.password,
    options: { data: { username: opts.username, display_name: opts.displayName } },
  });
  if (error) return fail(null, error, 'Nýskráning mistókst.');
  if (data.user) {
    await upsertProfile({
      id: data.user.id,
      username: opts.username,
      display_name: opts.displayName,
      flighttrack_enabled: false,
      flightlog_user_id: null,
      syride_username: null,
      share_flights_with_friends: false,
      challenge_notifications_enabled: true,
    });
  }
  return ok(data.user);
}

export async function signOutCloud(): Promise<void> {
  await getSupabase().auth.signOut();
}

export async function requestPasswordReset(email: string): Promise<CloudResult<boolean>> {
  const { error } = await getSupabase().auth.resetPasswordForEmail(email, {
    redirectTo: authRedirectUrl(),
  });
  if (error) return fail(false, error, 'Ekki tókst að senda endurstillingarpóst.');
  return ok(true);
}

export async function updatePassword(password: string): Promise<CloudResult<boolean>> {
  const { error } = await getSupabase().auth.updateUser({ password });
  if (error) return fail(false, error, 'Ekki tókst að vista nýtt lykilorð.');
  return ok(true);
}

export async function loadProfile(userId: string): Promise<CloudResult<CloudProfile | null>> {
  const { data, error } = await getSupabase().from('ppg_profiles').select('*').eq('id', userId).maybeSingle();
  if (error) return fail(null, error, 'Ekki tókst að sækja notanda.');
  return ok((data as CloudProfile | null) ?? null);
}

export async function upsertProfile(profile: CloudProfile): Promise<CloudResult<CloudProfile | null>> {
  const { data, error } = await getSupabase().from('ppg_profiles').upsert({
    ...profile,
    updated_at: new Date().toISOString(),
  }).select('*').maybeSingle();
  if (error) return fail(null, error, 'Ekki tókst að vista notanda.');
  return ok((data as CloudProfile | null) ?? profile);
}

export async function loadUserState(userId: string): Promise<CloudResult<RemoteUserState | null>> {
  const { data, error } = await getSupabase().from('ppg_user_state').select('*').eq('user_id', userId).maybeSingle();
  if (error) return fail(null, error, 'Ekki tókst að sækja notandastöðu.');
  return ok((data as RemoteUserState | null) ?? null);
}

export async function saveUserState(userId: string, state: {
  flownToIds: string[];
  favoriteToIds: string[];
  favoriteStationIds: string[];
  favoritePixweatherIds: string[];
  preset: PresetId;
  compareForecast: boolean;
}): Promise<CloudResult<boolean>> {
  const { error } = await getSupabase().from('ppg_user_state').upsert({
    user_id: userId,
    flown_to_ids: state.flownToIds,
    favorite_to_ids: state.favoriteToIds,
    favorite_station_ids: state.favoriteStationIds,
    favorite_pixweather_ids: state.favoritePixweatherIds,
    pilot_preset: state.preset,
    show_forecast_vs_actual: state.compareForecast,
    updated_at: new Date().toISOString(),
  });
  if (error) return fail(false, error, 'Ekki tókst að samstilla stillingar.');
  return ok(true);
}

function flightFromRow(row: Record<string, unknown>): FlightRecord {
  return {
    id: String(row.id),
    source: row.source === 'igc' || row.source === 'csv' || row.source === 'flightlog' || row.source === 'syride' ? row.source : 'manual',
    flownOn: typeof row.flown_on === 'string' ? row.flown_on : null,
    startedAt: typeof row.started_at === 'string' ? row.started_at : null,
    durationMin: typeof row.duration_min === 'number' ? row.duration_min : (row.duration_min != null ? Number(row.duration_min) : null),
    maxAltM: typeof row.max_alt_m === 'number' ? row.max_alt_m : (row.max_alt_m != null ? Number(row.max_alt_m) : null),
    maxDistanceKm: typeof row.max_distance_km === 'number' ? row.max_distance_km : (row.max_distance_km != null ? Number(row.max_distance_km) : null),
    launchLat: typeof row.launch_lat === 'number' ? row.launch_lat : (row.launch_lat != null ? Number(row.launch_lat) : null),
    launchLon: typeof row.launch_lon === 'number' ? row.launch_lon : (row.launch_lon != null ? Number(row.launch_lon) : null),
    toId: typeof row.to_id === 'string' ? row.to_id : null,
    toName: typeof row.to_name === 'string' ? row.to_name : null,
    notes: typeof row.notes === 'string' ? row.notes : '',
    visibility: row.visibility === 'public' ? 'public' : 'private',
  };
}

export async function loadFlights(userId: string): Promise<CloudResult<FlightRecord[]>> {
  const { data, error } = await getSupabase().from('ppg_flights').select('*').eq('user_id', userId).order('flown_on', { ascending: false });
  if (error) return fail([], error, 'Ekki tókst að sækja flug.');
  return ok(((data ?? []) as Record<string, unknown>[]).map(flightFromRow));
}

export async function saveFlights(userId: string, flights: FlightRecord[]): Promise<CloudResult<boolean>> {
  if (!flights.length) return ok(true);
  const rows = flights.map((flight) => ({
    id: /^[0-9a-f-]{36}$/i.test(flight.id) ? flight.id : undefined,
    user_id: userId,
    source: flight.source,
    flown_on: flight.flownOn,
    started_at: flight.startedAt,
    duration_min: flight.durationMin,
    max_alt_m: flight.maxAltM,
    max_distance_km: flight.maxDistanceKm,
    launch_lat: flight.launchLat,
    launch_lon: flight.launchLon,
    to_id: flight.toId,
    to_name: flight.toName,
    notes: flight.notes,
    visibility: flightVisibility(flight),
  }));
  const { error } = await getSupabase().from('ppg_flights').upsert(rows);
  if (error) return fail(false, error, 'Ekki tókst að vista flug.');
  return ok(true);
}

export async function searchProfiles(query: string, selfId: string): Promise<CloudResult<CloudProfile[]>> {
  const needle = query.trim();
  if (!needle) return ok([]);
  const { data, error } = await getSupabase()
    .from('ppg_profiles')
    .select('*')
    .neq('id', selfId)
    .or(`username.ilike.%${needle}%,display_name.ilike.%${needle}%`)
    .limit(12);
  if (error) return fail([], error, 'Leit mistókst.');
  return ok((data ?? []) as CloudProfile[]);
}

export async function loadFriendships(userId: string): Promise<CloudResult<FriendshipRow[]>> {
  const { data, error } = await getSupabase()
    .from('ppg_friendships')
    .select('*')
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`);
  if (error) return fail([], error, 'Ekki tókst að sækja vinalista.');
  return ok((data ?? []) as FriendshipRow[]);
}

export async function sendFriendRequest(fromId: string, toId: string): Promise<CloudResult<boolean>> {
  const existing = await loadFriendships(fromId);
  if (existing.schemaMissing) return fail(false, { message: existing.error }, existing.error);
  const action = resolveFriendRequest(existing.data, fromId, toId);
  if (action.kind === 'already') return ok(true);
  if (action.kind === 'accept') return respondFriendRequest(action.row.id, 'accepted');
  const { error } = await getSupabase().from('ppg_friendships').insert({
    requester_id: fromId,
    addressee_id: toId,
    status: 'pending',
  });
  if (error) {
    const retry = await loadFriendships(fromId);
    const again = resolveFriendRequest(retry.data, fromId, toId);
    if (again.kind === 'already') return ok(true);
    if (again.kind === 'accept') return respondFriendRequest(again.row.id, 'accepted');
    return fail(false, error, 'Ekki tókst að senda vinabeiðni.');
  }
  return ok(true);
}

export async function respondFriendRequest(id: string, status: 'accepted' | 'declined'): Promise<CloudResult<boolean>> {
  const { error } = await getSupabase().from('ppg_friendships').update({ status, updated_at: new Date().toISOString() }).eq('id', id);
  if (error) return fail(false, error, 'Ekki tókst að svara vinabeiðni.');
  return ok(true);
}

export async function removeFriendship(id: string): Promise<CloudResult<boolean>> {
  const { error } = await getSupabase().from('ppg_friendships').delete().eq('id', id);
  if (error) return fail(false, error, 'Ekki tókst að fjarlægja vin.');
  return ok(true);
}

export async function loadProfilesByIds(ids: string[]): Promise<CloudResult<CloudProfile[]>> {
  if (!ids.length) return ok([]);
  const { data, error } = await getSupabase().from('ppg_profiles').select('*').in('id', ids);
  if (error) return fail([], error, 'Ekki tókst að sækja vini.');
  return ok((data ?? []) as CloudProfile[]);
}

export async function loadFriendStates(ids: string[]): Promise<CloudResult<Array<RemoteUserState & { user_id: string }>>> {
  if (!ids.length) return ok([]);
  const { data, error } = await getSupabase().from('ppg_user_state').select('*').in('user_id', ids);
  if (error) return fail([], error, 'Ekki tókst að sækja flug vinar.');
  return ok((data ?? []) as Array<RemoteUserState & { user_id: string }>);
}

export async function loadFriendFlights(ids: string[]): Promise<CloudResult<Array<FlightRecord & { userId: string }>>> {
  if (!ids.length) return ok([]);
  const { data, error } = await getSupabase().from('ppg_flights').select('*').in('user_id', ids);
  if (error) return fail([], error, 'Ekki tókst að sækja flug vina.');
  return ok(((data ?? []) as Record<string, unknown>[]).map((row) => ({ ...flightFromRow(row), userId: String(row.user_id) })));
}

export async function loadPublicFlights(userId: string): Promise<CloudResult<FlightRecord[]>> {
  const { data, error } = await getSupabase()
    .from('ppg_flights')
    .select('*')
    .eq('user_id', userId)
    .eq('visibility', 'public')
    .order('flown_on', { ascending: false });
  if (error) return fail([], error, 'Ekki tókst að sækja opinber flug.');
  return ok(((data ?? []) as Record<string, unknown>[]).map(flightFromRow));
}

export async function loadMessages(userId: string, friendId: string): Promise<CloudResult<MessageRow[]>> {
  const { data, error } = await getSupabase()
    .from('ppg_messages')
    .select('*')
    .or(`and(sender_id.eq.${userId},recipient_id.eq.${friendId}),and(sender_id.eq.${friendId},recipient_id.eq.${userId})`)
    .order('created_at', { ascending: true });
  if (error) return fail([], error, 'Ekki tókst að sækja skilaboð.');
  return ok((data ?? []) as MessageRow[]);
}

export async function sendMessage(senderId: string, recipientId: string, body: string): Promise<CloudResult<boolean>> {
  const { error } = await getSupabase().from('ppg_messages').insert({ sender_id: senderId, recipient_id: recipientId, body });
  if (error) return fail(false, error, 'Ekki tókst að senda skilaboð.');
  return ok(true);
}

export async function markConversationRead(userId: string, friendId: string): Promise<void> {
  await getSupabase()
    .from('ppg_messages')
    .update({ read_at: new Date().toISOString() })
    .eq('recipient_id', userId)
    .eq('sender_id', friendId)
    .is('read_at', null);
}

export async function unreadMessageCount(userId: string): Promise<number> {
  const { count, error } = await getSupabase()
    .from('ppg_messages')
    .select('id', { count: 'exact', head: true })
    .eq('recipient_id', userId)
    .is('read_at', null);
  if (error) return 0;
  return count ?? 0;
}

export async function loadChallenges(): Promise<CloudResult<ChallengeDef[]>> {
  const { data, error } = await getSupabase().from('ppg_challenges').select('*').order('period');
  if (error) return fail(STARTER_CHALLENGES, error, 'Ekki tókst að sækja áskoranir.');
  const parsed = ((data ?? []) as unknown[]).map(parseChallengeRow).filter((item): item is ChallengeDef => item != null);
  return ok(parsed.length ? parsed : STARTER_CHALLENGES);
}

export async function createChallenge(row: {
  title: string;
  description: string;
  period: 'weekly' | 'monthly';
  metric: ChallengeDef['metric'];
  createdBy: string;
  toIds?: string[];
}): Promise<CloudResult<boolean>> {
  const { error } = await getSupabase().from('ppg_challenges').insert({
    title: row.title,
    description: row.description,
    period: row.period,
    metric: row.metric,
    created_by: row.createdBy,
    is_starter: false,
    to_ids: row.toIds ?? [],
    to_id: row.toIds?.[0] ?? null,
  });
  if (error) return fail(false, error, 'Ekki tókst að stofna áskorun.');
  return ok(true);
}

export async function loadChallengeEntries(challengeId: string): Promise<CloudResult<ChallengeEntryRow[]>> {
  const { data, error } = await getSupabase()
    .from('ppg_challenge_entries')
    .select('*')
    .eq('challenge_id', challengeId)
    .order('best_value', { ascending: false });
  if (error) return fail([], error, 'Ekki tókst að sækja stöðutöflu.');
  return ok((data ?? []) as ChallengeEntryRow[]);
}

export async function upsertChallengeEntry(challengeId: string, userId: string, bestValue: number, verified: boolean): Promise<CloudResult<boolean>> {
  const { error } = await getSupabase().from('ppg_challenge_entries').upsert({
    challenge_id: challengeId,
    user_id: userId,
    best_value: bestValue,
    verified,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'challenge_id,user_id' });
  if (error) return fail(false, error, 'Ekki tókst að uppfæra áskorun.');
  return ok(true);
}

export async function notifyFriends(opts: {
  actorId: string;
  friendIds: string[];
  kind: 'challenge_join' | 'challenge_record';
  challengeId: string;
  body: string;
}): Promise<void> {
  if (!opts.friendIds.length) return;
  const opted = await getSupabase()
    .from('ppg_profiles')
    .select('id, challenge_notifications_enabled')
    .in('id', opts.friendIds);
  const recipients = ((opted.data ?? []) as Array<{ id: string; challenge_notifications_enabled: boolean }>)
    .filter((row) => row.challenge_notifications_enabled)
    .map((row) => row.id);
  if (!recipients.length) return;
  await getSupabase().from('ppg_notifications').insert(recipients.map((userId) => ({
    user_id: userId,
    actor_id: opts.actorId,
    kind: opts.kind,
    challenge_id: opts.challengeId,
    body: opts.body,
  })));
}

export async function loadNotifications(userId: string): Promise<CloudResult<NotificationRow[]>> {
  const { data, error } = await getSupabase()
    .from('ppg_notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) return fail([], error, 'Ekki tókst að sækja tilkynningar.');
  return ok((data ?? []) as NotificationRow[]);
}

export function subscribeMessages(userId: string, onChange: () => void): RealtimeChannel {
  return getSupabase()
    .channel(`ppg-messages-${userId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'ppg_messages', filter: `recipient_id=eq.${userId}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'ppg_messages', filter: `sender_id=eq.${userId}` }, onChange)
    .subscribe();
}

export function subscribeNotifications(userId: string, onRow: (row: NotificationRow) => void): RealtimeChannel {
  return getSupabase()
    .channel(`ppg-notifications-${userId}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'ppg_notifications', filter: `user_id=eq.${userId}` }, (payload) => {
      onRow(payload.new as NotificationRow);
    })
    .subscribe();
}

export async function loadIsAdmin(userId: string): Promise<boolean> {
  const { data, error } = await getSupabase().from('ppg_admins').select('user_id').eq('user_id', userId).maybeSingle();
  if (error) return false;
  return Boolean(data);
}

export async function loadSharedTakeoffs(): Promise<CloudResult<CustomSpot[]>> {
  const { data, error } = await getSupabase()
    .from('ppg_shared_takeoffs')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) return fail([], error, 'Ekki tókst að sækja flugstaði.');
  const spots = (data ?? [])
    .map((row) => customSpotFromRow({ ...(row as Record<string, unknown>), visibility: 'shared' }))
    .filter((spot): spot is CustomSpot => spot != null);
  return ok(spots);
}

export async function loadPrivateTakeoffs(userId: string): Promise<CloudResult<CustomSpot[]>> {
  const { data, error } = await getSupabase()
    .from('ppg_private_takeoffs')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });
  if (error) return fail([], error, 'Ekki tókst að sækja einkastaði.');
  const spots = (data ?? [])
    .map((row) => customSpotFromRow({ ...(row as Record<string, unknown>), visibility: 'private', status: 'approved' }))
    .filter((spot): spot is CustomSpot => spot != null);
  return ok(spots);
}

export async function insertSharedTakeoff(spot: CustomSpot, userId: string): Promise<CloudResult<CustomSpot | null>> {
  const { data, error } = await getSupabase()
    .from('ppg_shared_takeoffs')
    .insert(rowFromCustomSpot(spot, userId, 'pending'))
    .select('*')
    .maybeSingle();
  if (error) return fail(null, error, 'Ekki tókst að vista flugstað.');
  return ok(data ? customSpotFromRow({ ...(data as Record<string, unknown>), visibility: 'shared' }) : { ...spot, visibility: 'shared', status: 'pending' });
}

export async function insertPrivateTakeoff(spot: CustomSpot, userId: string): Promise<CloudResult<CustomSpot | null>> {
  const row = rowFromCustomSpot(spot, userId, 'approved');
  delete row.status;
  const { data, error } = await getSupabase()
    .from('ppg_private_takeoffs')
    .insert(row)
    .select('*')
    .maybeSingle();
  if (error) return fail(null, error, 'Ekki tókst að vista einkastað.');
  return ok(data ? customSpotFromRow({ ...(data as Record<string, unknown>), visibility: 'private', status: 'approved' }) : { ...spot, visibility: 'private', status: 'approved' });
}

export async function setSharedTakeoffStatus(id: string, status: 'approved' | 'rejected'): Promise<CloudResult<boolean>> {
  const { error } = await getSupabase()
    .from('ppg_shared_takeoffs')
    .update({ status })
    .eq('id', id);
  if (error) return fail(false, error, 'Ekki tókst að uppfæra flugstað.');
  return ok(true);
}

export async function deleteSharedTakeoff(id: string, userId: string): Promise<CloudResult<boolean>> {
  const shared = await getSupabase()
    .from('ppg_shared_takeoffs')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (!shared.error) return ok(true);
  const priv = await getSupabase()
    .from('ppg_private_takeoffs')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (priv.error) return fail(false, priv.error, 'Ekki tókst að fjarlægja flugstað.');
  return ok(true);
}

export async function loadMyChallengeIds(userId: string): Promise<CloudResult<string[]>> {
  const { data, error } = await getSupabase()
    .from('ppg_challenge_entries')
    .select('challenge_id')
    .eq('user_id', userId);
  if (error) return fail([], error, 'Ekki tókst að sækja þátttöku.');
  return ok(((data ?? []) as Array<{ challenge_id: string }>).map((row) => row.challenge_id));
}

export function flightlogUrl(userId: string): string {
  return `https://flightlog.org/fl.html?l=1&a=${encodeURIComponent(userId)}`;
}

export function syrideUrl(username: string): string {
  return `https://www.syride.com/en/profil/${encodeURIComponent(username)}`;
}
