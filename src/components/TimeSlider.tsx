import { type HourSlot } from '../lib/hours';
import { TimeControls } from './TimeControls';

export function TimeSlider({
  slots,
  index,
  onIndex,
  day,
  hour,
}: {
  slots: HourSlot[];
  index: number;
  onIndex: (index: number) => void;
  day: string;
  hour: number;
}) {
  return (
    <div className="time-slider">
      <TimeControls slots={slots} index={index} onIndex={onIndex} day={day} hour={hour} variant="bar" />
    </div>
  );
}
