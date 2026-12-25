# Reglur Veðurglugga

Þessi skrá lýsir öllum reiknireglum, sjálfgefnum mörkum og stillingum sem forritið notar. Sumar reglur sjást ekki beint á skjánum.

Veðurgluggi er hjálpartæki. Niðurstöður eru ekki flugheimild.

## Staða

Hver klukkustund fær eina stöðu:

- `perfect` og `flyable` birtast sem **Fljúganlegt**
- `marginal` birtist sem **Á mörkunum**
- `nogo` birtist sem **Ekki fljúganlegt**
- `unknown` birtist sem **—**

Ef einhver þáttur fellur verður staðan rauð. Ef einhver þáttur er á mörkum verður staðan gul. Græn staða `perfect` krefst þess að vindur sé innan grænna marka, átt sé inni í geira, úrkoma, raki og skýjahæð standist og hviða sé þekkt og græn.

## Forsnið

Þrjú forsnið eru í boði. Notandi getur fínstillt mörkin.

| Forsnið | Grænn vindur | Gulur vindur | Græn hviða | Gul hviða | Ókyrrð | Áttarvik |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Byrjandi / kennsla | 3,5 m/s | 5 m/s | 5,5 m/s | 7 m/s | 2 m/s | 10° |
| Flugmaður | 5 m/s | 7 m/s | 8 m/s | 11,5 m/s | 3 m/s | 20° |
| Reyndur | 6,5 m/s | 9 m/s | 10 m/s | 13 m/s | 4 m/s | 25° |

Önnur sjálfgefin mörk:

- Úrkoma: kennsla 0 mm, flugmaður 0,2 mm, reyndur 0,3 mm. Sporaúrkoma yfir `precipMarginal` (0) er gul.
- Raki: gulur yfir 88 / 93 / 94 %, rauður yfir 95 / 98 / 98 %.
- Skýjahæð: lágmark 200 / 100 / 80 m, gott bil 400 / 250 / 200 m.
- Skýjahæð er reiknuð sem `(hiti − daggarmark) × 125` metrar. Daggarmark er aðeins notað í þetta.
- Ef skýjahula er undir 20 % telst himinn heiðskír og skýjaþáttur stenst.

## Vindur eftir hæð

Jaðarlag yfir sléttlendi á norðurhveli er reiknað út frá 10 m vindi með línulegri brúun milli þessara hæða yfir jörð:

| Hæð yfir jörð | Áttarvik réttsælis | Margfeldi hraða |
| --- | ---: | ---: |
| 10 m | +0° | 1,00 |
| 100 m | +10° | 1,65 |
| 200 m | +15° | 2,00 |
| 300 m | +20° | 2,10 |
| 400 m | +22° | 2,20 |
| 500 m | +25° | 2,25 |
| 600 m | +26° | 2,30 |
| 800 m | +28° | 2,40 |
| 1.000 m | +30° | 2,50 |

Frá 10 m upp í um 250 m yfir jörð gildir taflan. Ofan 250–350 m er blandað inn í raunvind á þrýstiflötum (1000–700 hPa) þegar þeir liggja fyrir, ásamt hita til að meta stöðugleika. Ef þrýstifletir vantar helst taflan og hámarkið +30° / 2,50× yfir 1.000 m.

## Vindur, hviða og átt

- Vindur ≤ græn mörk: grænn þáttur.
- Vindur ≤ gul mörk: gulur þáttur.
- Vindur yfir gulum mörkum: rauður þáttur.
- Hviða notar sömu þrjú þrep.
- Ef munur hviðu og meðalvinds er meiri en ókyrrðarmörk verður hviðuþáttur gulur. Ef munurinn er meiri en 1,6 × ókyrrðarmörk verður hann rauður.
- Átt er borin saman við geira tökustaðar. Innan geira er grænt. Innan áttarviks utan geira er gult. Lengra úti er rautt.
- Ef staður hefur geira og átt vantar verður staðan óþekkt.

## Nálægur vindur

Á `Núna` gildir öryggisregla bæði á korti og í Fluggluggum:

- Sjálfgefið: ef fersk stöð innan 20 km mælir meira en 14 m/s verður tökustaður **Ekki fljúganlegur**.
- Notandi getur breytt radíus (5–80 km) og hámarki (6–25 m/s) í Flugmörkum.
- Stöðvar eldri en 60 mínútur eru hunsaðar.
- Sterkasta stöðin ræður. Ef vindur er jafn vinnur sú sem er nær.
- Reglan gildir aðeins fyrir núverandi klukkustund, ekki fyrir síðari spátíma.

