import { useMemo, useState } from 'react';
import type { Theme } from '../lib/theme';
import { useOverlayDismiss, useOverlayHistory } from '../lib/useOverlay';
import { haversineKm } from '../lib/regions';
import type { HourSlot } from '../lib/hours';
import type { Sector, StationObservation, Takeoff } from '../types';
import { useI18n } from '../lib/i18n';
import { DialogBar } from './DialogBar';
import { ModalBackdrop } from './ModalBackdrop';
import { HolfuyStationRow } from './PixReadings';
import { PixStationDetail } from './PixStationDetail';

export function PixWeatherView({
  stations,
  favorites,
  theme,
  takeoffs = [],
  initialStationId = null,
  day,
  hour,
  slots,
  sliderIndex,
  viewingNow,
  onSlot,
  onToggleFavorite,
  onClose,
}: {
  stations: StationObservation[];
  favorites: string[];
  theme: Theme;
  takeoffs?: Takeoff[];
  initialStationId?: string | null;
  day: string;
  hour: number;
  slots: HourSlot[];
  sliderIndex: number;
  viewingNow: boolean;
  onSlot: (index: number) => void;
  onToggleFavorite: (id: string) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const pix = useMemo(
    () => stations.filter((station) => station.kind === 'pixweather' || station.id.startsWith('pix-')),
    [stations],
  );
  const [onlyFav, setOnlyFav] = useState(favorites.length > 0);
  const [selectedId, setSelectedId] = useState<string | null>(initialStationId);
  const visible = onlyFav ? pix.filter((station) => favorites.includes(station.id) || favorites.includes(station.shortName ?? '')) : pix;
  const selected = pix.find((station) => station.id === selectedId) ?? null;
  useOverlayDismiss(true, () => {
    if (selectedId) {
      setSelectedId(null);
      return;
    }
    onClose();
  }, 'pixweather');
  useOverlayHistory(Boolean(selectedId), () => setSelectedId(null), 'pixweather-station');

  return (
    <ModalBackdrop className="modal pix-view-modal" onClose={onClose}>
      <div className="sheet pix-view-sheet" role="dialog" aria-modal="true" aria-labelledby="pix-view-title" onClick={(event) => event.stopPropagation()}>
        <DialogBar
          title={selected ? selected.name : t('pixweather')}
          titleId="pix-view-title"
          onClose={onClose}
          onBack={selected ? () => setSelectedId(null) : undefined}
        />
        {!selected && (
        <div className="pix-view-toolbar">
          <button type="button" className={`pill${onlyFav ? ' on' : ''}`} aria-pressed={onlyFav} onClick={() => setOnlyFav(true)}>
            {t('onlyFavorites')}
          </button>
          <button type="button" className={`pill${!onlyFav ? ' on' : ''}`} aria-pressed={!onlyFav} onClick={() => setOnlyFav(false)}>
            {t('seeAll')}
          </button>
          <p className="quiet-inline">{visible.length === 1 ? `1 ${t('station')}` : `${visible.length} ${t('stations')}`}</p>
        </div>
        )}
        {!selected ? (
          <ul className="holfuy-list pix-station-list">
            {visible.map((station) => {
              const fav = favorites.includes(station.id) || favorites.includes(station.shortName ?? '');
              return (
                <li key={station.id} className="holfuy-station">
                  <button
                    type="button"
                    className="star"
                    aria-pressed={fav}
                    aria-label={fav ? `${t('unstar')} ${station.name}` : `${t('star')} ${station.name}`}
                    onClick={() => onToggleFavorite(station.id)}
                  >
                    {fav ? '★' : '☆'}
                  </button>
                  <HolfuyStationRow station={station} sectors={nearestTakeoffSectors(station, takeoffs)} night={theme === 'nott'} onPick={() => setSelectedId(station.id)} />
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="pix-station-detail">
            <PixStationDetail
              station={selected}
              theme={theme}
              sectors={nearestTakeoffSectors(selected, takeoffs)}
              viewingNow={viewingNow}
              day={day}
              hour={hour}
              slots={slots}
              sliderIndex={sliderIndex}
              onSlot={onSlot}
            />
          </div>
        )}
        {!pix.length && (
          <p className="quiet">{t('pixUnavailable')}</p>
        )}
      </div>
    </ModalBackdrop>
  );
}

function nearestTakeoffSectors(station: StationObservation, takeoffs: Takeoff[]): Sector[] {
  let best: { km: number; sectors: Sector[] } | null = null;
  for (const takeoff of takeoffs) {
    if (!takeoff.sectors.length) continue;
    const km = haversineKm(station.lat, station.lon, takeoff.lat, takeoff.lon);
    if (km > 25) continue;
    if (!best || km < best.km) best = { km, sectors: takeoff.sectors };
  }
  return best?.sectors ?? [];
}
