import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CHART_PERIODS, periodLabel, type ChartPeriod } from '../lib/chartPeriod';
import { periodMenuOpensUp } from '../lib/periodMenu';
import { useI18n } from '../lib/i18n';

export function PeriodSelect({
  value,
  onChange,
}: {
  value: ChartPeriod;
  onChange: (next: ChartPeriod) => void;
}) {
  const { t, lang } = useI18n();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [box, setBox] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!open) return;
    const update = () => setBox(buttonRef.current?.getBoundingClientRect() ?? null);
    update();
    const close = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (buttonRef.current?.contains(target)) return;
      if (target instanceof Element && target.closest('.period-select-menu')) return;
      setOpen(false);
    };
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    document.addEventListener('mousedown', close);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
      document.removeEventListener('mousedown', close);
    };
  }, [open]);

  const openUp = Boolean(box && periodMenuOpensUp(box, window.innerHeight));
  const menu = open && box && typeof document !== 'undefined'
    ? createPortal(
      <ul
        className="period-select-menu"
        role="listbox"
        aria-label={t('period')}
        style={{
          position: 'fixed',
          top: openUp ? 'auto' : box.bottom + 6,
          bottom: openUp ? window.innerHeight - box.top + 6 : 'auto',
          right: Math.max(8, window.innerWidth - box.right),
          left: 'auto',
        }}
      >
        {CHART_PERIODS.map((item) => {
          const selected = item.id === value;
          return (
            <li key={item.id}>
              <button
                type="button"
                role="option"
                aria-selected={selected}
                className={selected ? 'on' : undefined}
                onClick={() => {
                  onChange(item.id);
                  setOpen(false);
                }}
              >
                <span>{periodLabel(item.id, lang)}</span>
                {selected && <span aria-hidden="true">✓</span>}
              </button>
            </li>
          );
        })}
      </ul>,
      document.body,
    )
    : null;

  return (
    <div className="period-select">
      <button
        ref={buttonRef}
        type="button"
        className="period-select-btn"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((current) => !current)}
      >
        {periodLabel(value, lang)}
        <span aria-hidden="true">{open ? '▴' : '▾'}</span>
      </button>
      {menu}
    </div>
  );
}
