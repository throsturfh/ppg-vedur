export function WindArrow({ deg, size = 14 }: { deg: number; size?: number }) {
  return (
    <svg
      className="arrow"
      viewBox="0 0 16 16"
      width={size}
      height={size}
      aria-hidden="true"
      style={{ transform: `rotate(${deg}deg)` }}
    >
      <path d="M8 14.6 4.7 7.6h2.2V1.4h2.2v6.2h2.2L8 14.6Z" fill="currentColor" />
    </svg>
  );
}

export function Star({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path
        d="M8 1.5 9.8 6h4.7L10.7 8.8l1.6 4.7L8 10.8 3.7 13.5 5.3 8.8 1.5 6h4.7L8 1.5Z"
        fill={on ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

export function Sun() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <circle cx="12" cy="12" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M12 3.2v1.8M12 19v1.8M3.2 12h1.8M19 12h1.8M5.6 5.6l1.3 1.3M17.1 17.1l1.3 1.3M18.4 5.6l-1.3 1.3M6.9 17.1l-1.3 1.3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Moon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        d="M15.2 4.4A7.6 7.6 0 1 0 19.6 15 6.1 6.1 0 0 1 15.2 4.4Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Gear() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <path
        d="M12 15.5A3.5 3.5 0 1 0 12 8.5a3.5 3.5 0 0 0 0 7Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="M19.4 13.5v-3l-2.05-.34a5.9 5.9 0 0 0-.5-1.2l1.22-1.68-2.12-2.12-1.68 1.22a5.9 5.9 0 0 0-1.2-.5L12.5 3.5h-3l-.34 2.05a5.9 5.9 0 0 0-1.2.5L6.28 4.83 4.16 6.95l1.22 1.68a5.9 5.9 0 0 0-.5 1.2L2.83 10.5v3l2.05.34c.12.42.29.82.5 1.2l-1.22 1.68 2.12 2.12 1.68-1.22c.38.21.78.38 1.2.5l.34 2.05h3l.34-2.05c.42-.12.82-.29 1.2-.5l1.68 1.22 2.12-2.12-1.22-1.68c.21-.38.38-.78.5-1.2L19.4 13.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}
