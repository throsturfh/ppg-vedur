import { compassIs } from '../lib/direction';
import { formatM, formatMs } from '../lib/format';
import { rowInShear, type ProfileRow, type Shear } from '../lib/profile';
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
        <p>0–2.000 m · reiknað úr líkanhæðum</p>
        {shear?.active && shear.delta != null && (
          <p className="shear">Vindur eykst með hæð · +{formatMs(shear.delta)} m/s</p>
        )}
      </header>
      {loading && <p className="quiet">Sæki hæðarvind…</p>}
      {failed && !loading && <p className="quiet">Hæðarvindur vantar.</p>}
      {rows && (
        <div className="profile-scroll">
          <table>
            <thead>
              <tr>
                <th>Hæð</th>
                <th>m/s</th>
                <th>Átt</th>
                <th>Vindur</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const up = shear ? rowInShear(row, shear) : false;
                return (
                  <tr key={row.altitudeM} className={up ? 'up' : row.belowSite ? 'below' : undefined}>
                    <th className="num">{row.altitudeM === 0 ? '0 m' : `${formatM(row.altitudeM)} m`}</th>
                    <td className="num">{formatMs(row.speed)}</td>
                    <td className="dir-cell">
                      {row.direction != null && <WindArrow deg={row.direction} />}
                      <span className="num">{row.direction != null ? `${compassIs(row.direction)} ${Math.round(row.direction)}°` : '—'}</span>
                    </td>
                    <td>
                      <span className="track" title={row.detail}>
                        {row.speed != null && <span className="fill" style={{ width: `${(row.speed / maxSpeed) * 100}%` }} />}
                      </span>
                      <span className="src">{row.detail}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="quiet">Ör bendir undan vindi. Neðan staðar er vindur líkansins í þeirri hæð, ekki við lendingu.</p>
    </section>
  );
}
