import type { Theme } from '../lib/theme';
import { vedurMapUrl } from '../services/vedurMaps';

export function VedurPane({ spot, theme }: { spot: { lat: number; lon: number } | null; theme: Theme }) {
  const src = vedurMapUrl('wind', spot);
  return (
    <div className={`vedur-pane${theme === 'nott' ? ' night' : ''}`}>
      <iframe title="Vindspá Veðurstofu Íslands" src={src} loading="lazy" />
    </div>
  );
}
