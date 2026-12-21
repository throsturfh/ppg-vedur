import { useState } from 'react';
import {
  PRESET_LABEL,
  PRESET_LEVELS,
  cautionColor,
  cautionRatio,
  type FlightWindowPrefs,
} from '../lib/flightWindows';
import { PRESETS, applyOverride } from '../lib/rating';
import type { PresetId, ThresholdOverride } from '../types';

export function FlightWindowSettings({
  preset,
  override,
  windows,
  onPreset,
  onOverride,
  onWindows,
  onReset,
}: {
  preset: PresetId;
  override: ThresholdOverride | undefined;
  windows: FlightWindowPrefs;
  onPreset: (preset: PresetId) => void;
  onOverride: (next: ThresholdOverride) => void;
  onWindows: (next: FlightWindowPrefs) => void;
  onReset: () => void;
}) {
  const limits = applyOverride(PRESETS[preset], override);
  const [fineOpen, setFineOpen] = useState(false);

  function pickLevel(id: PresetId) {
    onPreset(id);
  }

  function setNumber(key: keyof ThresholdOverride, value: number) {
    onOverride({ ...override, [key]: value });
  }

  return (
    <section className="flight-window-settings">
      <h3>Fluggluggastillingar</h3>
      <p className="quiet">Veldu reynslu. Sjálfgefin mörk eru varkár.</p>
      <div className="level-picks" role="group" aria-label="Reynsla">
        {PRESET_LEVELS.map((id) => (
          <button key={id} type="button" aria-pressed={preset === id} onClick={() => pickLevel(id)}>
            {PRESET_LABEL[id]}
          </button>
        ))}
      </div>
      <p className="quiet-inline">
        {PRESET_LABEL[preset]} · vindur ≤ {limits.windMax.toString().replace('.', ',')} m/s · hviða ≤ {limits.gustMax.toString().replace('.', ',')} m/s
      </p>

      <button
        type="button"
        className="fine-toggle"
        aria-expanded={fineOpen}
        onClick={() => setFineOpen((value) => !value)}
      >
        Fínstilla
      </button>

      {fineOpen && (
        <div className="fine-tune">
          <ScaleSlider
            label="Grænn vindur að"
            hint="Meðalvindur upp að þessu marki telst grænn."
            unit="m/s"
            min={1}
            max={12}
            step={0.5}
            value={limits.windIdealMax}
            onChange={(value) => setNumber('windIdealMax', value)}
          />
          <ScaleSlider
            label="Gulur vindur að"
            hint="Yfir þessu marki verður staðan rauð. Lægri tala er varkárari."
            unit="m/s"
            min={2}
            max={14}
            step={0.5}
            value={limits.windMax}
            onChange={(value) => setNumber('windMax', value)}
          />
          <ScaleSlider
            label="Græn hviða að"
            hint="Hviður upp að þessu marki teljast grænar."
            unit="m/s"
            min={2}
            max={16}
            step={0.5}
            value={limits.gustIdealMax}
            onChange={(value) => setNumber('gustIdealMax', value)}
          />
          <ScaleSlider
            label="Gul hviða að"
            hint="Yfir þessu marki verður staðan rauð vegna hviðu."
            unit="m/s"
            min={3}
            max={18}
            step={0.5}
            value={limits.gustMax}
            onChange={(value) => setNumber('gustMax', value)}
          />
          <ScaleSlider
            label="Ókyrrð"
            hint="Mesti leyfilegi munur á meðalvindi og hviðum. Lítill munur þýðir jafnari vind."
            unit="m/s"
            min={1}
            max={6}
            step={0.5}
            value={limits.gustSpreadMax}
            onChange={(value) => setNumber('gustSpreadMax', value)}
          />
          <ScaleSlider
            label="Vindátt"
            hint="Hve langt utan við geira tökustaðarins vindáttin má vera."
            unit="°"
            min={0}
            max={45}
            step={5}
            value={limits.dirMarginDeg}
            onChange={(value) => setNumber('dirMarginDeg', value)}
          />
          <ScaleSlider
            label="Nálægur vindur"
            hint="Ef stöð innan þessa radíusar mælir of mikinn vind telst staðurinn ekki fljúganlegur."
            unit="km"
            min={5}
            max={80}
            step={1}
            value={windows.nearbyWindRadiusKm}
            onChange={(value) => onWindows({ ...windows, nearbyWindRadiusKm: value })}
          />
          <ScaleSlider
            label="Hámark nálægs vinds"
            hint="Sjálfgefið 14 m/s. Lægri tala er varkárari."
            unit="m/s"
            min={6}
            max={25}
            step={0.5}
            value={windows.nearbyWindLimitMs}
            onChange={(value) => onWindows({ ...windows, nearbyWindLimitMs: value })}
          />
          <ScaleSlider
            label="Úrkoma"
            hint="Mesta úrkoma sem telst í lagi. Núll þýðir þurrt veður."
            unit="mm"
            min={0}
            max={2}
            step={0.1}
            value={limits.precipMax}
            onChange={(value) => setNumber('precipMax', value)}
          />
          <ScaleSlider
            label="Skýjahæð"
            hint="Minnsta bil frá jörðu upp í ský. Hærri tala er varkárari."
            unit="m"
            min={0}
            max={600}
            step={10}
            value={limits.cloudClearanceMin}
            invert
            onChange={(value) => setNumber('cloudClearanceMin', value)}
          />
          <div className="scale-field">
            <div className="scale-head">
              <span>Lengd glugga</span>
              <span className="num">≥ {windows.minHours} klst</span>
            </div>
            <p className="quiet-inline">Stysti samfelldi tími sem telst fluggluggi.</p>
            <div className="seg" role="group" aria-label="Lengd glugga">
              {([1, 2, 3] as const).map((hours) => (
                <button
                  key={hours}
                  type="button"
                  aria-pressed={windows.minHours === hours}
                  onClick={() => onWindows({ ...windows, minHours: hours })}
                >
                  {hours} klst
                </button>
              ))}
            </div>
            <div className="caution-bar" style={{ ['--caution' as string]: cautionColor(cautionRatio(4 - windows.minHours, 1, 3)), ['--pos' as string]: `${cautionRatio(4 - windows.minHours, 1, 3) * 100}%` }} />
          </div>
          <div className="scale-field">
            <div className="scale-head">
              <span>Tími dags</span>
            </div>
            <p className="quiet-inline">Aðeins dagsbirta er varkárara en að telja líka tíma eftir sólsetur.</p>
            <div className="seg" role="group" aria-label="Tími dags">
              <button type="button" aria-pressed={!windows.allowNight} onClick={() => onWindows({ ...windows, allowNight: false })}>
                Aðeins dagsbirta
              </button>
              <button type="button" aria-pressed={windows.allowNight} onClick={() => onWindows({ ...windows, allowNight: true })}>
                Einnig eftir sólsetur
              </button>
            </div>
            <div className="caution-bar" style={{ ['--caution' as string]: windows.allowNight ? '#DC2626' : '#16A34A', ['--pos' as string]: windows.allowNight ? '100%' : '0%' }} />
          </div>
          <button type="button" className="texty" onClick={onReset}>Endurstilla mörk</button>
        </div>
      )}
    </section>
  );
}

function ScaleSlider({
  label,
  hint,
  unit,
  min,
  max,
  step,
  value,
  invert = false,
  onChange,
}: {
  label: string;
  hint: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  value: number;
  invert?: boolean;
  onChange: (value: number) => void;
}) {
  const shown = Number.isInteger(step) ? String(Math.round(value)) : value.toFixed(1).replace('.', ',');
  const ratio = cautionRatio(value, min, max, invert);
  const color = cautionColor(ratio);
  const pos = `${((value - min) / (max - min)) * 100}%`;
  return (
    <label className="slider scale-slider">
      <span>{label}</span>
      <span className="num">{shown} {unit}</span>
      <span className="scale-hint">{hint}</span>
      <span className={`caution-bar${invert ? ' invert' : ''}`} style={{ ['--caution' as string]: color, ['--pos' as string]: pos }} />
      <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}
