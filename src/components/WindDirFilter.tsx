import { useEffect, useRef } from 'react';
import { WIND_DIR_FILTERS, windDirPillLabel, type WindDirFilter as WindDirValue } from '../lib/windDirFilter';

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
        <div className="dir-pop" role="listbox" aria-label="Vindátt">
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
