import { formatM, formatMs } from '../lib/format';
import type { ProfileRow, Shear } from '../lib/profile';
import { LineChart, speedTicks } from './LineChart';
import { WindArrow } from './icons';

export function WindProfile({
  rows,
  shear,
  loading,
  failed,
}: {
  rows: ProfileRow[] | null;
  shear: Shear | null;
  loading: boolean;
  failed: boolean;
}) {
  const maxSpeed = Math.max(1, ...(rows ?? []).map((row) => row.speed ?? 0));
  return (
    <section className="profile">
      <header>
        <h3>Vindur eftir hæð</h3>
        {shear?.active && shear.delta != null && (
          <p className="shear">Vindur eykst með hæð · +{formatMs(shear.delta)} m/s</p>
        )}
      </header>
      {loading && <p className="quiet">Sæki hæðarvind…</p>}
      {failed && !loading && <p className="quiet">Hæðarvindur vantar.</p>}
      {rows && (
        <>
          <LineChart
            height={260}
            xLabel="m/s"
            yLabel="Hæð"
            xTicks={speedTicks(maxSpeed)}
            yTicks={[0, 300, 600, 1000, 1500, 2000].map((value) => ({ value, label: `${formatM(value)} m` }))}
            series={[{
              id: 'wind',
              color: '#38BDF8',
              points: rows.map((row) => ({ x: row.speed ?? 0, y: row.altitudeM })),
            }]}
          />
          <ul className="profile-legend">
            {rows.map((row) => (
              <li key={row.altitudeM} className={row.belowSite ? 'below' : undefined} title={row.detail}>
                <span className="num">{row.altitudeM === 0 ? '0 m' : `${formatM(row.altitudeM)} m`}</span>
                <strong className="num">{formatMs(row.speed)} m/s</strong>
                {row.direction != null ? <WindArrow deg={row.direction} size={13} /> : <span>—</span>}
                {row.belowSite && <span className="below-note">neðan staðar</span>}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
