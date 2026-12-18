import { vedurMapUrl, type VedurMapKind } from '../services/vedurMaps';

export function VedurPane({ kind, spot }: { kind: VedurMapKind; spot: { lat: number; lon: number } | null }) {
  const src = vedurMapUrl(kind, spot);
  const title = kind === 'wind' ? 'Vindkort Veðurstofu Íslands' : 'Úrkomukort Veðurstofu Íslands';
  return (
    <div className="vedur-pane">
      <iframe title={title} src={src} loading="lazy" />
      <p className="outlink"><a href={src} target="_blank" rel="noreferrer">Opna á vedur.is</a></p>
    </div>
  );
}
