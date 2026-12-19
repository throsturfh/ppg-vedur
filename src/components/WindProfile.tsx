import { formatM, formatMs } from '../lib/format';
import { rowInShear, type ProfileRow, type Shear } from '../lib/profile';
import { windTone } from '../lib/rating';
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
        <div className="profile-bars">
          {rows.map((row) => {
            const up = shear ? rowInShear(row, shear) : false;
            const tone = windTone(row.speed);
            const height = row.speed == null ? 18 : Math.max(18, Math.round((row.speed / maxSpeed) * 72));
            return (
              <div
                key={row.altitudeM}
                className={`profile-step s-${tone}${up ? ' up' : ''}${row.belowSite ? ' below' : ''}`}
                title={row.detail}
              >
                <span className="alt num">{row.altitudeM === 0 ? '0 m' : `${formatM(row.altitudeM)} m`}</span>
                <span className="bar-track">
                  <span className="bar" style={{ height: `${height}px` }} />
                </span>
                <strong className="num">{formatMs(row.speed)}</strong>
                <span className="dir">
                  {row.direction != null ? <WindArrow deg={row.direction} size={13} /> : '—'}
                </span>
                {row.belowSite && <span className="below-note">neðan staðar</span>}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
