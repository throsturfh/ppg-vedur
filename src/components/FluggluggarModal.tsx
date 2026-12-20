import { useEffect, useState, type ReactNode } from 'react';
import { flyableCount, formatDayDate, formatDaylightWindow } from '../lib/format';
import type { FlightWindowPrefs } from '../lib/flightWindows';
import type { NotifyPrefs } from '../lib/notify';
import { daylightLabel, solarDay, twilightLabel } from '../lib/solar';
import type { DaySummary } from '../lib/windows';
import type { PresetId, ThresholdOverride } from '../types';
import { FlightWindowSettings } from './FlightWindowSettings';
import { Gear } from './icons';

function dayTone(status: DaySummary['status']): string {
  if (status === 'perfect' || status === 'flyable') return 'flyable';
  if (status === 'marginal') return 'marginal';
  return 'nogo';
}

export const FLUGGLUGGAR_HELP = 'Sýnir hvenær veður hentar til flugs næstu 7 daga';

export function FluggluggarModal({
  days,
  favoritesOnly,
  selectedDay,
  lat,
  lon,
  areaControl,
  preset,
  override,
  windows,
  allowNight,
  notify,
  notifyNote,
  onPreset,
  onOverride,
  onWindows,
  onResetLimits,
  onNotify,
  onSelect,
  onClose,
}: {
  days: DaySummary[];
  favoritesOnly: boolean;
  selectedDay: string;
  lat: number;
  lon: number;
  areaControl: ReactNode;
  preset: PresetId;
  override: ThresholdOverride | undefined;
  windows: FlightWindowPrefs;
  allowNight: boolean;
  notify: NotifyPrefs;
  notifyNote: string;
  onPreset: (preset: PresetId) => void;
  onOverride: (next: ThresholdOverride) => void;
  onWindows: (next: FlightWindowPrefs) => void;
  onResetLimits: () => void;
  onNotify: (next: NotifyPrefs) => void;
  onSelect: (day: DaySummary) => void;
  onClose: () => void;
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal" role="presentation" onClick={onClose}>
      <div className="sheet flug-sheet" role="dialog" aria-modal="true" aria-labelledby="flug-title" onClick={(event) => event.stopPropagation()}>
        <header className="sheet-head">
          <div>
            <h2 id="flug-title">Fluggluggar <span>{favoritesOnly ? 'stjörnur' : windows.allowNight ? 'allan sólarhringinn' : 'dagsbirta'}</span></h2>
            <p className="flug-sub">{FLUGGLUGGAR_HELP}</p>
          </div>
          <div className="flug-head-actions">
            <button type="button" className="ghost" aria-expanded={settingsOpen} onClick={() => setSettingsOpen((value) => !value)}>
              <Gear />
              Flugmörk
            </button>
            <button type="button" onClick={onClose}>Loka</button>
          </div>
        </header>

        <div className="flug-controls">
          {areaControl}
        </div>

        {settingsOpen && (
          <FlightWindowSettings
            preset={preset}
            override={override}
            windows={windows}
            onPreset={onPreset}
            onOverride={onOverride}
            onWindows={onWindows}
            onReset={onResetLimits}
          />
        )}

        <div className="day-grid">
          {days.map((day) => {
            const solar = solarDay(day.day, lat, lon);
            const hours = day.from != null && day.to != null
              ? formatDaylightWindow(day.from, day.to, solar.sunriseMin, solar.sunsetMin, allowNight)
              : '—';
            const twilight = twilightLabel(solar);
            return (
              <button
                key={day.day}
                type="button"
                className={`day s-${dayTone(day.status)}`}
                aria-pressed={day.day === selectedDay}
                onClick={() => onSelect(day)}
              >
                <span className="dow">{formatDayDate(day.day)}</span>
                <span className="day-hours num">{hours}</span>
                <span className="top-name">{day.topName ? `Best: ${day.topName}` : 'Enginn gluggi'}</span>
                <span className="meta">{flyableCount(day.workingCount)}</span>
                <span className="daylight num">{daylightLabel(solar)}</span>
                {twilight && <span className="daylight num">{twilight}</span>}
              </button>
            );
          })}
        </div>

        <section className="notify-block">
          <h3>Tilkynningar</h3>
          <label className="notify-toggle">
            <input
              type="checkbox"
              checked={notify.enabled}
              onChange={(event) => onNotify({ ...notify, enabled: event.target.checked })}
            />
            Tilkynna fljúganlega glugga
          </label>
          <p className="quiet notify-note">
            Tilkynningar birtast þegar Veðurgluggi er opinn eða endurhlaðinn. Vafrinn sendir ekki bakgrunnstilkynningar þegar appið er lokað.
          </p>
          {notifyNote && <p className="quiet-inline" role="status">{notifyNote}</p>}
        </section>
      </div>
    </div>
  );
}
