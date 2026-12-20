# Veðurgluggi

Flugskilyrði fyrir svifvæng og PPG á Íslandi. Kortið, tökustaðir, veðurstöðvar, vefmyndavélar, PIXWeather, flugbók og lifandi vindstraumar á einum skjá.

## Keyrsla

```bash
npm install
npm test
npm run build
npm run dev
```

`base` er `./` svo sama byggð virkar á GitHub Pages og undir `/pg`.

## Gögn

- Spá: [Open-Meteo](https://open-meteo.com/). Tölur eru aldrei áætlaðar þegar líkanið skilar engu. ECMWF, GFS og ICON eru aðeins notuð til að sýna `Óvissa í spá` þegar líkön greinir á.
- Athuganir: [Veðurstofa Íslands](https://api.vedur.is/weather/).
- PIXWeather: 19 íslenskar stöðvar úr opinberu snapshoti á `pixweather-data`. Vafrinn sækir `https://raw.githubusercontent.com/throsturfh/ppg-vedur/pixweather-data/pixweather.json`. GitHub Actions endurnýjar skrána á 10 mínútna fresti með `PIXWEATHER_API_KEY` í leyndarmáli — lykillinn fer aldrei í vafrann eða í repo.
- Vefmyndavélar: staðfestar JPEG-myndir frá [Vegagerðinni](https://www.vegagerdin.is/vgdata/vefmyndavelar/) á völdum veðurstöðvum, auk PIXWeather-myndavéla.
- Vindspá: [vedur.is/kort](https://www.vedur.is/kort/) í innfelldum glugga, án tengils sem opnar nýjan flipa. Lifandi vindstraumar á `Athugun & TO` eru reiknaðir úr sjálfvirkum stöðvum Veðurstofunnar og PIXWeather þegar tímasleðinn er á `Núna`. Þegar sleðinn er færður áfram sýna straumarnir, stöðvamerkingar og vindspá í sprettigluggum 10 m vindspá Open-Meteo á neti yfir Ísland. Mælingar og myndavélar eru merktar sem mælingar. Straumarnir eru litaðir eftir vindhraða með litakvarða vedur.is.
- Tökustaðir: [hopp.la/ice](https://hopp.la/ice/) ásamt sameiginlegum flugstöðum í Supabase. Allir sjá staðina; aðeins þeir sem hafa skráð sig inn geta bætt við, og aðeins sá sem bætti stað við getur eytt honum.
- Notendur: innskráning með netfangi og lykilorði í gegnum Supabase. Án innskráningar vistast flognir staðir, PIXWeather-uppáhöld og flugbók í `localStorage`. Ef `ppg_*` töflur vantar birtist íslensk ábending og appið helst nothæft.
- Gagnagrunnur: keyrðu `supabase/migrations/20261219_ppg_vedurgluggi_v10_schema.sql` í Supabase SQL editor ef töflurnar eru ekki þegar til. Keyrðu síðan `supabase/migrations/20261219_ppg_vedurgluggi_v11_flight_visibility.sql` svo hvert flug geti verið Opið eða Lokað og RLS feli lokuð flug. Keyrðu síðan `supabase/migrations/20261220_ppg_vedurgluggi_v12_shared_takeoffs.sql` svo flugstaðir sem notendur bæta við vistist sameiginlega. Keyrðu að lokum `supabase/migrations/20261220_ppg_vedurgluggi_v14_challenge_labels.sql` svo áskoranir sýni staðanöfn en ekki innri auðkenni.
- Syride og Flightlog.org: ekkert opinbert API. Tengdu notandanafn, opnaðu prófílinn, og flyttu inn IGC/CSV/KML. Síðan biður aldrei um lykilorð þessara þjónusta.
- Kort: © OpenStreetMap, SRTM, © OpenTopoMap (CC-BY-SA). Í Nótt er sama kort dökkt með síu á `.leaflet-tile-pane`.

Vegagerðin (`gagnaveita.vegagerdin.is`) skilar JSON en sendir ekki `Access-Control-Allow-Origin`, svo vafrinn les það ekki. JPEG-myndir vefmyndavéla hlaðast hins vegar beint í `<img>`. Veðurstofan ber margar sömu stöðvar. PIXWeather-gögn og myndir: [pixweather.io](https://pixweather.io).
