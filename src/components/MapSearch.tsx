import { useEffect, useRef, useState } from 'react';
import { searchPlaces, type SearchHit } from '../lib/search';
import type { StationObservation, Takeoff } from '../types';

export function MapSearch({
  takeoffs,
  stations,
  onPick,
}: {
  takeoffs: Takeoff[];
  stations: StationObservation[];
  onPick: (hit: SearchHit) => void;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const hits = searchPlaces(query, takeoffs, stations);

  useEffect(() => {
    if (!open) return;
    const onDoc = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function choose(hit: SearchHit) {
    onPick(hit);
    setQuery(hit.name);
    setOpen(false);
  }

  return (
    <div className="map-search" ref={root}>
      <input
        type="search"
        value={query}
        placeholder="Leita að tökustað eða stöð…"
        aria-label="Leita að tökustað eða stöð"
        autoComplete="off"
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
      />
      {open && query.trim() && (
        <ul className="map-search-hits" role="listbox" aria-label="Leitarniðurstöður">
          {!hits.length && <li className="quiet">Ekkert fannst.</li>}
          {hits.map((hit) => (
            <li key={`${hit.kind}:${hit.id}`}>
              <button type="button" role="option" onClick={() => choose(hit)}>
                <span>{hit.name}</span>
                <span className="quiet-inline">{hit.detail}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
