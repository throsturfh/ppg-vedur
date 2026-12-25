import { useEffect, useState } from 'react';
import { useOverlayDismiss, useOverlayHistory } from '../lib/useOverlay';
import { useI18n } from '../lib/i18n';
import { DialogBar } from './DialogBar';
import { ModalBackdrop } from './ModalBackdrop';
import { compassIs } from '../lib/direction';
import { sectorsFromWedge } from '../lib/sharedTakeoffs';
import { takeoffPieSvg } from '../lib/toMarker';
import type { CustomSpot } from '../lib/storage';
import type { Theme } from '../lib/theme';

type SettingsSection = 'utlit' | 'stadur';

function parseCoord(value: string): number | null {
  const number = Number(value.trim().replace(',', '.'));
  return Number.isFinite(number) ? number : null;
}

export function SettingsDialog({
  theme,
  custom,
  compareForecast,
  signedIn,
  userId,
  pickedLat,
  pickedLon,
  onTheme,
  onAdd,
  onRemove,
  onCompareForecast,
  onPickMap,
  onNeedSignIn,
  onClose,
  isAdmin = false,
  pendingShared = [],
  onApprove,
  onReject,
}: {
  theme: Theme;
  custom: CustomSpot[];
  compareForecast: boolean;
  signedIn: boolean;
  userId: string | null;
  pickedLat: number | null;
  pickedLon: number | null;
  onTheme: (theme: Theme) => void;
  onAdd: (spot: CustomSpot) => void;
  onRemove: (id: string) => void;
  onCompareForecast: (on: boolean) => void;
  onPickMap: () => void;
  onNeedSignIn: () => void;
  onClose: () => void;
  isAdmin?: boolean;
  pendingShared?: CustomSpot[];
  onApprove?: (id: string) => void;
  onReject?: (id: string) => void;
}) {
  const { t } = useI18n();
  const [section, setSection] = useState<SettingsSection>(pickedLat != null ? 'stadur' : 'utlit');
  const [name, setName] = useState('');
  const [lat, setLat] = useState(pickedLat != null ? pickedLat.toFixed(5) : '');
  const [lon, setLon] = useState(pickedLon != null ? pickedLon.toFixed(5) : '');
  const [note, setNote] = useState('');
  const [center, setCenter] = useState(270);
  const [width, setWidth] = useState(90);
  const [error, setError] = useState('');
  const [share, setShare] = useState(false);

  useEffect(() => {
    if (pickedLat == null || pickedLon == null) return;
    setLat(pickedLat.toFixed(5));
    setLon(pickedLon.toFixed(5));
    setSection('stadur');
  }, [pickedLat, pickedLon]);

  useOverlayDismiss(true, () => {
    if (section === 'stadur') {
      setSection('utlit');
      return;
    }
    onClose();
  }, 'settings');
  useOverlayHistory(section === 'stadur', () => setSection('utlit'), 'settings-stadur');

  function addSpot() {
    if (!signedIn) {
      setError('Skráðu þig inn til að bæta við flugstað.');
      onNeedSignIn();
      return;
    }
    const latitude = parseCoord(lat);
    const longitude = parseCoord(lon);
    if (!name.trim()) {
      setError('Nafn vantar.');
      return;
    }
    if (latitude == null || longitude == null || latitude < 63 || latitude > 67.6 || longitude < -25.5 || longitude > -12) {
      setError('Hnit þurfa að vera á Íslandi.');
      return;
    }
    onAdd({
      id: `custom-${crypto.randomUUID()}`,
      name: name.trim(),
      lat: latitude,
      lon: longitude,
      dir: `${Math.round(center)}/${Math.round(width)}`,
      note: note.trim(),
      userId: userId ?? undefined,
      sectorCenter: center,
      sectorWidth: width,
      visibility: share ? 'shared' : 'private',
      status: share ? 'pending' : 'approved',
    });
    setName('');
    setLat('');
    setLon('');
    setNote('');
    setError('');
  }

  const preview = takeoffPieSvg({
    sectors: sectorsFromWedge(center, width),
    status: 'flyable',
    selected: true,
    night: theme === 'nott',
    size: 36,
  });

  return (
    <ModalBackdrop className="modal settings-modal" onClose={onClose}>
      <div className="sheet settings-sheet" role="dialog" aria-modal="true" aria-labelledby="settings-title" onClick={(event) => event.stopPropagation()}>
        <DialogBar
          title={section === 'stadur' ? t('addSite') : t('settings')}
          titleId="settings-title"
          onClose={onClose}
          onBack={section === 'stadur' ? () => setSection('utlit') : undefined}
        />
        <div className="settings-layout">
          <nav className="settings-nav" aria-label={t('settings')}>
            <button type="button" aria-current={section === 'utlit' ? 'page' : undefined} onClick={() => setSection('utlit')}>{t('appearance')}</button>
            <button type="button" aria-current={section === 'stadur' ? 'page' : undefined} onClick={() => setSection('stadur')}>{t('addSite')}</button>
          </nav>
          <div className="settings-body">
            {section === 'utlit' && (
              <>
                <h3>{t('appearance')}</h3>
                <div className="seg settings-theme" role="group" aria-label={`${t('appearance')}: ${t('day')} / ${t('night')}`}>
                  <button type="button" aria-pressed={theme === 'dagur'} onClick={() => onTheme('dagur')}>{t('day')}</button>
                  <button type="button" aria-pressed={theme === 'nott'} onClick={() => onTheme('nott')}>{t('night')}</button>
                </div>
                <label className="notify-toggle">
                  <input type="checkbox" checked={compareForecast} onChange={(event) => onCompareForecast(event.target.checked)} />
                  {t('compare')}
                </label>
              </>
            )}
            {section === 'stadur' && (
              <>
                <h3>{t('addSite')}</h3>
                <p className="quiet">{signedIn ? t('sharedSite') : t('needSignIn')}</p>
                {!signedIn && <button type="button" className="pill" onClick={onNeedSignIn}>{t('signIn')}</button>}
                <form onSubmit={(event) => { event.preventDefault(); addSpot(); }}>
                  <label>{t('name')}<input value={name} onChange={(event) => setName(event.target.value)} /></label>
                  <div className="pair">
                    <label>{t('latitude')}<input inputMode="decimal" value={lat} onChange={(event) => setLat(event.target.value)} /></label>
                    <label>{t('longitude')}<input inputMode="decimal" value={lon} onChange={(event) => setLon(event.target.value)} /></label>
                  </div>
                  <button type="button" className="pill" onClick={onPickMap}>{t('pickOnMap')}</button>
                  <label className="slider">
                    <span>Stefna geira</span>
                    <span className="num">{compassIs(center)} · {Math.round(center)}°</span>
                    <input type="range" min={0} max={359} step={1} value={center} onChange={(event) => setCenter(Number(event.target.value))} />
                  </label>
                  <label className="slider">
                    <span>Breidd geira</span>
                    <span className="num">{Math.round(width)}°</span>
                    <input type="range" min={20} max={360} step={5} value={width} onChange={(event) => setWidth(Number(event.target.value))} />
                  </label>
                  <div className="sector-preview" dangerouslySetInnerHTML={{ __html: preview }} />
                  <label>{t('notes')}<input value={note} onChange={(event) => setNote(event.target.value)} /></label>
                  <div className="seg" role="group" aria-label="Sýnileiki staðar">
                    <button type="button" aria-pressed={!share} onClick={() => setShare(false)}>Aðeins ég</button>
                    <button type="button" aria-pressed={share} onClick={() => setShare(true)}>Deila með öllum</button>
                  </div>
                  {share && <p className="quiet">Sameiginlegur staður bíður samþykktar áður en aðrir sjá hann.</p>}
                  {error && <p className="form-error">{error}</p>}
                  <button type="submit" disabled={!signedIn}>{t('save')}</button>
                </form>
                {custom.length > 0 && (
                  <ul className="custom-list">
                    {custom.map((spot) => (
                      <li key={spot.id}>
                        <span>
                          {spot.name}
                          {spot.visibility === 'private' ? ` · ${t('privateSite')}` : ''}
                          {spot.status === 'pending' ? ' · bíður samþykktar' : ''}
                        </span>
                        {userId && spot.userId === userId && (
                          <button type="button" onClick={() => onRemove(spot.id)}>{t('remove')}</button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                {isAdmin && pendingShared.length > 0 && (
                  <section>
                    <h3>{t('pendingSites')}</h3>
                    <ul className="custom-list">
                      {pendingShared.map((spot) => (
                        <li key={spot.id}>
                          <span>{spot.name}</span>
                          <button type="button" onClick={() => onApprove?.(spot.id)}>{t('approve')}</button>
                          <button type="button" onClick={() => onReject?.(spot.id)}>{t('reject')}</button>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </ModalBackdrop>
  );
}
