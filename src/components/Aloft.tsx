import { fmt, fmtMeters, fmtSpeed, isNum, unitLabel } from "../lib/format";
import { compass } from "../lib/wind";
import type { ShearLayer, ShearReport } from "../lib/shear";
import type { AloftId, AloftModel, Unit } from "../types";
import { WindArrow } from "./WindArrow";

export function Aloft({
  models,
  selectedId,
  shear,
  elevation,
  statusMessage,
  unit,
  roughSpeed,
  roughDir,
  onSelect,
}: {
  models: AloftModel[];
  selectedId: AloftId;
  shear: ShearReport;
  elevation: number | null;
  statusMessage?: string;
  unit: Unit;
  roughSpeed: number;
  roughDir: number;
  onSelect: (id: AloftId) => void;
}) {
  const selected = models.find((model) => model.id === selectedId);
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Vindur í hæð</h2>
        <div className="seg" role="group" aria-label="Hæðarlíkan">
          {models.map((model) => (
            <button key={model.id} type="button" aria-pressed={model.id === selectedId} onClick={() => onSelect(model.id)}>
              {model.label}
            </button>
          ))}
        </div>
      </div>
      <p className="muted">
        {selected ? `${selected.label} — ${selected.detail}. ` : ""}
        {isNum(elevation) ? `Landhæð í þessu líkani er ${fmt(elevation, 0)} m. ` : ""}
        Hæð yfir jörð er jarðmiðjuhæð lagsins mínus þessa landhæð. 10 m röðin er vindur líkansins í 10 m, ekki þrýstiflötur.
        {statusMessage ? ` ${statusMessage}` : ""}
      </p>
      {shear.omitted.length > 0 && (
        <p className="muted">Ekki í svari þessa líkans: {shear.omitted.join(", ")}.</p>
      )}
      <div className="scroll-x">
        <table className="data">
          <thead>
            <tr>
              <th>Lag</th>
              <th>MSL</th>
              <th>Yfir jörð</th>
              <th>Vindur</th>
              <th>Átt</th>
              <th>Hiti</th>
              <th>Δ frá neðra lagi</th>
            </tr>
          </thead>
          <tbody>
            {shear.layers.map((layer, index) => {
              const previous = previousUsable(shear.layers, index);
              const delta = deltaText(previous, layer, unit, roughSpeed, roughDir);
              return (
                <tr key={layer.label} className={layer.belowGround ? "is-dim" : undefined} data-rough={delta.rough ? "yes" : "no"}>
                  <td>
                    {layer.label}
                    {layer.belowGround ? " · undir yfirborði" : ""}
                  </td>
                  <td>{layer.label === "10 m" ? "10 m AGL" : fmtMeters(layer.heightMsl)}</td>
                  <td>{layer.belowGround ? "—" : isNum(layer.agl) ? `${fmt(layer.agl, 0)} m` : "—"}</td>
                  <td>{isNum(layer.windSpeed) ? `${fmtSpeed(layer.windSpeed, unit)} ${unitLabel(unit)}` : "—"}</td>
                  <td>
                    {isNum(layer.windDirection) ? (
                      <span className="inline-arrow">
                        <WindArrow direction={layer.windDirection} size={16} />
                        {fmt(layer.windDirection, 0)}° {compass(layer.windDirection)}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>{isNum(layer.temperature) ? `${fmt(layer.temperature, 1)} °C` : "—"}</td>
                  <td>{delta.text}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {shear.layers.length === 0 && <p>Engin hæðargögn fyrir þessa klukkustund.</p>}
    </section>
  );
}

function previousUsable(layers: ShearLayer[], index: number): ShearLayer | null {
  for (let i = index - 1; i >= 0; i -= 1) {
    const layer = layers[i];
    if (!layer.belowGround && isNum(layer.windSpeed) && isNum(layer.windDirection)) return layer;
  }
  return null;
}

function deltaText(previous: ShearLayer | null, layer: ShearLayer, unit: Unit, roughSpeed: number, roughDir: number): { text: string; rough: boolean } {
  if (!previous || layer.belowGround || !isNum(layer.windSpeed) || !isNum(previous.windSpeed) || !isNum(layer.windDirection) || !isNum(previous.windDirection)) {
    return { text: "—", rough: false };
  }
  const speed = Math.abs(layer.windSpeed - previous.windSpeed);
  const turn = Math.abs((((layer.windDirection - previous.windDirection) % 360) + 360) % 360);
  const dir = turn > 180 ? 360 - turn : turn;
  const gap = isNum(layer.agl) && isNum(previous.agl) ? ` á ${fmt(layer.agl - previous.agl, 0)} m` : "";
  return {
    text: `${fmtSpeed(speed, unit)} ${unitLabel(unit)} · ${fmt(dir, 0)}°${gap}`,
    rough: speed > roughSpeed || dir > roughDir,
  };
}
