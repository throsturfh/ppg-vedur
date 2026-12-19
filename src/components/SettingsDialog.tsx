import { useState } from 'react';
import { PRESETS, applyOverride } from '../lib/rating';
import type { CustomSpot } from '../lib/storage';
import type { Theme } from '../lib/theme';
import type { PresetId, ThresholdOverride } from '../types';
import { InstallSection } from './InstallButton';

const DIRS = ['N', 'NA', 'A', 'SA', 'S', 'SV', 'V', 'NV'] as const;

const PRESET_NAME: Record<PresetId, string> = {
  kennsla: 'Kennsla',
  flugmadur: 'Flugmaður',
};

function parseCoord(value: string): number | null {
  const number = Number(value.trim().replace(',', '.'));
  return Number.isFinite(number) ? number : null;
}

export function SettingsDialog({
  preset,
  theme,
  override,
  custom,
  compareForecast,
  onPreset,
  onTheme,
  onOverride,
  onReset,
  onAdd,
  onRemove,
  onCompareForecast,
  onClose,
}: {
  preset: PresetId;
  theme: Theme;
  override: ThresholdOverride | undefined;
  custom: CustomSpot[];
  compareForecast: boolean;
  onPreset: (preset: PresetId) => void;
  onTheme: (theme: Theme) => void;
  onOverride: (next: ThresholdOverride) => void;
  onReset: () => void;
  onAdd: (spot: CustomSpot) => void;
  onRemove: (id: string) => void;
  onCompareForecast: (on: boolean) => void;
  onClose: () => void;
}) {
  const limits = applyOverride(PRESETS[preset], override);
  const [name, setName] = useState('');
  const [lat, setLat] = useState('');
  const [lon, setLon] = useState('');
  const [note, setNote] = useState('');
  const [picked, setPicked] = useState<string[]>(['V']);
  const [error, setError] = useState('');

  function setNumber(key: keyof ThresholdOverride, value: number) {
    onOverride({ ...override, [key]: value });
  }

  function addSpot() {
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
      dir: picked.join('+'),
      note: note.trim(),
    });
    setName('');
    setLat('');
    setLon('');
    setNote('');
    setError('');
  }

  return (
    <div className="modal" role="presentation" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="settings-title" onClick={(event) => event.stopPropagation()}>
        <header className="sheet-head">
          <h2 id="settings-title">Stillingar</h2>
          <button type="button" onClick={onClose}>Loka</button>
        </header>
        <p className="quiet theme-label">Útlit</p>
        <div className="seg settings-theme" role="group" aria-label="Útlit: Dagur / Nótt">
          <button type="button" aria-pressed={theme === 'dagur'} onClick={() => onTheme('dagur')}>Dagur</button>
          <button type="button" aria-pressed={theme === 'nott'} onClick={() => onTheme('nott')}>Nótt</button>
        </div>
        <div className="presets settings-presets" role="group" aria-label="Reynsla">
          {(Object.keys(PRESET_NAME) as PresetId[]).map((id) => (
            <button key={id} type="button" aria-pressed={preset === id} onClick={() => onPreset(id)}>{PRESET_NAME[id]}</button>
          ))}
        </div>
        <label className="notify-toggle">
          <input type="checkbox" checked={compareForecast} onChange={(event) => onCompareForecast(event.target.checked)} />
          Spá vs. raunveruleiki
        </label>
        <p className="quiet">Mörk fyrir {PRESET_NAME[preset]}. Þú getur fínstillt mörkin hér.</p>
        <Slider label="Hámarksvindur" unit="m/s" min={2} max={14} step={0.5} value={limits.windMax} onChange={(value) => setNumber('windMax', value)} />
        <Slider label="Hámarkshviða" unit="m/s" min={3} max={18} step={0.5} value={limits.gustMax} onChange={(value) => setNumber('gustMax', value)} />
        <Slider label="Hámarksúrkoma" unit="mm" min={0} max={2} step={0.1} value={limits.precipMax} onChange={(value) => setNumber('precipMax', value)} />
        <Slider label="Lágmarksfjarlægð í ský" unit="m" min={0} max={600} step={10} value={limits.cloudClearanceMin} onChange={(value) => setNumber('cloudClearanceMin', value)} />
        <Slider label="Frávik áttar" unit="°" min={0} max={45} step={5} value={limits.dirMarginDeg} onChange={(value) => setNumber('dirMarginDeg', value)} />
        <button type="button" className="texty" onClick={onReset}>Endurstilla</button>

        <InstallSection />

        <h3>Eigin staður</h3>
        <form onSubmit={(event) => { event.preventDefault(); addSpot(); }}>
          <label>Nafn<input value={name} onChange={(event) => setName(event.target.value)} /></label>
          <div className="pair">
            <label>Breidd<input inputMode="decimal" value={lat} onChange={(event) => setLat(event.target.value)} /></label>
            <label>Lengd<input inputMode="decimal" value={lon} onChange={(event) => setLon(event.target.value)} /></label>
          </div>
          <fieldset>
            <legend>Áttir</legend>
            <div className="dirs">
              {DIRS.map((dir) => (
                <label key={dir}>
                  <input
                    type="checkbox"
                    checked={picked.includes(dir)}
                    onChange={() => setPicked((current) => current.includes(dir) ? current.filter((item) => item !== dir) : [...current, dir])}
                  />
                  {dir}
                </label>
              ))}
            </div>
          </fieldset>
          <label>Athugasemd<input value={note} onChange={(event) => setNote(event.target.value)} /></label>
          {error && <p className="form-error">{error}</p>}
          <button type="submit">Vista stað</button>
        </form>
        {custom.length > 0 && (
          <ul className="custom-list">
            {custom.map((spot) => (
              <li key={spot.id}>
                <span>{spot.name}</span>
                <button type="button" onClick={() => onRemove(spot.id)}>Fjarlægja</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Slider({
  label,
  unit,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}) {
  const shown = Number.isInteger(step) ? String(Math.round(value)) : value.toFixed(1).replace('.', ',');
  return (
    <label className="slider">
      <span>{label}</span>
      <span className="num">{shown} {unit}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}
