# HS26 After-Exam Party – Organisations-Plattform

Modulare Web-App zur Organisation der After-Exam Party nach den Prüfungen.
Im ersten Schritt dient die Seite zur **Terminfindung in KW 6–8 (8.–28. Februar 2027)** mit den Optionen **«Passt mir gut»** und **«Wenn es nicht anders geht»**.

## Features (Schritt 1: Terminfindung)

- **KW 6, KW 7 & KW 8 (Mo 8. Feb – So 28. Feb 2027)** als zusammenhängender Kalender
- **Stift-im-Kalender-Auswahl** (Klicken oder Ziehen mit Maus/Finger):
  - **Passt mir gut** (Grüner Stift, 2 Punkte)
  - **Wenn es nicht anders geht** (Gelber Stift, 1 Punkt)
  - **Radiergummi** / unmarkiert = Geht nicht
- **Live-Datenbank-Statusanzeige** im Header (zeigt direkt an, ob Upstash Redis verbunden ist)
- **Live-Favoriten-Ranking** (umschaltbar zwischen gewichteter Passung und maximaler Personenzahl, inkl. aufklappbarer Teilnehmerliste)
- **Übersichts-Matrix** (Doodle-Ansicht mit allen Stimmen, Kommentaren, Bearbeiten- & Lösch-Funktion)
- **Schnellauswahl** («Alle Fr & Sa», «Ganze KW 6/7/8») und automatische Wiedererkennung des eigenen Eintrags
- **Upstash Redis** (atomare Hash-Speicherung pro Eintrag – keine Konflikte bei gleichzeitigen Abstimmungen)

## Modulare Architektur (für spätere Erweiterungen)

Die Plattform ist bewusst modular aufgebaut, sodass weitere Bausteine sauber ergänzt werden können:

```text
src/
├── config/
│   └── event.ts                 # Zentrale Event-Konfiguration (Titel, Daten, später fixes Datum/Ort)
├── lib/storage/                 # Abstraktion für Upstash Redis + lokaler Datei-Fallback im Dev-Modus
├── modules/
│   ├── registry.ts              # Zentrale Modul-Registrierung (aktiv vs. geplant)
│   ├── termin/                  # Schritt 1: Terminfindung (aktiv)
│   ├── teilnahme/               # Schritt 2 (geplant): Wer kommt wann?
│   ├── fahrgemeinschaften/      # Schritt 3 (geplant): Fahrgemeinschaften
│   └── mitbringliste/           # Schritt 4 (geplant): Wer bringt was mit?
└── app/api/modules/
    └── termin/route.ts          # REST-API pro Modul
```

Alle Module nutzen denselben `StorageAdapter` (`src/lib/storage/`) mit getrennten Redis-Namespaces (`hs26sep:<modul>:<ressource>`).

## Deployment auf Vercel mit Upstash Redis

1. Repository auf Vercel importieren.
2. Im Vercel-Projekt unter **Storage** deine **Upstash Redis**-Datenbank verbinden.
3. Vercel setzt automatisch `UPSTASH_REDIS_REST_URL` und `UPSTASH_REDIS_REST_TOKEN` (auch `KV_REST_API_URL` / `KV_REST_API_TOKEN` werden automatisch erkannt).
4. Deploy auslösen – fertig!

## Lokal starten

```bash
npm install
npm run dev
```

Ohne gesetzte `.env.local` nutzt die App lokal automatisch einen JSON-Datei-Fallback unter `.local-data/store.json`. Um lokal direkt gegen Upstash zu testen, `.env.example` nach `.env.local` kopieren und die Upstash-Zugangsdaten eintragen.
