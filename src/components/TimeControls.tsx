import { reykjavikNow } from '../lib/format';
import { type HourSlot } from '../lib/hours';
import { useI18n } from '../lib/i18n';
import { liveIndex, mainTimeBadge, modalTimeBadge, stepSlotIndex } from '../lib/timeControls';

export function TimeModeBadge({
  day,
  hour,
  variant = 'bar',
}: {
  day: string;
  hour: number;
  variant?: 'bar' | 'modal';
}) {
  const { lang } = useI18n();
  const badge = variant === 'modal' ? modalTimeBadge(day, hour, lang) : mainTimeBadge(day, hour, lang);
  return (
    <strong className={`time-mode-badge num${badge.live ? ' live' : ' forecast'}`} data-live={badge.live ? '1' : '0'}>
      {badge.live && <i className="time-live-dot" aria-hidden="true" />}
      {badge.label}
    </strong>
  );
}

export function TimeControls({
  slots,
  index,
  onIndex,
  day,
  hour,
  variant = 'bar',
}: {
  slots: HourSlot[];
  index: number;
  onIndex: (index: number) => void;
  day: string;
  hour: number;
  variant?: 'bar' | 'modal';
}) {
  const { t } = useI18n();
  const now = reykjavikNow();
  const live = liveIndex(slots, now);
  const max = Math.max(0, slots.length - 1);
  const value = Math.min(index, max);
  const atLive = value === live;

  return (
    <div className={`time-controls time-controls-${variant}`}>
      <TimeModeBadge day={day} hour={hour} variant={variant} />
      <div className="time-controls-row">
        <button
          type="button"
          className="time-step"
          aria-label={t('hourBack')}
          disabled={value <= 0}
          onClick={() => onIndex(stepSlotIndex(value, -1, slots.length))}
        >
          −1
        </button>
        <label className="time-slider-track">
          <span className="sr">{t('hours72')}</span>
          <input
            type="range"
            min={0}
            max={max}
            step={1}
            value={value}
            aria-label={t('hours72')}
            onChange={(event) => onIndex(Number(event.target.value))}
          />
        </label>
        <button
          type="button"
          className="time-step"
          aria-label={t('hourForward')}
          disabled={value >= max}
          onClick={() => onIndex(stepSlotIndex(value, 1, slots.length))}
        >
          +1
        </button>
        <button
          type="button"
          className={`pill time-now${atLive ? ' on' : ''}`}
          aria-pressed={atLive}
          onClick={() => onIndex(live)}
        >
          {t('now')}
        </button>
        {variant === 'bar' && <span className="num time-horizon">{t('hours72')}</span>}
      </div>
    </div>
  );
}
