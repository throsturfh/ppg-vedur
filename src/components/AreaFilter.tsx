import { useEffect, useRef } from 'react';
import { LANDSHLUTAR, LANDSHLUTI_LABEL, areaPillLabel, type AreaFilter, type Landshluti } from '../lib/regions';

export function AreaFilterControl({
  area,
  open,
  picking,
  onToggle,
  onClose,
  onChange,
  onPickMap,
  onGps,
}: {
  area: AreaFilter;
  open: boolean;
  picking: boolean;
  onToggle: () => void;
  onClose: () => void;
  onChange: (next: AreaFilter) => void;
  onPickMap: () => void;
  onGps: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) onClose();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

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
    <div className="area-control" ref={root}>
      <button type="button" className="pill area-pill" aria-expanded={open} aria-haspopup="dialog" onClick={onToggle}>
        {areaPillLabel(area)}
      </button>
      {open && (
        <div className="area-pop" role="dialog" aria-label="Svæði">
          <div className="seg" role="tablist" aria-label="Svæðisval">
            <button
              type="button"
              role="tab"
              aria-selected={area.mode === 'landshlutar'}
              onClick={() => onChange({ ...area, mode: 'landshlutar' })}
            >
              Landshlutar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={area.mode === 'radius'}
              onClick={() => onChange({ ...area, mode: 'radius' })}
            >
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
            <div className="radius-sheet">
              <div className="radius-row">
                <button type="button" className="pill" onClick={onGps}>Mín staðsetning</button>
                <button type="button" className="pill" aria-pressed={picking} onClick={onPickMap}>Velja á korti</button>
              </div>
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
                  onChange={(event) => onChange({ ...area, mode: 'radius', radiusKm: Number(event.target.value) })}
                />
              </label>
              {area.centerLabel && <p className="quiet-inline">{area.centerLabel}</p>}
              {picking && <p className="quiet-inline">Smelltu eða dragðu miðju á kortinu.</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
