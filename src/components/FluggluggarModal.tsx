import { useState, type ReactNode } from 'react';
import { useOverlayDismiss, useOverlayHistory } from '../lib/useOverlay';
import { useI18n } from '../lib/i18n';
import { DialogBar } from './DialogBar';
import { ModalBackdrop } from './ModalBackdrop';
import { flyableCount, formatDayDate, formatDaylightWindow, formatMs } from '../lib/format';
import type { FlightWindowPrefs } from '../lib/flightWindows';
import type { NotifyPrefs } from '../lib/notify';
import { daylightLabel, solarDay } from '../lib/solar';
import { maxWindLabel, windDirLabel } from '../lib/timeControls';
import { compassLabel } from '../lib/direction';
import type { DaySummary } from '../lib/windows';
import type { PresetId, Takeoff, ThresholdOverride } from '../types';
import type { Theme } from '../lib/theme';
import { FlightWindowSettings } from './FlightWindowSettings';
import { Gear } from './icons';
import { ToPie } from './ToPie';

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
  takeoffs,
  theme,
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
  takeoffs: Takeoff[];
  theme: Theme;
  onPreset: (preset: PresetId) => void;
  onOverride: (next: ThresholdOverride) => void;
  onWindows: (next: FlightWindowPrefs) => void;
  onResetLimits: () => void;
  onNotify: (next: NotifyPrefs) => void;
  onSelect: (day: DaySummary) => void;
  onClose: () => void;
}) {
  const { t, lang } = useI18n();
  const [settingsOpen, setSettingsOpen] = useState(false);
  useOverlayDismiss(true, () => {
    if (settingsOpen) {
      setSettingsOpen(false);
      return;
    }
    onClose();
  }, 'fluggluggar');
  useOverlayHistory(settingsOpen, () => setSettingsOpen(false), 'flugmork');

  return (
    <ModalBackdrop onClose={onClose}>
      <div className="sheet flug-sheet" role="dialog" aria-modal="true" aria-labelledby="flug-title" onClick={(event) => event.stopPropagation()}>
        <DialogBar
          title={settingsOpen ? t('flightLimits') : <h2 id="flug-title">{t('flightWindows')} <span>{favoritesOnly ? '★' : windows.allowNight ? '24 h' : t('daylight')}</span></h2>}
          titleId="flug-title"
          onClose={onClose}
          onBack={settingsOpen ? () => setSettingsOpen(false) : undefined}
          extra={!settingsOpen ? (
            <button type="button" className="ghost" aria-expanded={settingsOpen} onClick={() => setSettingsOpen(true)}>
              <Gear />
              {t('flightLimits')}
            </button>
          ) : null}
        />
        {!settingsOpen && <p className="flug-sub">{t('flightWindows')}</p>}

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
            const top = day.topId ? takeoffs.find((spot) => spot.id === day.topId) ?? null : null;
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
                <span className="day-wind">
                  {top && (
                    <span className="day-pie">
                      <ToPie sectors={top.sectors} dir={day.topDir} size={56} night={theme === 'nott'} />
                    </span>
                  )}
                  <span className="day-wind-text">
                    <span className="num">{windDirLabel(day.topDir, compassLabel, lang)}</span>
                    <span className="num">{formatMs(day.topWind)} m/s</span>
                    <span className="num">{maxWindLabel(day.topGust, formatMs, lang)}</span>
                  </span>
                </span>
                <span className="daylight num">{daylightLabel(solar, lang)}</span>
              </button>
            );
          })}
        </div>

        <section className="notify-block">
          <h3>{t('notify')}</h3>
          <label className="notify-toggle">
            <input
              type="checkbox"
              checked={notify.enabled}
              onChange={(event) => onNotify({ ...notify, enabled: event.target.checked })}
            />
            {t('notifyHint')}
          </label>
          <p className="quiet notify-note">
            Tilkynningar birtast þegar Veðurgluggi er opinn eða endurhlaðinn. Vafrinn sendir ekki bakgrunnstilkynningar þegar appið er lokað.
          </p>
          {notifyNote && <p className="quiet-inline" role="status">{notifyNote}</p>}
        </section>
      </div>
    </ModalBackdrop>
  );
}
