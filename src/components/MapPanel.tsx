import { useEffect, useMemo, useState } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { windyEmbed, windyLink } from "../lib/links";

type Tab = "map" | "wind" | "radar";

const pin = L.divIcon({
  className: "pin",
  html: "<i></i>",
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

export function MapPanel({ lat, lon, name }: { lat: number; lon: number; name: string }) {
  const [tab, setTab] = useState<Tab>("map");
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Kort</h2>
        <div className="seg" role="group" aria-label="Kortasýn">
          <button type="button" aria-pressed={tab === "map"} onClick={() => setTab("map")}>
            Staður
          </button>
          <button type="button" aria-pressed={tab === "wind"} onClick={() => setTab("wind")}>
            Windy
          </button>
          <button type="button" aria-pressed={tab === "radar"} onClick={() => setTab("radar")}>
            Radar
          </button>
        </div>
      </div>
      {tab === "map" ? (
        <div className="map-frame">
          <MapContainer center={[lat, lon]} zoom={11} scrollWheelZoom>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <FlyTo lat={lat} lon={lon} />
            <Marker position={[lat, lon]} icon={pin}>
              <Popup>
                {name}
                <br />
                {lat.toFixed(3)}, {lon.toFixed(3)}
              </Popup>
            </Marker>
          </MapContainer>
        </div>
      ) : (
        <iframe
          className="windy-frame"
          title={tab === "radar" ? "Windy radar" : "Windy vindkort"}
          src={windyEmbed(lat, lon, tab === "radar" ? "radar" : "wind")}
        />
      )}
      <p className="link-row">
        <a href={windyLink(lat, lon)} target="_blank" rel="noreferrer">
          Opna Windy í nýjum glugga
        </a>
      </p>
    </section>
  );
}

function FlyTo({ lat, lon }: { lat: number; lon: number }) {
  const map = useMap();
  const position = useMemo(() => [lat, lon] as [number, number], [lat, lon]);
  useEffect(() => {
    map.setView(position, map.getZoom());
  }, [map, position]);
  return null;
}
