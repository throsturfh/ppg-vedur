import { formatMs } from '../lib/format';
import type { PresetId } from '../types';

const PRESET_LABEL: Record<PresetId, string> = {
  kennsla: 'Byrjandi / kennsla',
  flugmadur: 'Flugmaður',
  reyndur: 'Reyndur',
};

export function PresetSwitch({
  preset,
  windMax,
  onPreset,
}: {
  preset: PresetId;
  windMax: number;
  onPreset: (preset: PresetId) => void;
}) {
  return (
    <div className="preset-switch">
      <div className="seg presets-strong" role="group" aria-label="Reynsla">
        {(Object.keys(PRESET_LABEL) as PresetId[]).map((id) => (
          <button key={id} type="button" aria-pressed={preset === id} onClick={() => onPreset(id)}>
            {PRESET_LABEL[id]}
          </button>
        ))}
      </div>
      <span className="preset-hint num">{PRESET_LABEL[preset]} · ≤ {formatMs(windMax)} m/s</span>
    </div>
  );
}
