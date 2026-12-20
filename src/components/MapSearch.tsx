import { useEffect, useRef, useState } from 'react';
import { searchPlaces, type SearchHit } from '../lib/search';
import { useOverlayDismiss } from '../lib/useOverlay';
import type { StationObservation, Takeoff } from '../types';
import { DialogBar } from './DialogBar';

export function MapSearch({
  takeoffs,
  stations,
  onPick,
  onOpen,
  dismissToken = 0,
}: {
  takeoffs: Takeoff[];
  stations: StationObservation[];
  onPick: (hit: SearchHit) => void;
  onOpen?: () => void;
  dismissToken?: number;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const hits = searchPlaces(query, takeoffs, stations);
  const resultsOpen = open && Boolean(query.trim());
  useOverlayDismiss(resultsOpen, () => setOpen(false), 'map-search');

  useEffect(() => {
    setOpen(false);
  }, [dismissToken]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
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
          onOpen?.();
        }}
        onFocus={() => {
          setOpen(true);
          onOpen?.();
        }}
      />
      {resultsOpen && (
        <div className="map-search-hits">
          <DialogBar title="Leit" onClose={() => setOpen(false)} />
          <ul role="listbox" aria-label="Leitarniðurstöður">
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
        </div>
      )}
    </div>
  );
}
