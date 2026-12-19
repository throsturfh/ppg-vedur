import { sliderLabel, type HourSlot } from '../lib/hours';
import { reykjavikNow } from '../lib/format';

export function TimeSlider({
  slots,
  index,
  onIndex,
}: {
  slots: HourSlot[];
  index: number;
  onIndex: (index: number) => void;
}) {
  const now = reykjavikNow();
  const slot = slots[index] ?? slots[0];
  const label = slot ? sliderLabel(slot, now) : 'Núna';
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
          aria-label="Spátími næstu 72 klukkustunda"
          onChange={(event) => onIndex(Number(event.target.value))}
        />
        <span className="num">72 klst</span>
      </label>
    </div>
  );
}
