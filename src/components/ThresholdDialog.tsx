import { PRESET_LABEL, THRESHOLD_GROUPS } from "../data/presets";
import { thresholdOrderOk } from "../lib/storage";
import type { PresetId, Thresholds } from "../types";
import { Dialog } from "./Dialog";

export function ThresholdDialog({
  open,
  presetId,
  thresholds,
  onClose,
  onChange,
  onReset,
}: {
  open: boolean;
  presetId: PresetId;
  thresholds: Thresholds;
  onClose: () => void;
  onChange: (key: keyof Thresholds, value: number) => void;
  onReset: () => void;
}) {
  const problems = thresholdOrderOk(thresholds);
  return (
    <Dialog open={open} title={`Mörk · ${PRESET_LABEL[presetId]}`} onClose={onClose}>
      <p className="muted">
        Tölurnar eru í m/s, prósentum, millimetrum og þeim einingum sem standa við hvern þátt. Einingarrofinn á síðunni
        breytir aðeins birtingu vinds, ekki þessum mörkum. Gildin vistast í þessu tæki.
      </p>
      {problems.length > 0 && (
        <p className="form-error">Röðin er óvenjuleg hjá: {problems.join(", ")}. Fullkomið á að vera strangara en gott, og gott strangara en á mörkum.</p>
      )}
      {THRESHOLD_GROUPS.map((group) => (
        <fieldset key={group.id} className="threshold">
          <legend>
            {group.title} <span>({group.unit})</span>
          </legend>
          <p>{group.help}</p>
          <div className="threshold-grid">
            <NumberField label="Fullkomið" value={thresholds[group.perfect]} step={group.step} onChange={(value) => onChange(group.perfect, value)} />
            <NumberField label="Gott" value={thresholds[group.good]} step={group.step} onChange={(value) => onChange(group.good, value)} />
            <NumberField label="Á mörkum" value={thresholds[group.marginal]} step={group.step} onChange={(value) => onChange(group.marginal, value)} />
          </div>
        </fieldset>
      ))}
      <fieldset className="threshold">
        <legend>Vindátt á móti kjörgeira</legend>
        <p>Á opnum stað er áttin alltaf innan marka. Á hæð ræður geirinn sem þú vistaðir á staðnum.</p>
        <div className="threshold-grid">
          <NumberField
            label="Gráður frá brún til að vera fullkomið"
            value={thresholds.dirInsidePerfect}
            step={1}
            onChange={(value) => onChange("dirInsidePerfect", value)}
          />
          <NumberField
            label="Gráður utan geira sem eru enn á mörkum"
            value={thresholds.dirOutsideMarginal}
            step={1}
            onChange={(value) => onChange("dirOutsideMarginal", value)}
          />
        </div>
      </fieldset>
      <button type="button" className="btn ghost" onClick={onReset}>
        Endursetja þetta stig
      </button>
    </Dialog>
  );
}

function NumberField({
  label,
  value,
  step,
  onChange,
}: {
  label: string;
  value: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label>
      {label}
      <input
        className="field"
        type="number"
        step={step}
        value={Number.isFinite(value) ? value : 0}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (Number.isFinite(next)) onChange(next);
        }}
      />
    </label>
  );
}
