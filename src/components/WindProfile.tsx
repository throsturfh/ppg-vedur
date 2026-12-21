import { useState } from 'react';
import { compassIs } from '../lib/direction';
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
  const [picked, setPicked] = useState<number | null>(null);
  const row = picked != null ? rows?.[picked] ?? null : null;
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
            ariaLabel="Vindur eftir hæð"
            selectedIndex={picked}
            onPointClick={(hit) => setPicked(hit.index)}
            xTicks={speedTicks(maxSpeed)}
            yTicks={[0, 300, 600, 1000, 1500, 2000].map((value) => ({ value, label: `${formatM(value)} m` }))}
            series={[{
              id: 'wind',
              color: '#38BDF8',
              points: rows.map((item) => ({ x: item.speed ?? 0, y: item.altitudeM })),
            }]}
          />
          {row && (
            <p className="chart-readout num" role="status">
              {row.altitudeM === 0 ? '0 m' : `${formatM(row.altitudeM)} m`}
              {' · '}
              {formatMs(row.speed)} m/s
              {row.direction != null && (
                <>
                  {' · '}
                  <WindArrow deg={row.direction} size={13} />
                  {' '}
                  {compassIs(row.direction)} {Math.round(row.direction)}°
                </>
              )}
              {row.belowSite ? ' · neðan staðar' : ''}
            </p>
          )}
        </>
      )}
    </section>
  );
}
