import { fmt, fmtSpeed, isNum, unitLabel } from "../lib/format";
import { hourKey } from "../lib/time";
import { compass } from "../lib/wind";
import type { ModelId, SurfaceModel, Unit } from "../types";
import { WindArrow } from "./WindArrow";

const ROWS: Array<{ label: string; render: (model: SurfaceModel, index: number, unit: Unit) => string }> = [
  { label: "Vindur", render: (model, index, unit) => speed(model, index, "wind_speed_10m", unit) },
  { label: "Átt", render: (model, index) => direction(model, index) },
  { label: "Hviða", render: (model, index, unit) => speed(model, index, "wind_gusts_10m", unit) },
  { label: "Hiti", render: (model, index) => withUnit(model, index, "temperature_2m", "°C", 1) },
  { label: "Úrkoma", render: (model, index) => withUnit(model, index, "precipitation", "mm", 1) },
  { label: "Úrkomulíkur", render: (model, index) => withUnit(model, index, "precipitation_probability", "%", 0) },
  { label: "Ský", render: (model, index) => withUnit(model, index, "cloud_cover", "%", 0) },
  { label: "Lágský", render: (model, index) => withUnit(model, index, "cloud_cover_low", "%", 0) },
  { label: "Miðský", render: (model, index) => withUnit(model, index, "cloud_cover_mid", "%", 0) },
  { label: "Háský", render: (model, index) => withUnit(model, index, "cloud_cover_high", "%", 0) },
  { label: "Skyggni", render: (model, index) => visibility(model, index) },
  { label: "Raki", render: (model, index) => withUnit(model, index, "relative_humidity_2m", "%", 0) },
  { label: "Daggarmark", render: (model, index) => withUnit(model, index, "dew_point_2m", "°C", 1) },
  { label: "CAPE", render: (model, index) => withUnit(model, index, "cape", "J/kg", 0) },
];

export function Models({
  models,
  date,
  hour,
  primaryId,
  unit,
  onSelect,
}: {
  models: SurfaceModel[];
  date: string;
  hour: number;
  primaryId: ModelId;
  unit: Unit;
  onSelect: (id: ModelId) => void;
}) {
  const key = hourKey(date, hour);
  const indexOf = (model: SurfaceModel) => model.hours.findIndex((item) => item.time === key);
  const winds = models
    .map((model) => {
      const index = indexOf(model);
      const value = index >= 0 ? model.hours[index]?.wind_speed_10m : null;
      return isNum(value) ? value : null;
    })
    .filter(isNum);
  const spread = winds.length >= 2 ? Math.max(...winds) - Math.min(...winds) : null;

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Líkön hlið við hlið</h2>
        <p className="muted">
          {spread == null
            ? "Of fá líkön með vind til að bera saman."
            : `Vindbil milli líkana: ${fmtSpeed(spread, unit)} ${unitLabel(unit)}. Smelltu á líkan til að láta það ráða einkunn.`}
        </p>
      </div>
      <div className="scroll-x">
        <table className="data">
          <thead>
            <tr>
              <th>Þáttur</th>
              {models.map((model) => (
                <th key={model.id} className={model.id === primaryId ? "is-primary" : undefined}>
                  <button type="button" className="model-pick" onClick={() => onSelect(model.id)} aria-pressed={model.id === primaryId}>
                    <strong>{model.label}</strong>
                    <span>{model.detail}</span>
                    {model.status === "error" ? <em>{model.message}</em> : <em>{model.id === primaryId ? "Aðallíkan" : "Nota í einkunn"}</em>}
                  </button>
                  {model.href && model.status === "error" && (
                    <a href={model.href} target="_blank" rel="noreferrer">
                      Opna fyrirspurn
                    </a>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th>Ör</th>
              {models.map((model) => {
                const index = indexOf(model);
                const direction = index >= 0 ? model.hours[index]?.wind_direction_10m ?? null : null;
                return (
                  <td key={model.id}>
                    <WindArrow direction={direction} />
                  </td>
                );
              })}
            </tr>
            {ROWS.map((row) => (
              <tr key={row.label}>
                <th>{row.label}</th>
                {models.map((model) => (
                  <td key={model.id}>{model.status === "ok" ? row.render(model, indexOf(model), unit) : "—"}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function point(model: SurfaceModel, index: number) {
  return index >= 0 ? model.hours[index] : undefined;
}

function speed(model: SurfaceModel, index: number, key: "wind_speed_10m" | "wind_gusts_10m", unit: Unit): string {
  const value = point(model, index)?.[key];
  return isNum(value) ? `${fmtSpeed(value, unit)} ${unitLabel(unit)}` : "—";
}

function direction(model: SurfaceModel, index: number): string {
  const value = point(model, index)?.wind_direction_10m;
  return isNum(value) ? `${fmt(value, 0)}° ${compass(value)}` : "—";
}

function withUnit(
  model: SurfaceModel,
  index: number,
  key: "temperature_2m" | "precipitation" | "precipitation_probability" | "cloud_cover" | "cloud_cover_low" | "cloud_cover_mid" | "cloud_cover_high" | "relative_humidity_2m" | "dew_point_2m" | "cape",
  unit: string,
  digits: number,
): string {
  const value = point(model, index)?.[key];
  return isNum(value) ? `${fmt(value, digits)} ${unit}` : "—";
}

function visibility(model: SurfaceModel, index: number): string {
  const value = point(model, index)?.visibility;
  return isNum(value) ? `${fmt(value / 1000, 1)} km` : "—";
}
