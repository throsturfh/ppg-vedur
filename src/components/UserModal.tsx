import { useEffect, useMemo, useState } from 'react';
import {
  createChallenge,
  flightlogUrl,
  loadChallengeEntries,
  loadChallenges,
  loadMyChallengeIds,
  loadFriendFlights,
  loadFriendships,
  loadFriendStates,
  loadMessages,
  loadProfilesByIds,
  loadPublicFlights,
  markConversationRead,
  notifyFriends,
  removeFriendship,
  requestPasswordReset,
  respondFriendRequest,
  searchProfiles,
  sendFriendRequest,
  sendMessage,
  signInEmail,
  signOutCloud,
  signUpEmail,
  syrideUrl,
  updatePassword,
  upsertChallengeEntry,
  type ChallengeEntryRow,
  type CloudProfile,
  type FriendshipRow,
  type MessageRow,
} from '../lib/cloud';
import { challengeProgress, metricLabel, publicChallengeText, STARTER_CHALLENGES, type ChallengeDef, type ChallengeMetric, type ChallengePeriod } from '../lib/challenges';
import {
  attachTakeoff,
  flightVisibility,
  formatDurationMin,
  newFlightId,
  parseImportedFlights,
  statsForTakeoff,
  withPrivateDefault,
  type FlightRecord,
} from '../lib/flights';
import { FLIGHTLOG_IMPORT_NOTE, SYRIDE_IMPORT_NOTE, tryFetchPublicLogbook } from '../lib/logbookImport';
import { useOverlayDismiss, useOverlayHistory } from '../lib/useOverlay';
import { useI18n } from '../lib/i18n';
import { DialogBar } from './DialogBar';
import { ModalBackdrop } from './ModalBackdrop';
import { PasswordField } from './PasswordField';
import { formatMs } from '../lib/format';
import type { LocalProfile } from '../lib/userLocal';
import type { Takeoff } from '../types';

type UserTab = 'adgangur' | 'flugbok' | 'vinalisti' | 'skilabod' | 'askoranir';

