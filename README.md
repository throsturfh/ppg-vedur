# PPG Veður

Flugskilyrði fyrir svifvæng og PPG á Íslandi. Vikan, tökustaðir og veðurstöðvar á einum skjá.

## Keyrsla

```bash
npm install
npm test
npm run build
npm run dev
```

`base` er `./` svo sama byggð virkar á GitHub Pages og undir `/pg`.

## Gögn

- Spá: [Open-Meteo](https://open-meteo.com/) (ECMWF, GFS, ICON til samanburðar). Tölur eru aldrei áætlaðar þegar líkanið skilar engu.
- Athuganir: [Veðurstofa Íslands](https://api.vedur.is/weather/).
- Vind- og úrkomukort: [vedur.is/kort](https://www.vedur.is/kort/).
- Tökustaðir: [hopp.la/ice](https://hopp.la/ice/) ásamt eigin stöðum í `localStorage`.
- Kort: © OpenStreetMap, SRTM, © OpenTopoMap (CC-BY-SA).

Vegagerðin (`gagnaveita.vegagerdin.is`) skilar JSON en sendir ekki `Access-Control-Allow-Origin`, svo vafrinn les það ekki. Veðurstofan ber margar sömu stöðvar. PixWeather (`https://api.pixweather.io/v1/latest`, haus `X-API-Key`) er sótt aðeins þegar `VITE_PIXWEATHER_KEY` er sett.
