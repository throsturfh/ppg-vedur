export function windyLink(lat: number, lon: number): string {
  const la = lat.toFixed(3);
  const lo = lon.toFixed(3);
  return `https://www.windy.com/${la}/${lo}?${la},${lo},8`;
}

export function windyEmbed(lat: number, lon: number, overlay: "wind" | "radar"): string {
  const params = new URLSearchParams({
    type: "map",
    location: "coordinates",
    metricRain: "mm",
    metricTemp: "°C",
    metricWind: "m/s",
    zoom: "8",
    overlay,
    product: "ecmwf",
    level: "surface",
    lat: lat.toFixed(3),
    lon: lon.toFixed(3),
    detailLat: lat.toFixed(3),
    detailLon: lon.toFixed(3),
    marker: "true",
    message: "true",
  });
  return `https://embed.windy.com/embed2.html?${params.toString()}`;
}

export function aviationMetarLink(icao: string): string {
  return `https://aviationweather.gov/data/metar/?ids=${icao}&hours=3`;
}

export function aviationTafLink(icao: string): string {
  return `https://aviationweather.gov/data/taf/?ids=${icao}`;
}

export function metnoMetarLink(icao: string): string {
  return `https://api.met.no/weatherapi/tafmetar/1.0/metar.txt?icao=${icao}`;
}

export function vedurStationJson(id: number): string {
  return `https://api.vedur.is/weather/observations/aws/10min/latest?station_id=${id}&parameters=basic`;
}

export const EXTERNAL = {
  vedur: "https://www.vedur.is/",
  radar: "https://www.vedur.is/vedur/athuganir/radar/",
  observations: "https://www.vedur.is/vedur/athuganir/kort/",
  metarPage: "https://www.vedur.is/vedur/flugvedur/metar/",
  tafPage: "https://www.vedur.is/vedur/flugvedur/taf/",
  flight: "https://www.vedur.is/vedur/flugvedur/",
  pixweather: "https://stations.pixweather.io/",
  pixweatherAbout: "https://pixweather.io/",
};
