export function WindArrow({ direction, size = 18 }: { direction: number | null; size?: number }) {
  if (direction == null || !Number.isFinite(direction)) {
    return <span className="muted">—</span>;
  }
  return (
    <svg
      className="arrow"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      style={{ transform: `rotate(${direction}deg)` }}
      aria-hidden="true"
    >
      <path d="M12 3.5v11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M6.5 12.5 12 20.5l5.5-8z" fill="currentColor" />
    </svg>
  );
}
