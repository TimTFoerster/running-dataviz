# Meine kleine Olympiade

In der ersten Jahreshälfte 2026 habe ich für einen Halbmarathon trainiert, die meisten Läufe im Münchner Olympiapark. Dabei habe ich fast immer Musik gehört. Diese Datenvisualisierung untersucht, ob und wie die Musik meine Läufe beeinflusst hat: Pace, Puls und Schrittfrequenz im Vergleich zu Songs, Genres und Audio-Features.

Gebaut mit [SvelteKit](https://svelte.dev) und [D3](https://d3js.org).

## Daten und APIs

- **Laufdaten:** eigene Aufzeichnungen mit einer Garmin Fenix 5x (GPS, Pace, Puls, Schrittfrequenz)
- **Hörverlauf und Cover:** [Spotify](https://www.spotify.com)
- **Genres:** [MusicBrainz](https://musicbrainz.org) API
- **Audio-Features** (z. B. BPM, Energie, Tanzbarkeit): [ReccoBeats](https://reccobeats.com) API
- **Hörproben:** 30-Sekunden-Vorschauen von [Apple Music](https://music.apple.com), abgerufen über die [iTunes Search API](https://performance-partners.apple.com/search-api)
- **Karte:** Kartendaten © [OpenStreetMap-Mitwirkende](https://www.openstreetmap.org/copyright)

## Design

- Farben und Gestaltung inspiriert von Otl Aichers Erscheinungsbild für die Olympischen Spiele 1972 in München
- Piktogramm „Läufer“ von Otl Aicher
- Icons: [Material Symbols](https://fonts.google.com/icons) von Google
- Icon „Tanzen“ von [Icons8](https://icons8.com)

## Entwicklung

```sh
npm install
npm run dev      # Entwicklungsserver
npm run build    # statischer Build
```

Hörproben neu abrufen: `python3 scripts/build_previews.py` (fragt nur Songs ohne Hörprobe ab, `--all` für alle).

## Hinweise KI-Nutzung

Für die Implementierung wurde Google Gemini, Github Copilot und Claude Code benutzt. Alle Inhalte wurden von mir geprüft.