# PPG Veður

Svifvængja- og paramotorveður fyrir Ísland. Einkunnin — **PERFECT**, **GOOD**, **MARGINAL** eða **NO-GO** — er reiknuð í vafranum úr lifandi svörum, aldrei úr tilbúnum tölum.

Sama byggingin keyrir á [GitHub Pages](https://throsturfh.github.io/ppg-vedur/) og síðar undir `happyworld.is/pg` því allar eignir eru með afstæðum slóðum (`base: './'`).

## Keyrsla

```bash
npm install
npm run dev
npm run check
npm run build
npm run preview
```

## Gögn

| Heimild | Hvað | Staða í vafra |
| --- | --- | --- |
| Open-Meteo ECMWF IFS 9 km | Yfirborðsspá, sólarupprás og sólsetur | CORS opið, notað |
| Open-Meteo GFS (`gfs_seamless`) | Yfirborð og þrýstifletir | CORS opið, notað |
| Open-Meteo ICON (`icon_seamless`) | Yfirborð og þrýstifletir | CORS opið, notað. Skyggni er oft autt í svarinu og þá sýnt sem strik |
| Open-Meteo MET Norway (`/v1/metno`) | MET Nordic | Kallað á, en líkanið nær ekki yfir Ísland og svarar `No data is available for this location` |
| Open-Meteo ECMWF IFS 0.25° | Vindur í hæð | 9 km IFS-keyrslan er ekki með þrýstifleti, svo hæðarvindur kemur úr 0.25° opinni keyrslu |
| api.vedur.is | Næsta sjálfvirka stöð | CORS endurspeglar Origin. `f` / `fx` / `fg` eru sýnd eins og þau koma |
| api.met.no tafmetar | METAR og TAF fyrir BIRK, BIKF og BIVM | CORS `*`. Næsti völlur fær líka TAF |
| aviationweather.gov | METAR/TAF JSON | Engin `Access-Control-Allow-Origin`. Ekki sótt úr vafranum (það skilar aðeins CORS-villu). Beinir tenglar eru á síðunni |
| PixWeather | Stöðvar | `api.pixweather.io/v1/latest` krefst `X-API-Key`. Engin opinber CORS-leið án lykils. Tengill á [stations.pixweather.io](https://stations.pixweather.io/) |
| Windy | Vind- og radarkort | Innbyggt í glugga, miðað við hnit staðarins |
| OpenStreetMap | Staðsetningarkort | Flísar með tilvísun |

30 mínútna strobe-glugginn er sólarupprás mínus 30 mínútur og sólsetur plús 30 mínútur. Áætluð skýjabotn er `(hiti − daggarmark) × 125 m` og er merkt sem þumalputtaregla.

Kjöráttir hæðanna eru tillögur og vistast, ásamt eigin stöðum og þröskuldum, í `localStorage`.

## GitHub Pages

Workflow-ið `.github/workflows/deploy.yml` byggir `dist/` og sendir það út með `actions/configure-pages`, `actions/upload-pages-artifact` og `actions/deploy-pages` við push á `main` og með `workflow_dispatch`.

Í stillingum geymslunnar þarf **Pages → Build and deployment → Source: GitHub Actions**.
