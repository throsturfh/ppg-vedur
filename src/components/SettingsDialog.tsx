import { useEffect, useState } from 'react';
import { useOverlayDismiss, useOverlayHistory } from '../lib/useOverlay';
import { DialogBar } from './DialogBar';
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
}) {
  const [section, setSection] = useState<SettingsSection>(pickedLat != null ? 'stadur' : 'utlit');
  const [name, setName] = useState('');
  const [lat, setLat] = useState(pickedLat != null ? pickedLat.toFixed(5) : '');
  const [lon, setLon] = useState(pickedLon != null ? pickedLon.toFixed(5) : '');
  const [note, setNote] = useState('');
  const [center, setCenter] = useState(270);
  const [width, setWidth] = useState(90);
  const [error, setError] = useState('');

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
    <div className="modal settings-modal" role="presentation" onClick={onClose}>
      <div className="sheet settings-sheet" role="dialog" aria-modal="true" aria-labelledby="settings-title" onClick={(event) => event.stopPropagation()}>
        <DialogBar
          title={section === 'stadur' ? 'Bæta við flugstað' : 'Stillingar'}
          titleId="settings-title"
          onClose={onClose}
          onBack={section === 'stadur' ? () => setSection('utlit') : undefined}
        />
        <div className="settings-layout">
          <nav className="settings-nav" aria-label="Stillingar">
            <button type="button" aria-current={section === 'utlit' ? 'page' : undefined} onClick={() => setSection('utlit')}>Útlit</button>
            <button type="button" aria-current={section === 'stadur' ? 'page' : undefined} onClick={() => setSection('stadur')}>Bæta við flugstað</button>
          </nav>
          <div className="settings-body">
            {section === 'utlit' && (
              <>
                <h3>Útlit</h3>
                <div className="seg settings-theme" role="group" aria-label="Útlit: Dagur / Nótt">
                  <button type="button" aria-pressed={theme === 'dagur'} onClick={() => onTheme('dagur')}>Dagur</button>
                  <button type="button" aria-pressed={theme === 'nott'} onClick={() => onTheme('nott')}>Nótt</button>
                </div>
                <label className="notify-toggle">
                  <input type="checkbox" checked={compareForecast} onChange={(event) => onCompareForecast(event.target.checked)} />
                  Spá vs. raunveruleiki
                </label>
              </>
            )}
            {section === 'stadur' && (
              <>
                <h3>Bæta við flugstað</h3>
                <p className="quiet">{signedIn ? 'Staðir sem þú bætir við sjást öllum sem nota Veðurglugga.' : 'Skráðu þig inn til að bæta við og vista nýjan stað.'}</p>
                <form onSubmit={(event) => { event.preventDefault(); addSpot(); }}>
                  <label>Nafn<input value={name} onChange={(event) => setName(event.target.value)} /></label>
                  <div className="pair">
                    <label>Breidd<input inputMode="decimal" value={lat} onChange={(event) => setLat(event.target.value)} /></label>
                    <label>Lengd<input inputMode="decimal" value={lon} onChange={(event) => setLon(event.target.value)} /></label>
                  </div>
                  <button type="button" className="pill" onClick={onPickMap}>Velja á korti</button>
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
                  <label>Athugasemd<input value={note} onChange={(event) => setNote(event.target.value)} /></label>
                  {error && <p className="form-error">{error}</p>}
                  <button type="submit" disabled={!signedIn}>Vista stað</button>
                </form>
                {custom.length > 0 && (
                  <ul className="custom-list">
                    {custom.map((spot) => (
                      <li key={spot.id}>
                        <span>{spot.name}</span>
                        {userId && spot.userId === userId && (
                          <button type="button" onClick={() => onRemove(spot.id)}>Fjarlægja</button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