export function UserModal({
  open,
  userId,
  email,
  schemaNote,
  profile,
  flights,
  takeoffs,
  today,
  unread,
  startTab,
  startFriendId,
  recovery = false,
  onProfile,
  onFlights,
  onSignedIn,
  onRecoveryDone,
  onSignedOut,
  onClose,
}: {
  open: boolean;
  userId: string | null;
  email: string | null;
  schemaNote: string;
  profile: LocalProfile;
  flights: FlightRecord[];
  takeoffs: Takeoff[];
  today: string;
  unread: number;
  startTab?: UserTab;
  startFriendId?: string | null;
  recovery?: boolean;
  onProfile: (next: LocalProfile) => void;
  onFlights: (next: FlightRecord[]) => void;
  onSignedIn: () => void;
  onRecoveryDone: () => void;
  onSignedOut: () => void;
  onClose: () => void;
}) {
  const { t, lang } = useI18n();
  const [tab, setTab] = useState<UserTab>(startTab ?? 'adgangur');
  const [mode, setMode] = useState<'inn' | 'nyskraning'>('inn');
  const [formEmail, setFormEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState(profile.username);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [note, setNote] = useState('');
  const [uploadName, setUploadName] = useState('');
  const [busy, setBusy] = useState(false);
  const [friendQuery, setFriendQuery] = useState('');
  const [hits, setHits] = useState<CloudProfile[]>([]);
  const [friendships, setFriendships] = useState<FriendshipRow[]>([]);
  const [people, setPeople] = useState<CloudProfile[]>([]);
  const [friendFlown, setFriendFlown] = useState<Record<string, number>>({});
  const [chatFriend, setChatFriend] = useState<string | null>(startFriendId ?? null);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [draft, setDraft] = useState('');
  const [challenges, setChallenges] = useState<ChallengeDef[]>(STARTER_CHALLENGES);
  const [openChallenge, setOpenChallenge] = useState<string | null>(null);
  const [entries, setEntries] = useState<ChallengeEntryRow[]>([]);
  const [joinedIds, setJoinedIds] = useState<string[]>([]);
  const [manualValue, setManualValue] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [customPeriod, setCustomPeriod] = useState<ChallengePeriod>('weekly');
  const [customMetric, setCustomMetric] = useState<ChallengeMetric>('distance_km');
  const [paste, setPaste] = useState('');
  const [manual, setManual] = useState({ date: today, site: '', duration: '', distance: '', alt: '', lat: '', lon: '' });
  const [forgot, setForgot] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [pilotHits, setPilotHits] = useState<CloudProfile[]>([]);
  const [pilotQuery, setPilotQuery] = useState('');
  const [pilotFlights, setPilotFlights] = useState<FlightRecord[]>([]);
  const [pilotName, setPilotName] = useState('');

  useEffect(() => {
    if (!open) return;
    setTab(startTab ?? 'adgangur');
    setNote('');
    if (startFriendId) setChatFriend(startFriendId);
  }, [open, startTab, startFriendId]);

  const nestedBack = forgot
    ? () => setForgot(false)
    : tab === 'skilabod' && chatFriend
      ? () => setChatFriend(null)
      : tab === 'askoranir' && openChallenge
        ? () => setOpenChallenge(null)
        : tab === 'flugbok' && pilotName
          ? () => { setPilotName(''); setPilotFlights([]); setPilotHits([]); }
          : undefined;

  useOverlayDismiss(open, () => {
    if (nestedBack) {
      nestedBack();
      return;
    }
    onClose();
  }, 'user-modal');
  useOverlayHistory(Boolean(nestedBack), () => nestedBack?.(), 'user-nested');

  useEffect(() => {
    if (!open || !userId) return;
    void refreshSocial();
    void loadChallenges().then((result) => {
      setChallenges(result.data);
      if (result.error) setNote(result.error);
    });
    void loadMyChallengeIds(userId).then((result) => setJoinedIds(result.data));
  }, [open, userId]);

  useEffect(() => {
    if (!userId || !chatFriend || tab !== 'skilabod') return;
    void loadMessages(userId, chatFriend).then((result) => {
      setMessages(result.data);
      if (result.error) setNote(result.error);
    });
    void markConversationRead(userId, chatFriend);
  }, [userId, chatFriend, tab]);

  async function refreshSocial() {
    if (!userId) return;
    const rows = await loadFriendships(userId);
    if (rows.error) setNote(rows.error);
    setFriendships(rows.data);
    const ids = [...new Set(rows.data.flatMap((row) => [row.requester_id, row.addressee_id]).filter((id) => id !== userId))];
    const loaded = await loadProfilesByIds(ids);
    setPeople(loaded.data);
    const accepted = rows.data.filter((row) => row.status === 'accepted').map((row) => (row.requester_id === userId ? row.addressee_id : row.requester_id));
    const states = await loadFriendStates(accepted);
    const counts: Record<string, number> = {};
    for (const state of states.data) counts[state.user_id] = state.flown_to_ids?.length ?? 0;
    const friendFlights = await loadFriendFlights(accepted);
    for (const flight of friendFlights.data) {
      counts[flight.userId] = Math.max(counts[flight.userId] ?? 0, 0);
    }
    setFriendFlown(counts);
  }

  const acceptedFriends = useMemo(() => {
    if (!userId) return [];
    return friendships.filter((row) => row.status === 'accepted').map((row) => {
      const id = row.requester_id === userId ? row.addressee_id : row.requester_id;
      return { friendship: row, profile: people.find((item) => item.id === id) ?? null, id };
    });
  }, [friendships, people, userId]);

  const incoming = friendships.filter((row) => row.status === 'pending' && row.addressee_id === userId);
  const outgoing = friendships.filter((row) => row.status === 'pending' && row.requester_id === userId);

  if (!open) return null;

  async function submitAuth() {
    setBusy(true);
    setNote('');
    const result = mode === 'inn'
      ? await signInEmail(formEmail.trim(), password)
      : await signUpEmail({ email: formEmail.trim(), password, username: username.trim(), displayName: displayName.trim() || username.trim() });
    setBusy(false);
    if (result.error) {
      setNote(result.error);
      return;
    }
    if (!result.data && mode === 'nyskraning') {
      setNote('Staðfestu netfangið þitt og skráðu þig svo inn.');
      return;
    }
    onSignedIn();
  }

  async function submitForgot() {
    setBusy(true);
    setNote('');
    const result = await requestPasswordReset(formEmail.trim());
    setBusy(false);
    if (result.error) {
      setNote(result.error);
      return;
    }
    setNote('Ef netfangið er skráð sendum við hlekk til að velja nýtt lykilorð.');
  }

  async function submitNewPassword() {
    setBusy(true);
    setNote('');
    const result = await updatePassword(newPassword);
    setBusy(false);
    if (result.error) {
      setNote(result.error);
      return;
    }
    setNote('Lykilorði hefur verið breytt.');
    onRecoveryDone();
  }

  async function importText(text: string, source: FlightRecord['source']) {
    const parsed = parseImportedFlights(text, source);
    if (!parsed.length) {
      setNote('Engin flug fundust í skránni.');
      return;
    }
    const next = [...parsed.map((flight) => attachTakeoff(withPrivateDefault({ ...flight, id: newFlightId() }), takeoffs)), ...flights];
    onFlights(next);
    setNote(`${parsed.length} flug flutt inn. Ný flug eru lokuð þar til þú opnar þau.`);
    setPaste('');
  }

  async function onFile(file: File | null, source: FlightRecord['source']) {
    if (!file) return;
    const text = await file.text();
    await importText(text, source);
  }

  function addManual() {
    const flight = attachTakeoff({
      id: newFlightId(),
      source: 'manual',
      flownOn: manual.date || today,
      startedAt: manual.date ? `${manual.date}T12:00:00Z` : null,
      durationMin: manual.duration ? Number(manual.duration.replace(',', '.')) : null,
      maxAltM: manual.alt ? Number(manual.alt.replace(',', '.')) : null,
      maxDistanceKm: manual.distance ? Number(manual.distance.replace(',', '.')) : null,
      launchLat: manual.lat ? Number(manual.lat.replace(',', '.')) : null,
      launchLon: manual.lon ? Number(manual.lon.replace(',', '.')) : null,
      toId: null,
      toName: manual.site || null,
      notes: '',
      visibility: 'private',
    }, takeoffs);
    onFlights([flight, ...flights]);
    setNote('Flug skráð.');
  }

  return (
    <ModalBackdrop className="modal user-modal" onClose={onClose}>
      <div className="sheet user-sheet" role="dialog" aria-modal="true" aria-labelledby="user-title" onClick={(event) => event.stopPropagation()}>
        <DialogBar
          title={recovery ? t('newPassword') : userId ? (profile.username || profile.displayName || t('user')) : t('signIn')}
          titleId="user-title"
          onClose={onClose}
          onBack={nestedBack}
        />
        {recovery ? (
          <div className="user-sheet-body">
            {schemaNote && <p className="banner compact" role="status">{schemaNote}</p>}
            {note && <p className="quiet" role="status">{note}</p>}
            <form className="user-form" onSubmit={(event) => { event.preventDefault(); void submitNewPassword(); }}>
              <p>{t('newPasswordHint')}</p>
              <PasswordField label={t('newPassword')} value={newPassword} onChange={setNewPassword} autoComplete="new-password" />
              <button type="submit" disabled={busy}>{t('savePassword')}</button>
            </form>
          </div>
        ) : (
        <>
        <div className="seg user-tabs" role="tablist" aria-label={t('user')}>
          <button type="button" role="tab" aria-selected={tab === 'adgangur'} onClick={() => { setTab('adgangur'); setNote(''); }}>{t('account')}</button>
          <button type="button" role="tab" aria-selected={tab === 'flugbok'} onClick={() => { setTab('flugbok'); setNote(''); }}>{t('logbook')}</button>
          <button type="button" role="tab" aria-selected={tab === 'vinalisti'} onClick={() => { setTab('vinalisti'); setNote(''); }}>{t('friends')}</button>
          <button type="button" role="tab" aria-selected={tab === 'skilabod'} onClick={() => { setTab('skilabod'); setNote(''); }}>
            {t('messages')}{unread ? ` · ${unread}` : ''}
          </button>
          <button type="button" role="tab" aria-selected={tab === 'askoranir'} onClick={() => { setTab('askoranir'); setNote(''); }}>{t('challenges')}</button>
        </div>
        <div className="user-sheet-body">
        {schemaNote && <p className="banner compact" role="status">{schemaNote}</p>}
        {note && <p className="quiet" role="status">{note}</p>}

        {tab === 'adgangur' && (
          <section>
            {!userId ? (
              <>
                <div className="seg" role="tablist" aria-label={t('account')}>
                  <button type="button" aria-selected={mode === 'inn'} onClick={() => setMode('inn')}>{t('signIn')}</button>
                  <button type="button" aria-selected={mode === 'nyskraning'} onClick={() => setMode('nyskraning')}>{t('createAccount')}</button>
                </div>
                {forgot ? (
                  <form className="user-form" onSubmit={(event) => { event.preventDefault(); void submitForgot(); }}>
                    <label>{t('email')}<input type="email" value={formEmail} onChange={(event) => setFormEmail(event.target.value)} required /></label>
                    <button type="submit" disabled={busy}>{t('sendReset')}</button>
                    <button type="button" className="texty" onClick={() => setForgot(false)}>{t('back')}</button>
                  </form>
                ) : (
                <form className="user-form" onSubmit={(event) => { event.preventDefault(); void submitAuth(); }}>
                  <label>{t('email')}<input type="email" value={formEmail} onChange={(event) => setFormEmail(event.target.value)} required autoComplete="email" /></label>
                  <PasswordField
                    label={t('password')}
                    value={password}
                    onChange={setPassword}
                    autoComplete={mode === 'inn' ? 'current-password' : 'new-password'}
                  />
                  {mode === 'nyskraning' && (
                    <>
                      <label>{t('username')}<input type="text" value={username} onChange={(event) => setUsername(event.target.value)} required minLength={3} /></label>
                      <label>{t('displayName')}<input type="text" value={displayName} onChange={(event) => setDisplayName(event.target.value)} /></label>
                    </>
                  )}
                  <button type="submit" disabled={busy}>{mode === 'inn' ? t('signIn') : t('createAccount')}</button>
                  {mode === 'inn' && (
                    <button type="button" className="texty" onClick={() => { setForgot(true); setNote(''); }}>{t('forgotPassword')}</button>
                  )}
                </form>
                )}
                <p className="quiet">{lang === 'en' ? 'Without signing in, flown sites, favorites and the logbook stay in this browser.' : 'Án innskráningar vistast flognir staðir, uppáhöld og flugbók í þessum vafra.'}</p>
              </>
            ) : (
              <>
                <p><strong>{profile.displayName || profile.username || email}</strong></p>
                <p className="quiet-inline">{email}</p>
                <label className="notify-toggle">
                  <input
                    type="checkbox"
                    checked={profile.flighttrackEnabled}
                    onChange={(event) => onProfile({ ...profile, flighttrackEnabled: event.target.checked })}
                  />
                  {lang === 'en' ? 'Enable flight track' : 'Virkja flugtrack'}
                </label>
                <label className="notify-toggle">
                  <input
                    type="checkbox"
                    checked={profile.shareFlightsWithFriends}
                    onChange={(event) => onProfile({ ...profile, shareFlightsWithFriends: event.target.checked })}
                  />
                  Deila flugtrack með vinum
                </label>
                <label className="notify-toggle">
                  <input
                    type="checkbox"
                    checked={profile.challengeNotificationsEnabled}
                    onChange={(event) => onProfile({ ...profile, challengeNotificationsEnabled: event.target.checked })}
                  />
                  Fá tilkynningu þegar vinur tekur áskorun eða bætir met
                </label>
                <button type="button" onClick={() => { void signOutCloud().then(onSignedOut); }}>{t('signOut')}</button>
              </>
            )}
            {!userId && (
              <label className="notify-toggle">
                <input
                  type="checkbox"
                  checked={profile.flighttrackEnabled}
                  onChange={(event) => onProfile({ ...profile, flighttrackEnabled: event.target.checked })}
                />
                {lang === 'en' ? 'Enable flight track' : 'Virkja flugtrack'}
              </label>
            )}
          </section>
        )}

        {tab === 'flugbok' && (
          <section className="flightbook">
            <h3>Flugbók & flugtrack</h3>
            <label>Flightlog.org notandi
              <input type="text" value={profile.flightlogUserId} onChange={(event) => onProfile({ ...profile, flightlogUserId: event.target.value })} />
            </label>
            {profile.flightlogUserId && (
              <p><a href={flightlogUrl(profile.flightlogUserId)} target="_blank" rel="noreferrer">Opna Flightlog.org flugbók</a></p>
            )}
            <p className="quiet">{FLIGHTLOG_IMPORT_NOTE}</p>
            <button
              type="button"
              onClick={() => {
                if (!profile.flightlogUserId.trim()) {
                  setNote('Skráðu Flightlog.org notandanafnið fyrst.');
                  return;
                }
                void tryFetchPublicLogbook('flightlog', profile.flightlogUserId.trim()).then((result) => setNote(result.reason));
              }}
            >
              Sækja flug af Flightlog.org
            </button>
            <label>Syride notandi
              <input type="text" value={profile.syrideUsername} onChange={(event) => onProfile({ ...profile, syrideUsername: event.target.value })} />
            </label>
            {profile.syrideUsername && (
              <p><a href={syrideUrl(profile.syrideUsername)} target="_blank" rel="noreferrer">Opna Syride prófíl</a></p>
            )}
            <p className="quiet">{SYRIDE_IMPORT_NOTE}</p>
            <button
              type="button"
              onClick={() => {
                if (!profile.syrideUsername.trim()) {
                  setNote('Skráðu Syride notandanafnið fyrst.');
                  return;
                }
                void tryFetchPublicLogbook('syride', profile.syrideUsername.trim()).then((result) => setNote(result.reason));
              }}
            >
              Sækja flug af Syride
            </button>
            <label>Líma Flightlog / CSV / IGC / KML
              <textarea value={paste} onChange={(event) => setPaste(event.target.value)} rows={4} />
            </label>
            <button type="button" onClick={() => void importText(paste, 'flightlog')}>Flytja inn límda skrá</button>
            <div className="file-upload">
              <span>Hlaða upp .igc / .csv / .kml</span>
              <label className="file-upload-btn">
                Velja skrá
                <input
                  type="file"
                  accept=".igc,.csv,.kml,text/csv,text/plain,application/vnd.google-earth.kml+xml"
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    setUploadName(file?.name ?? '');
                    void onFile(file, 'igc');
                  }}
                />
              </label>
              <span className="quiet-inline">{uploadName || 'Engin skrá valin'}</span>
            </div>
            <h3>Skrá flug handvirkt</h3>
            <div className="pair">
              <label>Dagur<input type="date" value={manual.date} onChange={(event) => setManual({ ...manual, date: event.target.value })} /></label>
              <label>Tökustaður<input type="text" value={manual.site} onChange={(event) => setManual({ ...manual, site: event.target.value })} /></label>
              <label>Tími (mín)<input type="text" value={manual.duration} onChange={(event) => setManual({ ...manual, duration: event.target.value })} /></label>
              <label>Vegalengd (km)<input type="text" value={manual.distance} onChange={(event) => setManual({ ...manual, distance: event.target.value })} /></label>
              <label>Hæð (m)<input type="text" value={manual.alt} onChange={(event) => setManual({ ...manual, alt: event.target.value })} /></label>
              <label>Breidd<input type="text" value={manual.lat} onChange={(event) => setManual({ ...manual, lat: event.target.value })} /></label>
              <label>Lengd<input type="text" value={manual.lon} onChange={(event) => setManual({ ...manual, lon: event.target.value })} /></label>
            </div>
            <button type="button" onClick={addManual}>Vista flug</button>
            <ul className="flight-list">
              {flights.map((flight) => (
                <li key={flight.id}>
                  <strong>{flight.toName ?? 'Óþekktur staður'}</strong>
                  <span className="num">{flight.flownOn ?? '—'} · {formatDurationMin(flight.durationMin)} · {formatMs(flight.maxDistanceKm)} km</span>
                  <button
                    type="button"
                    className={`pill${flightVisibility(flight) === 'public' ? ' on' : ''}`}
                    aria-pressed={flightVisibility(flight) === 'public'}
                    onClick={() => onFlights(flights.map((item) => item.id === flight.id
                      ? { ...item, visibility: flightVisibility(item) === 'public' ? 'private' : 'public' }
                      : item))}
                  >
                    {flightVisibility(flight) === 'public' ? 'Opið' : 'Lokað'}
                  </button>
                </li>
              ))}
            </ul>
            {!flights.length && <p className="quiet">Engin flug skráð enn.</p>}
            <h3>Skoða flugmenn</h3>
            {!userId ? <p className="quiet">Skráðu þig inn til að sjá opinber flug annarra.</p> : (
              <>
                <form onSubmit={(event) => {
                  event.preventDefault();
                  if (!userId) return;
                  void searchProfiles(pilotQuery, userId).then((result) => {
                    setPilotHits(result.data);
                    if (result.error) setNote(result.error);
                  });
                }}>
                  <label>Leita að flugmanni
                    <input type="search" value={pilotQuery} onChange={(event) => setPilotQuery(event.target.value)} />
                  </label>
                  <button type="submit">Leita</button>
                </form>
                <ul className="friend-list">
                  {pilotHits.map((hit) => (
                    <li key={hit.id}>
                      <span>{hit.display_name || hit.username}</span>
                      <button type="button" onClick={() => {
                        setPilotName(hit.display_name || hit.username);
                        void loadPublicFlights(hit.id).then((result) => {
                          setPilotFlights(result.data);
                          if (result.error) setNote(result.error);
                        });
                      }}>Sjá opinber flug</button>
                    </li>
                  ))}
                </ul>
                {pilotName && <h3>Opinber flug · {pilotName}</h3>}
                <ul className="flight-list">
                  {pilotFlights.map((flight) => (
                    <li key={flight.id}>
                      <strong>{flight.toName ?? 'Óþekktur staður'}</strong>
                      <span className="num">{flight.flownOn ?? '—'} · {formatDurationMin(flight.durationMin)} · {formatMs(flight.maxDistanceKm)} km</span>
                    </li>
                  ))}
                </ul>
                {pilotName && !pilotFlights.length && <p className="quiet">Engin opinber flug.</p>}
              </>
            )}
          </section>
        )}

        {tab === 'vinalisti' && (
          <section>
            {!userId ? <p className="quiet">Skráðu þig inn til að nota vinalista.</p> : (
              <>
                <form onSubmit={(event) => {
                  event.preventDefault();
                  if (!userId) return;
                  void searchProfiles(friendQuery, userId).then((result) => {
                    setHits(result.data);
                    if (result.error) setNote(result.error);
                  });
                }}>
                  <label>Leita að flugmanni
                    <input type="search" value={friendQuery} onChange={(event) => setFriendQuery(event.target.value)} />
                  </label>
                  <button type="submit">Leita</button>
                </form>
                <ul className="friend-list">
                  {hits.map((hit) => (
                    <li key={hit.id}>
                      <span>{hit.display_name || hit.username}</span>
                      <button type="button" onClick={() => { if (userId) void sendFriendRequest(userId, hit.id).then(() => refreshSocial()); }}>Senda vinabeiðni</button>
                    </li>
                  ))}
                </ul>
                {incoming.length > 0 && <h3>Vinabeiðnir</h3>}
                <ul className="friend-list">
                  {incoming.map((row) => {
                    const person = people.find((item) => item.id === row.requester_id);
                    return (
                      <li key={row.id}>
                        <span>{person?.display_name || person?.username || 'Flugmaður'}</span>
                        <button type="button" onClick={() => void respondFriendRequest(row.id, 'accepted').then(() => refreshSocial())}>Samþykkja</button>
                        <button type="button" onClick={() => void respondFriendRequest(row.id, 'declined').then(() => refreshSocial())}>Hafna</button>
                      </li>
                    );
                  })}
                </ul>
                {outgoing.length > 0 && <p className="quiet">{outgoing.length} beiðni bíður svars.</p>}
                <h3>Vinir</h3>
                <ul className="friend-list">
                  {acceptedFriends.map((friend) => (
                    <li key={friend.id}>
                      <span>
                        {friend.profile?.display_name || friend.profile?.username || 'Vinur'}
                        <span className="quiet-inline"> · {friendFlown[friend.id] ?? 0} staðir flognir</span>
                      </span>
                      <button type="button" onClick={() => { setChatFriend(friend.id); setTab('skilabod'); }}>Senda skilaboð</button>
                      <button type="button" onClick={() => void removeFriendship(friend.friendship.id).then(() => refreshSocial())}>Fjarlægja</button>
                    </li>
                  ))}
                </ul>
                {!acceptedFriends.length && <p className="quiet">Engir vinir enn.</p>}
              </>
            )}
          </section>
        )}

        {tab === 'skilabod' && (
          <section className="messenger">
            {!userId ? <p className="quiet">Skráðu þig inn til að senda skilaboð.</p> : (
              <>
                <div className="seg messenger-friends">
                  {acceptedFriends.map((friend) => (
                    <button key={friend.id} type="button" aria-pressed={chatFriend === friend.id} onClick={() => setChatFriend(friend.id)}>
                      {friend.profile?.display_name || friend.profile?.username || 'Vinur'}
                    </button>
                  ))}
                </div>
                {!chatFriend && <p className="quiet">Veldu vin til að spjalla.</p>}
                {chatFriend && (
                  <>
                    <ol className="message-list">
                      {messages.map((message) => (
                        <li key={message.id} className={message.sender_id === userId ? 'mine' : 'theirs'}>
                          {message.body}
                        </li>
                      ))}
                    </ol>
                    <form onSubmit={(event) => {
                      event.preventDefault();
                      if (!userId || !chatFriend || !draft.trim()) return;
                      void sendMessage(userId, chatFriend, draft.trim()).then(() => {
                        setDraft('');
                        return loadMessages(userId, chatFriend).then((result) => setMessages(result.data));
                      });
                    }}>
                      <label>Skilaboð
                        <input type="text" value={draft} onChange={(event) => setDraft(event.target.value)} />
                      </label>
                      <button type="submit">Senda</button>
                    </form>
                  </>
                )}
              </>
            )}
          </section>
        )}

        {tab === 'askoranir' && (
          <section>
            {!userId && tab === 'askoranir' && <p className="quiet">Áskoranir birtast hér. Skráðu þig inn til að taka þátt með vinum.</p>}
            {(['weekly', 'monthly'] as const).map((period) => (
              <div key={period}>
                <h3>{period === 'weekly' ? 'Vikulegar' : 'Mánaðarlegar'}</h3>
                <ul className="challenge-list">
                  {challenges.filter((item) => item.period === period).map((challenge) => {
                    const progress = challengeProgress(challenge, flights, today);
                    return (
                      <li key={challenge.id}>
                        <button type="button" className="challenge-pick" onClick={() => {
                          setOpenChallenge(challenge.id);
                          void loadChallengeEntries(challenge.id).then((result) => setEntries(result.data));
                        }}>
                          <strong>{challenge.title}</strong>
                          <span className="quiet-inline">{publicChallengeText(challenge.description)}</span>
                          <span className="num">Þitt gildi: {metricLabel(challenge.metric, progress)}</span>
                        </button>
                        {userId && (
                          <button
                            type="button"
                            disabled={joinedIds.includes(challenge.id)}
                            onClick={() => {
                              if (joinedIds.includes(challenge.id)) return;
                              setJoinedIds((current) => [...current, challenge.id]);
                              void upsertChallengeEntry(challenge.id, userId, progress, true).then(async () => {
                                await notifyFriends({
                                  actorId: userId,
                                  friendIds: acceptedFriends.map((friend) => friend.id),
                                  kind: 'challenge_join',
                                  challengeId: challenge.id,
                                  body: `${profile.displayName || profile.username || 'Vinur'} tók þátt í ${challenge.title}`,
                                });
                                setNote('Þátttaka skráð.');
                              });
                            }}
                          >
                            {joinedIds.includes(challenge.id) ? 'Þú ert skráður' : 'Taka þátt'}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            {openChallenge && (
              <div className="leaderboard">
                <h3>Staðan</h3>
                <ol>
                  {entries.map((entry) => {
                    const person = people.find((item) => item.id === entry.user_id);
                    const challenge = challenges.find((item) => item.id === openChallenge);
                    return (
                      <li key={entry.id}>
                        {person?.display_name || person?.username || (entry.user_id === userId ? 'Þú' : 'Flugmaður')}
                        {' · '}
                        {challenge ? metricLabel(challenge.metric, Number(entry.best_value)) : entry.best_value}
                      </li>
                    );
                  })}
                </ol>
                {userId && (
                  <form onSubmit={(event) => {
                    event.preventDefault();
                    const challenge = challenges.find((item) => item.id === openChallenge);
                    const value = Number(manualValue.replace(',', '.'));
                    if (!challenge || !Number.isFinite(value) || !userId) return;
                    void upsertChallengeEntry(challenge.id, userId, value, true).then(async () => {
                      await notifyFriends({
                        actorId: userId,
                        friendIds: acceptedFriends.map((friend) => friend.id),
                        kind: 'challenge_record',
                        challengeId: challenge.id,
                        body: `${profile.displayName || profile.username || 'Vinur'} bætti met í ${challenge.title}`,
                      });
                      const result = await loadChallengeEntries(challenge.id);
                      setEntries(result.data);
                    });
                  }}>
                    <label>Skrá staðfesta tilraun
                      <input type="text" value={manualValue} onChange={(event) => setManualValue(event.target.value)} />
                    </label>
                    <button type="submit">Uppfæra met</button>
                  </form>
                )}
              </div>
            )}
            {userId && (
              <form className="user-form" onSubmit={(event) => {
                event.preventDefault();
                if (!customTitle.trim() || !userId) return;
                void createChallenge({
                  title: customTitle.trim(),
                  description: 'Sérsniðin áskorun með vinum.',
                  period: customPeriod,
                  metric: customMetric,
                  createdBy: userId,
                }).then(() => loadChallenges().then((result) => setChallenges(result.data)));
                setCustomTitle('');
              }}>
                <h3>Ný áskorun</h3>
                <label>Heiti<input type="text" value={customTitle} onChange={(event) => setCustomTitle(event.target.value)} /></label>
                <label>Tímabil
                  <select value={customPeriod} onChange={(event) => setCustomPeriod(event.target.value as ChallengePeriod)}>
                    <option value="weekly">Vikuleg</option>
                    <option value="monthly">Mánaðarleg</option>
                  </select>
                </label>
                <label>Mælikvarði
                  <select value={customMetric} onChange={(event) => setCustomMetric(event.target.value as ChallengeMetric)}>
                    <option value="distance_km">Vegalengd</option>
                    <option value="duration_min">Flugtími</option>
                    <option value="flights_count">Fjöldi fluga</option>
                    <option value="max_alt_m">Hæð</option>
                    <option value="to_count">Tökustaðir</option>
                  </select>
                </label>
                <button type="submit">Stofna áskorun</button>
              </form>
            )}
          </section>
        )}
        </div>
        </>
        )}
      </div>
    </ModalBackdrop>
  );
}

export function friendsOnTakeoff(
  toId: string,
  friends: Array<{ id: string; name: string; flights: FlightRecord[] }>,
): Array<{ id: string; name: string; bestKm: number | null; bestMin: number | null }> {
  return friends.flatMap((friend) => {
    const stats = statsForTakeoff(friend.flights, toId);
    if (!stats.flightCount) return [];
    return [{ id: friend.id, name: friend.name, bestKm: stats.longestKm, bestMin: stats.longestMin }];
  });
}
