import { useEffect, type ReactNode } from 'react';
import { flyableCount, formatDayDate, formatWindow } from '../lib/format';
import type { NotifyPrefs } from '../lib/notify';
import { daylightLabel, solarDay, twilightLabel } from '../lib/solar';
import type { DaySummary } from '../lib/windows';
import type { PresetId } from '../types';
import { PresetSwitch } from './PresetSwitch';

function dayTone(status: DaySummary['status']): string {
  if (status === 'perfect' || status === 'flyable') return 'flyable';
  if (status === 'marginal') return 'marginal';
  return 'nogo';
}

export function FluggluggarModal({
  days,
  favoritesOnly,
  selectedDay,
  lat,
  lon,
  areaControl,
  preset,
  windMax,
  notify,
  notifyNote,
  onPreset,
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
  windMax: number;
  notify: NotifyPrefs;
  notifyNote: string;
  onPreset: (preset: PresetId) => void;
  onNotify: (next: NotifyPrefs) => void;
  onSelect: (day: DaySummary) => void;
  onClose: () => void;
}) {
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
          <h2 id="flug-title">Fluggluggar <span>{favoritesOnly ? 'stjörnur' : 'dagsbirta'}</span></h2>
          <button type="button" onClick={onClose}>Loka</button>
        </header>

        <div className="flug-controls">
          {areaControl}
          <PresetSwitch preset={preset} windMax={windMax} onPreset={onPreset} />
        </div>

        <div className="day-grid">
          {days.map((day) => {
            const hours = day.from != null && day.to != null ? formatWindow(day.from, day.to) : '—';
            const solar = solarDay(day.day, lat, lon);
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
          <p className="quiet-inline">Lágmarkslengd glugga</p>
          <div className="seg notify-length" role="group" aria-label="Lágmarkslengd glugga">
            {([1, 2, 3] as const).map((hours) => (
              <button
                key={hours}
                type="button"
                aria-pressed={notify.minHours === hours}
                onClick={() => onNotify({ ...notify, minHours: hours })}
              >
                ≥ {hours} klst
              </button>
            ))}
          </div>
          <p className="quiet-inline">Vakta</p>
          <div className="seg notify-watch" role="group" aria-label="Vakta reynslu">
            <button type="button" aria-pressed={notify.watch === 'kennsla'} onClick={() => onNotify({ ...notify, watch: 'kennsla' })}>Kennsla</button>
            <button type="button" aria-pressed={notify.watch === 'flugmadur'} onClick={() => onNotify({ ...notify, watch: 'flugmadur' })}>Flugmaður</button>
          </div>
          <p className="quiet notify-note">
            Tilkynningar birtast þegar Veðurgluggi er opinn eða endurhlaðinn. Vafrinn sendir ekki bakgrunnstilkynningar þegar appið er lokað.
          </p>
          {notifyNote && <p className="quiet-inline" role="status">{notifyNote}</p>}
        </section>
      </div>
    </div>
  );
}
