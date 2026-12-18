import { fmt, fmtSpeed, isNum, ktToMs, unitLabel } from "../lib/format";
import {
  EXTERNAL,
  aviationMetarLink,
  aviationTafLink,
  metnoMetarLink,
  vedurStationJson,
  windyLink,
} from "../lib/links";
import { clockOnly, dayLength, shiftClock } from "../lib/time";
import { compass } from "../lib/wind";
import type { MetarBundle, Spot, SunTimes, Unit, VedurObs, VedurReport } from "../types";

export function Briefing({
  sun,
  sunSource,
  hour,
  vedur,
  reports,
  spot,
  unit,
}: {
  sun: SunTimes | null;
  sunSource: string | null;
  hour: number;
  vedur: VedurReport | null;
  reports: MetarBundle | null;
  spot: Spot;
  unit: Unit;
}) {
  const sunrise = clockOnly(sun?.sunrise ?? null);
  const sunset = clockOnly(sun?.sunset ?? null);
  const open = shiftClock(sun?.sunrise ?? null, -30);
  const close = shiftClock(sun?.sunset ?? null, 30);
  const length = dayLength(sun?.sunrise ?? null, sun?.sunset ?? null);
  const selectedMinutes = hour * 60;
  const inside = withinWindow(sun?.sunrise ?? null, sun?.sunset ?? null, selectedMinutes);

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-head">
          <h2>Sól og strobe-gluggi</h2>
        </div>
        {sun && sunrise && sunset ? (
          <>
            <div className="stat-row">
              <Stat label="Sólarupprás" value={`${sunrise} GMT`} />
              <Stat label="Sólsetur" value={`${sunset} GMT`} />
              <Stat label="Dagsbirta" value={length ?? "—"} />
            </div>
            <p>
              30 mín fluggluggi með strobe: <strong>{open}</strong> til <strong>{close}</strong>.
              {inside == null ? "" : inside ? " Valin klukkustund er innan gluggans." : " Valin klukkustund er utan gluggans — athugaðu reglur áður en flogið er."}
            </p>
            <p className="muted">
              Tímar koma frá Open-Meteo{sunSource ? ` (${sunSource})` : ""}. 30 mínúturnar eru lagðar við þá tíma, ekki sérstök mæling.
            </p>
          </>
        ) : (
          <p>Sólarupprás og sólsetur vantar í svarinu fyrir þennan dag.</p>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Athugun Veðurstofunnar</h2>
          {vedur?.status === "ok" && <span className="status ok">Lifandi</span>}
          {vedur?.status === "error" && <span className="status bad">Náðist ekki</span>}
          {vedur?.status === "empty" && <span className="status warn">Engin stöð</span>}
        </div>
        {!vedur && <p>Sæki athugun…</p>}
        {vedur && vedur.status !== "ok" && <p>{vedur.message}</p>}
        {vedur?.status === "ok" && vedur.station && (
          <>
            <p>
              Næsta sjálfvirka stöð er <strong>{vedur.station.name}</strong> ({vedur.station.id}),{" "}
              {fmt(vedur.station.distanceKm, 1)} km frá staðnum
              {isNum(vedur.station.elevation) ? `, hæð stöðvar ${fmt(vedur.station.elevation, 0)} m` : ""}. Þetta er ekki vindmæling á brautinni sjálfri.
            </p>
            <ObsTable title="Nýjustu 10 mínútur" obs={vedur.tenMin} unit={unit} />
            <ObsTable title="Klukkustundargildi" obs={vedur.hour} unit={unit} />
            <p className="link-row">
              <a href={vedurStationJson(vedur.station.id)} target="_blank" rel="noreferrer">
                JSON-svar stöðvarinnar
              </a>
              <a href={EXTERNAL.observations} target="_blank" rel="noreferrer">
                Athuganakort vedur.is
              </a>
            </p>
          </>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>METAR og TAF</h2>
        </div>
        <p className="muted">{reports?.aviationWeather.message}</p>
        {!reports && <p>Sæki flugveður…</p>}
        <div className="airport-list">
          {reports?.airports.map((airport) => (
            <article key={airport.icao} className={airport.nearest ? "airport nearest" : "airport"}>
              <header>
                <h3>
                  {airport.icao} · {airport.name}
                </h3>
                <span>{fmt(airport.distanceKm, 0)} km{airport.nearest ? " · næstur" : ""}</span>
              </header>
              {airport.metar.status === "ok" && airport.metar.parsed ? (
                <MetarBody parsed={airport.metar.parsed} unit={unit} />
              ) : (
                <p className="status bad">METAR: {airport.metar.message ?? "vantar"}</p>
              )}
              {airport.taf.status === "ok" && airport.taf.raw && (
                <p className="raw">
                  <span>TAF</span>
                  {airport.taf.raw}
                </p>
              )}
              {airport.taf.status === "error" && <p className="status bad">TAF: {airport.taf.message}</p>}
              <p className="link-row">
                <a href={aviationMetarLink(airport.icao)} target="_blank" rel="noreferrer">
                  AviationWeather METAR
                </a>
                <a href={aviationTafLink(airport.icao)} target="_blank" rel="noreferrer">
                  AviationWeather TAF
                </a>
                <a href={metnoMetarLink(airport.icao)} target="_blank" rel="noreferrer">
                  MET Norway texti
                </a>
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Opna fyrir {spot.lat.toFixed(3)}, {spot.lon.toFixed(3)}</h2>
        </div>
        <p className="link-row">
          <a href={windyLink(spot.lat, spot.lon)} target="_blank" rel="noreferrer">
            Windy
          </a>
          <a href={EXTERNAL.vedur} target="_blank" rel="noreferrer">
            vedur.is
          </a>
          <a href={EXTERNAL.radar} target="_blank" rel="noreferrer">
            Radar vedur.is
          </a>
          <a href={EXTERNAL.flight} target="_blank" rel="noreferrer">
            Flugveður vedur.is
          </a>
          <a href={EXTERNAL.metarPage} target="_blank" rel="noreferrer">
            METAR á vedur.is
          </a>
          <a href={EXTERNAL.tafPage} target="_blank" rel="noreferrer">
            TAF á vedur.is
          </a>
          <a href={EXTERNAL.pixweather} target="_blank" rel="noreferrer">
            PixWeather stöðvar
          </a>
        </p>
        <p className="muted">
          Windy opnast á hnitum staðarins. Radar og athuganir vedur.is eru ekki með hnit í vefslóð. PixWeather
          birtir opinbera stöðvakortið á stations.pixweather.io. Gagna-API þeirra (`api.pixweather.io/v1/latest`)
          krefst API-lykils og er ekki opið úr vafra án hans, svo engar PixWeather-tölur eru sýndar hér.
        </p>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function ObsTable({ title, obs, unit }: { title: string; obs: VedurObs | null; unit: Unit }) {
  if (!obs) return <p className="muted">{title}: ekkert svar.</p>;
  const rows = [
    ["Tími", obs.time?.replace("T", " ") ?? "—"],
    ["Meðalvindur f", isNum(obs.f) ? `${fmtSpeed(obs.f, unit)} ${unitLabel(unit)}` : "—"],
    ["Mesti vindur fx", isNum(obs.fx) ? `${fmtSpeed(obs.fx, unit)} ${unitLabel(unit)}` : "—"],
    ["Mesta hviða fg", isNum(obs.fg) ? `${fmtSpeed(obs.fg, unit)} ${unitLabel(unit)}` : "—"],
    ["Átt d", isNum(obs.d) ? `${fmt(obs.d, 0)}° ${obs.dTxt ?? compass(obs.d)}` : "—"],
    ["Hiti t", isNum(obs.t) ? `${fmt(obs.t, 1)} °C` : "—"],
    ["Raki rh", isNum(obs.rh) ? `${fmt(obs.rh, 0)}%` : "—"],
    ["Daggarmark td", isNum(obs.td) ? `${fmt(obs.td, 1)} °C` : "—"],
    ["Úrkoma r", isNum(obs.r) ? `${fmt(obs.r, 1)} mm` : "—"],
    ["Þrýstingur p", isNum(obs.p) ? `${fmt(obs.p, 1)} hPa` : "—"],
  ];
  return (
    <div>
      <h3 className="subhead">{title}</h3>
      <dl className="obs-grid">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function MetarBody({ parsed, unit }: { parsed: import("../types").MetarParsed; unit: Unit }) {
  const windMs = isNum(parsed.windKt) ? ktToMs(parsed.windKt) : null;
  const gustMs = isNum(parsed.gustKt) ? ktToMs(parsed.gustKt) : null;
  return (
    <>
      <p className="raw">
        <span>METAR</span>
        {parsed.raw}
      </p>
      <dl className="obs-grid">
        <div>
          <dt>Vindur í texta</dt>
          <dd>
            {parsed.windDir == null ? "—" : parsed.windDir === "VRB" ? "VRB" : `${parsed.windDir}° ${compass(parsed.windDir)}`}
            {isNum(parsed.windKt) ? ` ${parsed.windKt} kt` : ""}
            {isNum(parsed.gustKt) ? ` hviða ${parsed.gustKt} kt` : ""}
          </dd>
        </div>
        <div>
          <dt>Umreiknað</dt>
          <dd>
            {unit === "ms"
              ? `${fmtSpeed(windMs, "ms")} m/s${isNum(gustMs) ? `, hviða ${fmtSpeed(gustMs, "ms")} m/s` : ""}`
              : `${fmt(parsed.windKt, 0)} kt`}
          </dd>
        </div>
        <div>
          <dt>Skyggni</dt>
          <dd>{parsed.cavok ? "CAVOK" : parsed.visibility ?? "—"}</dd>
        </div>
        <div>
          <dt>Hiti / daggarmark</dt>
          <dd>
            {fmt(parsed.tempC, 0)} / {fmt(parsed.dewC, 0)} °C
          </dd>
        </div>
        <div>
          <dt>QNH</dt>
          <dd>{isNum(parsed.qnh) ? `${parsed.qnh} hPa` : "—"}</dd>
        </div>
      </dl>
    </>
  );
}

function withinWindow(sunrise: string | null, sunset: string | null, minuteOfDay: number): boolean | null {
  const start = minutesOf(sunrise);
  const end = minutesOf(sunset);
  if (start == null || end == null) return null;
  const from = start - 30;
  const to = end + 30;
  return minuteOfDay >= from && minuteOfDay <= to;
}

function minutesOf(iso: string | null): number | null {
  const clock = clockOnly(iso);
  if (!clock) return null;
  const [h, m] = clock.split(":").map(Number);
  return h * 60 + m;
}
