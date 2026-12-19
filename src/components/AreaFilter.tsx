import { LANDSHLUTAR, LANDSHLUTI_LABEL, type AreaFilter, type Landshluti } from '../lib/regions';
import type { Takeoff } from '../types';

export function AreaFilterBar({
  area,
  spots,
  selected,
  picking,
  onChange,
  onPickMap,
  onGps,
}: {
  area: AreaFilter;
  spots: Takeoff[];
  selected: Takeoff | null;
  picking: boolean;
  onChange: (next: AreaFilter) => void;
  onPickMap: () => void;
  onGps: () => void;
}) {
  function toggleRegion(id: Landshluti) {
    if (id === 'allt') {
      onChange({ ...area, mode: 'landshlutar', regions: ['allt'] });
      return;
    }
    const current = area.regions.filter((item) => item !== 'allt');
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
    onChange({ ...area, mode: 'landshlutar', regions: next.length ? next : ['allt'] });
  }

  return (
    <div className="area-filter">
      <div className="area-modes" role="group" aria-label="Svæði">
        <span className="area-label">Svæði</span>
        <button type="button" aria-pressed={area.mode === 'landshlutar'} onClick={() => onChange({ ...area, mode: 'landshlutar' })}>
          Landshlutar
        </button>
        <button type="button" aria-pressed={area.mode === 'radius'} onClick={() => onChange({ ...area, mode: 'radius' })}>
          Hringur
        </button>
      </div>
      {area.mode === 'landshlutar' ? (
        <div className="chips" role="group" aria-label="Landshlutar">
          {LANDSHLUTAR.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === 'allt' ? area.regions.includes('allt') || area.regions.length === 0 : area.regions.includes(id)}
              onClick={() => toggleRegion(id)}
            >
              {LANDSHLUTI_LABEL[id]}
            </button>
          ))}
        </div>
      ) : (
        <div className="radius-row">
          <button type="button" onClick={onGps}>Mín staðsetning</button>
          <button
            type="button"
            disabled={!selected}
            onClick={() => {
              if (!selected) return;
              onChange({
                ...area,
                mode: 'radius',
                centerLat: selected.lat,
                centerLon: selected.lon,
                centerLabel: selected.name,
              });
            }}
          >
            Valinn staður
          </button>
          <label className="spot-pick">
            <span className="sr">Miðja</span>
            <select
              aria-label="Velja tökustað sem miðju"
              value=""
              onChange={(event) => {
                const spot = spots.find((item) => item.id === event.target.value);
                if (!spot) return;
                onChange({
                  ...area,
                  mode: 'radius',
                  centerLat: spot.lat,
                  centerLon: spot.lon,
                  centerLabel: spot.name,
                });
              }}
            >
              <option value="">Tökustaður…</option>
              {spots.map((spot) => (
                <option key={spot.id} value={spot.id}>{spot.name}</option>
              ))}
            </select>
          </label>
          <button type="button" aria-pressed={picking} onClick={onPickMap}>Velja punkt á korti</button>
          <label className="radius-slider">
            <span>Radíus</span>
            <strong className="num">{area.radiusKm} km</strong>
            <input
              type="range"
              min={10}
              max={250}
              step={5}
              value={area.radiusKm}
              aria-label="Radíus í kílómetrum"
              onChange={(event) => onChange({ ...area, radiusKm: Number(event.target.value) })}
            />
          </label>
          {area.centerLabel && <span className="quiet-inline">{area.centerLabel}</span>}
        </div>
      )}
    </div>
  );
}
