import { vedurMapUrl } from '../services/vedurMaps';

export function VedurPane({ spot }: { spot: { lat: number; lon: number } | null }) {
  const src = vedurMapUrl('wind', spot);
  return (
    <div className="vedur-pane">
      <iframe title="Vindkort Veðurstofu Íslands" src={src} loading="lazy" />
    </div>
  );
}
