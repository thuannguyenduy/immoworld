# IVIMU Immobilien-Cockpit

Interne Web-App der IVIMU GmbH für **Ankaufsprüfung** und **Bestandsverwaltung** von Wohn-, Gewerbe- und gemischt genutzten Immobilien.

## Funktionen

| Bereich | Inhalt |
|---|---|
| **Übersicht** | Portfolio-Kennzahlen (Kaltmiete, Cashflow, Kapitaldienst, Restschuld, Wert, LTV, DSCR, Leerstand, offene Mieten) und eine Liste mit Handlungsbedarf (Zinsbindung läuft ab, DSCR < 1,2, LTV > 80 %, Leerstand, auslaufende Verträge) |
| **Objekte** | Stammdaten, Einheiten (Wohnen / Gewerbe / Stellplatz), Mietverträge (Fest-, Index- und Staffelmiete, Gewerbe mit USt), Darlehen, Grundschulden (Abt. III), laufende Kosten (umlagefähig / nicht umlagefähig), Sanierung, Prüfung der 15 %-Grenze |
| **Mieteingänge** | Soll/Ist je Monat und Mietvertrag, Zahlungen buchen, Rückstände |
| **Finanzierung** | alle Darlehen nach Ablauf der Zinsbindung, Restschuld heute und bei Ablauf, Zinsänderungsrisiko, frei valutierende Grundschulden, Beleihungsreserve |
| **Sanierung** | Projekte mit Budget/Ist, Rechnungen je Gewerk, Erhaltungs- vs. Herstellungsaufwand, offene Rechnungen |
| **Ankaufsprüfung** | Rentabilitätsrechner nach dem Immocation-Kalkulationsmodell (Cockpit, Cashflow/Steuern, Wert/AfA/Darlehen, MFH-Einheiten, Szenarien, Break-Even, 50-Jahres-Verlauf), ergänzt um **GmbH-Besteuerung**, Anschlussfinanzierung und 15 %-Prüfung. Gekaufte Objekte lassen sich mit einem Klick in den Bestand übernehmen. |

Der Rechenkern (`src/lib/calc/engine.ts`) wird mit Tests gegen die Referenzwerte der Excel-Vorlage geprüft (`src/lib/calc/engine.test.ts`).
Die Excel-Datei selbst ist ein lizenziertes Produkt und wird **nicht** ins Repository eingecheckt (`.gitignore`).

## Lokal starten

Voraussetzung: Node.js 22 oder neuer.

```bash
npm install
npm run benutzer -- "Vorname Nachname" name@ivimu.de "sicheres-passwort"
npm run dev
```

Danach <http://localhost:3000> öffnen. Ohne `DATABASE_URL` läuft eine eingebettete PostgreSQL-Datenbank (PGlite) im Ordner `.data/`.

Fiktive Demodaten zum Ausprobieren (nur lokal): `npm run demo`

## Betrieb (Produktion)

1. PostgreSQL-Datenbank in der EU anlegen (z. B. Supabase oder Neon, Region Frankfurt).
2. Umgebungsvariable `DATABASE_URL=postgres://…` setzen. Die Tabellen werden beim ersten Start automatisch angelegt (Migrationen in `drizzle/`).
3. Für jede Person einen Zugang anlegen: `DATABASE_URL=… npm run benutzer -- "Name" email "Passwort"`
4. Deployen, z. B. auf Vercel (Region `fra1`) oder auf einem eigenen Server mit `npm run build && npm start`.
5. Nur über HTTPS betreiben (das Sitzungs-Cookie ist in Produktion `secure`).

## Entwicklung

```bash
npm test              # Rechenkern & Kennzahlen
npm run lint
npm run build
npm run db:generate   # nach Änderungen an src/db/schema.ts
```

Technik: Next.js 16 (App Router, Server Actions), TypeScript, Tailwind CSS, Drizzle ORM, PostgreSQL/PGlite, Recharts, Vitest.

> Keine Steuer- oder Rechtsberatung. Insbesondere die erweiterte Gewerbesteuerkürzung, die 15 %-Grenze und die Behandlung von Gewerbemieten mit Umsatzsteuer mit dem Steuerberater abstimmen.
