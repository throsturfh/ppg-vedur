import { sliderLabel, type HourSlot } from '../lib/hours';
import { reykjavikNow } from '../lib/format';
import { useI18n } from '../lib/i18n';

export function TimeSlider({
  slots,
  index,
  onIndex,
}: {
  slots: HourSlot[];
  index: number;
  onIndex: (index: number) => void;
}) {
  const { t, lang } = useI18n();
  const now = reykjavikNow();
  const slot = slots[index] ?? slots[0];
  const raw = slot ? sliderLabel(slot, now, lang) : t('now');
  const label = raw === 'Núna' || raw === 'Now' ? t('now') : raw;
  return (
    <div className="time-slider">
      <label>
        <strong className="num time-slider-label">{label}</strong>
        <input
          type="range"
          min={0}
          max={Math.max(0, slots.length - 1)}
          step={1}
          value={Math.min(index, Math.max(0, slots.length - 1))}
          aria-label={t('hours72')}
          onChange={(event) => onIndex(Number(event.target.value))}
        />
        <span className="num">{t('hours72')}</span>
      </label>
    </div>
  );
}
