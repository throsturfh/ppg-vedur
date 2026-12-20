import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { WIND_DIR_FILTERS, windDirPillLabel, type WindDirFilter as WindDirValue } from '../lib/windDirFilter';
import { useOverlayDismiss } from '../lib/useOverlay';
import { DialogBar } from './DialogBar';

export function WindDirFilter({
  value,
  open,
  onToggle,
  onClose,
  onChange,
}: {
  value: WindDirValue;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  onChange: (next: WindDirValue) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);

  useLayoutEffect(() => {
    if (!open) {
      setShift(0);
      return;
    }
    const node = pop.current;
    if (!node) return;
    const box = node.getBoundingClientRect();
    const pad = 12;
    let next = 0;
    if (box.left < pad) next = pad - box.left;
    if (box.right + next > window.innerWidth - pad) next -= box.right + next - (window.innerWidth - pad);
    setShift(next);
  }, [open, value]);

  useOverlayDismiss(open, onClose, 'wind-dir');

  useEffect(() => {
    if (!open) return;
    const onDoc = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) onClose();
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open, onClose]);

  return (
    <div className="dir-filter" ref={root}>
      <button
        type="button"
        className="pill"
        aria-pressed={value !== 'all'}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={onToggle}
      >
        {windDirPillLabel(value)}
      </button>
      {open && (
        <div className="dir-pop" role="listbox" aria-label="Vindátt" ref={pop} style={{ transform: `translateX(${shift}px)` }}>
          <div className="dir-pop-head">
            <DialogBar title="Vindátt" onClose={onClose} />
          </div>
          <button
            type="button"
            role="option"
            aria-selected={value === 'all'}
            aria-pressed={value === 'all'}
            onClick={() => { onChange('all'); onClose(); }}
          >
            Allar
          </button>
          {WIND_DIR_FILTERS.map((dir) => (
            <button
              key={dir}
              type="button"
              role="option"
              aria-selected={value === dir}
              aria-pressed={value === dir}
              onClick={() => { onChange(dir); onClose(); }}
            >
              {dir}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
