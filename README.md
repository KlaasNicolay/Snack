# Snack

Elk uur een movement snack. Een kleine web-app die aftelt naar je volgende
beweegmoment, een korte oefening voorstelt en bijhoudt hoe vaak je het deed.

Geen account, geen server, geen build-stap. Alles staat in je eigen browser.

## Wat het doet

- **Vandaag** – een poster in de kleur van je volgende snack met een grote
  aftelklok, en daaronder je dag als rij blokken, één per tijdvak.
- **De snack zelf** – schermvullend, met uitleg, een timer (met wisselsignaal
  voor links/rechts) of een teller voor herhalingen.
- **Voortgang** – je reeks, een weekgrafiek, records en je laatste snacks.
- **Snacks** – de theorie in één minuut en de hele bibliotheek (25 oefeningen).
- **Ritme** – van/tot, om de hoeveel tijd, welke dagen, dagdoel, niveau,
  meldingen, geluid en licht/donker.

## De theorie

De opzet volgt wat Andrew Huberman vertelt over *exercise snacks*, een idee dat
hij toeschrijft aan Andy Galpin. Er zijn twee soorten:

1. **Hart** – cardiovasculair, heel kort en vlot: 100 jumping jacks, een trap op
   zo snel als veilig kan.
2. **Kracht** – spieruithouding, één tot twee minuten volhouden: wall sit, plank,
   zoveel push-ups of sit-ups als je netjes kunt.

Je doet ze zonder warming-up, dus veilig gaat voor snel.

Twee dingen zijn een keuze van deze app en komen niet van Huberman of Galpin:

- **Het uurritme.** Huberman heeft het over één of een paar snacks per week,
  wanneer het uitkomt. Elk uur bewegen is hier toegevoegd om lang zitten te
  doorbreken.
- **De soort Soepel** (losmaken). Die hoort niet bij hun twee soorten.

Snack is niet verbonden aan Huberman Lab, Andy Galpin of Strength Side en geeft
geen medisch advies.

## Draaien

```bash
npm start
```

Open daarna <http://localhost:4173>. Er zijn geen dependencies; `npm start`
start alleen een minimale statische server (`dev-server.mjs`). Elke andere
statische server werkt ook.

```bash
npm test
```

De tests dekken het rooster, de reeks, de agenda-export en de bibliotheek.

## Online zetten

Snack draait op <https://snack.klaasnicolay.nl>. Dat domein hangt aan de
Cloudflare Worker `snack`, die bij elke push naar deze repository opnieuw
uitrolt. `wrangler.jsonc` vertelt Cloudflare dat de map een statische site is;
`.assetsignore` houdt tests en ontwikkelbestanden buiten de site.

De map werkt ook op elke andere statische host, zoals GitHub Pages of Netlify.
Alle paden zijn relatief, dus een submap werkt ook. Voor installeren op je
beginscherm en voor meldingen is https nodig.

## Herinneringen: wat wel en niet kan

Een web-app kan zichzelf niet wekken als hij helemaal gesloten is. Meldingen
komen daarom alleen zolang Snack open staat of op de achtergrond draait. Wil je
ze altijd, gebruik dan **Ritme → Zet in agenda (.ics)**: je agenda-app geeft dan
bij elk tijdvak een melding, ook als Snack dicht is. Importeer het bestand bij
voorkeur in een aparte agenda, dan haal je het later in één keer weer weg.

Op de iPhone werken meldingen alleen als je Snack eerst op je beginscherm zet.

## Opbouw

| Bestand | Inhoud |
| --- | --- |
| `index.html` | De pagina en de tabbalk |
| `css/styles.css` | Alle vormgeving, licht en donker |
| `js/schedule.js` | Rooster, tijdvakken, reeks (puur, getest) |
| `js/exercises.js` | De bibliotheek, doseringen en het voorstel |
| `js/ics.js` | Agenda-export |
| `js/partje.js` | Partje, de sporter met een sinaasappelpartje als hoofd, en wat het zegt |
| `js/app.js` | Schermen, timer, meldingen, opslag |
| `sw.js` | Offline gebruik en klikken op meldingen |

Wie bestanden wijzigt die in `sw.js` onder `SHELL` staan, hoogt daar `VERSION`
op, zodat geïnstalleerde apps de nieuwe versie ophalen.

## Lettertypen

Bricolage Grotesque en Covered By Your Grace (het handschrift), beide onder de
SIL Open Font License 1.1 (zie de `OFL-*.txt`-bestanden in `fonts/`).
