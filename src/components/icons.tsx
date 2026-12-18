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
