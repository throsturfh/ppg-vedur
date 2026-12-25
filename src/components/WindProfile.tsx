import { useState } from 'react';
import { compassLabel } from '../lib/direction';
import { useI18n } from '../lib/i18n';
import { formatM, formatMs } from '../lib/format';
import type { ProfileRow, Shear } from '../lib/profile';
import { LineChart, speedTicks } from './LineChart';
import { WindArrow } from './icons';

export function WindProfile({
  rows,
  shear,
  loading,
  failed,
  upperAir = false,
}: {
  rows: ProfileRow[] | null;
  shear: Shear | null;
  loading: boolean;
  failed: boolean;
  upperAir?: boolean;
}) {
  const { t, lang } = useI18n();
  const maxSpeed = Math.max(1, ...(rows ?? []).map((row) => row.speed ?? 0));
  const [picked, setPicked] = useState<number | null>(null);
  const row = picked != null ? rows?.[picked] ?? null : null;
  return (
    <section className="profile">
      <header>
        <h3>{t('windByHeight')}</h3>
        {shear?.active && shear.delta != null && (
          <p className="shear">{t('shear')} · +{formatMs(shear.delta)} m/s</p>
        )}
      </header>
      {rows && <p className="quiet-inline">{upperAir ? t('realUpperAir') : t('tableFallback')}</p>}
      {loading && <p className="quiet">{t('fetchingUpperWind')}</p>}
      {failed && !loading && <p className="quiet">{t('upperWindMissing')}</p>}
      {rows && (
        <>
          <LineChart
            height={260}
            xLabel="m/s"
            yLabel={t('height')}
            ariaLabel={t('windByHeight')}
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
                  {compassLabel(row.direction, lang)} {Math.round(row.direction)}°
                </>
              )}
              {row.belowSite ? ` · ${t('belowSite')}` : ''}
            </p>
          )}
        </>
      )}
    </section>
  );
}