## Rótor

Rótorviðvörun birtist þegar:

- vindur við jörð er að minnsta kosti 4 m/s
- hryggur upp í vindinn er að minnsta kosti 120 m yfir tökustað
- sýni eru tekin 0,5–6 km upp í vindinn á níu geislum, ±48° um vindátt, svo allur hryggurinn eða fjalllendið upp í vindinn sé tekið með
- hryggvindur er metinn úr jaðarlagssniðinu í hæð hryggjar

Fjallabylgjur verða marktækar þegar þvervindur á hrygg er um `≥ 8 m/s` og sterkastar við `≥ 13 m/s`, sérstaklega þegar átt er innan ~30° frá þverstefnu hryggjar. Bylgjulengd er `λ ≈ 2πU / N` og Scorer-tala `l² ≈ N²/U²`, með `N ≈ 0,012 s⁻¹` þegar hitastigull vantar.

Svæðið er þrjú mjúk, hálfgagnsæ lög hlémegin við allan hrygginn:
- rautt **Rótor** næst hryggnum þegar hryggvindur nægir í rótor
- gult **Fjallabylgjur** lengra undan eða við miðlungs hryggvind
- ljósgrænt **Vægar bylgjur** þar sem áhrifa getur gætt án hættu

Drægni fylgir hryggvindi, hæð hindrunar og bylgjulengd. Venjulegur rótor nær að minnsta kosti `1,0 × H` yfir næsta land; sterkur rótor `1,5–2,0 × H`.

## Stöðvaaldur

- Eldri en 30 mínútur: stöð er merkt gömul á korti.
- Eldri en 60 mínútur: stöð fer ekki í lifandi vindstrauma og ekki í nálægan vind.
- Tímar Veðurstofu án tímabeltis eru túlkaðir sem UTC, sem er líka íslenskur tími.

## Fluggluggar

- Sjálfgefin lengd glugga er 2 klukkustundir. Hægt er að velja 1, 2 eða 3.
- Sjálfgefið teljast aðeins tímar í dagsbirtu. Hægt er að leyfa tíma eftir sólsetur.
- Ef uppáhaldsstaðir eru valdir reiknast gluggar út frá þeim innan svæðis.
- Tilkynningar nota sama forsnið og notandinn hefur valið.

## Tökustaðir

- Innbyggðir staðir koma frá hopp.la og nokkrum skráðum stöðum.
- Aðeins innskráður notandi getur bætt við stað.
- Einkastaður vistast í `ppg_private_takeoffs` og sést aðeins eigandanum.
- Sameiginlegur staður vistast í `ppg_shared_takeoffs` með stöðuna `pending`.
- Aðeins samþykktir sameiginlegir staðir sjást öllum. Stjórnandi (Þröstur) samþykkir eða hafnar.
- Sá sem bætti stað við getur eytt honum.

## Uppáhalds og röðun

- Hægt er að stjörnumerkja tökustaði án innskráningar. Þá vistast stjörnur í vafranum.
- `Bara uppáhalds` undir Lög sýnir aðeins stjörnumerkta tökustaði á korti.
- Listinn undir korti raðast sjálfgefið með uppáhalds efst, síðan eftir stöðu. Hægt er að raða eingöngu eftir grænu, gulu og rauðu.

## Vinir og áskoranir

- Vinátta er óstefnubundin. Ekki má stofna tvær raðir fyrir sama par.
- Ef gagnstæð vinabeiðni bíður er hún samþykkt í stað þess að stofna nýja röð.
- `Taka þátt` má aðeins ýta einu sinni. Eftir það stendur `Þú ert skráður`.
- Tilkynningaborði með `challenge_id` getur boðið `Taka þátt` ef notandi er ekki þegar skráður.

## Vefmyndavélar

- Vegagerðarvélar eru áfram á veðurstöðvum.
- Aðrar opinberar vélar, svo sem skíðasvæði og Snerpa, birtast sem sér merki þegar lagið `Vefmyndavélar` er kveikt. Lagið er slökkt sjálfgefið.
- Hafnar- og sjávarútvegsvélar eru ekki teknar með.
- Mynd eða streymi hleðst aðeins þegar smellt er á merki.

## Gögn

- Spá kemur frá Open-Meteo. Tölur eru ekki áætlaðar ef líkan skilar engu.
- Athuganir koma frá Veðurstofu Íslands og PIXWeather.
- Tímabil á vindagrafi sækir `past_days` frá Open-Meteo. Ef saga er styttri birtist tiltækt tímabil.
