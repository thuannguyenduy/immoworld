/**
 * Formular-Definitionen für die Stammdaten. Werden für Formulare (Client) und
 * für das Speichern (Server) gemeinsam verwendet.
 */

export type FeldTyp = "text" | "textarea" | "zahl" | "geld" | "prozent" | "datum" | "auswahl" | "checkbox";

export interface Feld {
  name: string;
  label: string;
  typ: FeldTyp;
  pflicht?: boolean;
  optionen?: { wert: string; label: string }[];
  hinweis?: string;
  breit?: boolean;
  /** Wert, wenn das Feld leer bleibt */
  standard?: number;
}

export const ENTITAETEN = {
  objekt: {
    label: "Objekt",
    felder: [
      { name: "name", label: "Bezeichnung", typ: "text", pflicht: true },
      { name: "kuerzel", label: "Kürzel", typ: "text" },
      {
        name: "typ",
        label: "Objektart",
        typ: "auswahl",
        optionen: [
          { wert: "MFH", label: "Mehrfamilienhaus" },
          { wert: "WGH", label: "Wohn- und Geschäftshaus" },
          { wert: "Gewerbe", label: "Gewerbeobjekt" },
          { wert: "ETW", label: "Eigentumswohnung(en)" },
          { wert: "EFH", label: "Ein-/Zweifamilienhaus" },
          { wert: "Sonstiges", label: "Sonstiges" },
        ],
      },
      { name: "strasse", label: "Straße", typ: "text" },
      { name: "plz", label: "PLZ", typ: "text" },
      { name: "ort", label: "Ort", typ: "text" },
      { name: "baujahr", label: "Baujahr", typ: "zahl" },
      { name: "grundstuecksflaeche", label: "Grundstück (m²)", typ: "zahl" },
      { name: "kaufdatum", label: "Kaufdatum (Übergang)", typ: "datum" },
      { name: "kaufpreis", label: "Kaufpreis", typ: "geld" },
      { name: "kaufnebenkosten", label: "Kaufnebenkosten", typ: "geld" },
      { name: "gebaeudeanteil", label: "Gebäudeanteil", typ: "prozent", hinweis: "Anteil Gebäude am Kaufpreis, z. B. 75" },
      { name: "afaSatz", label: "AfA-Satz", typ: "prozent", hinweis: "2 % (Altbau ab 1925), 2,5 % (vor 1925), 3 % (ab 2023)" },
      { name: "verkehrswert", label: "Aktueller Verkehrswert", typ: "geld" },
      { name: "verkehrswertStichtag", label: "Wert per", typ: "datum" },
      { name: "verwaltung", label: "Hausverwaltung", typ: "text" },
      {
        name: "status",
        label: "Status",
        typ: "auswahl",
        optionen: [
          { wert: "bestand", label: "Im Bestand" },
          { wert: "sanierung", label: "In Sanierung" },
          { wert: "verkauft", label: "Verkauft" },
        ],
      },
      { name: "notizen", label: "Notizen", typ: "textarea", breit: true },
    ],
  },
  einheit: {
    label: "Einheit",
    felder: [
      { name: "bezeichnung", label: "Bezeichnung", typ: "text", pflicht: true, hinweis: "z. B. WE 01, Laden EG" },
      {
        name: "art",
        label: "Nutzungsart",
        typ: "auswahl",
        optionen: [
          { wert: "wohnen", label: "Wohnen" },
          { wert: "gewerbe", label: "Gewerbe" },
          { wert: "stellplatz", label: "Stellplatz/Garage" },
          { wert: "sonstiges", label: "Sonstiges" },
        ],
      },
      { name: "lage", label: "Lage", typ: "text", hinweis: "z. B. 2. OG links" },
      { name: "flaeche", label: "Fläche (m²)", typ: "zahl" },
      { name: "zimmer", label: "Zimmer", typ: "zahl" },
      { name: "zielmiete", label: "Zielmiete kalt / Monat", typ: "geld", hinweis: "Marktmiete, für Leerstand" },
      { name: "notizen", label: "Notizen", typ: "textarea", breit: true },
    ],
  },
  mietvertrag: {
    label: "Mietvertrag",
    felder: [
      { name: "mieter", label: "Mieter", typ: "text", pflicht: true },
      { name: "kontakt", label: "Kontakt", typ: "text" },
      { name: "beginn", label: "Mietbeginn", typ: "datum", pflicht: true },
      { name: "ende", label: "Mietende", typ: "datum", hinweis: "leer = unbefristet" },
      { name: "kaltmiete", label: "Kaltmiete / Monat (netto)", typ: "geld", pflicht: true },
      { name: "nebenkosten", label: "NK-Vorauszahlung / Monat", typ: "geld", standard: 0 },
      { name: "umsatzsteuer", label: "zzgl. 19 % USt (Gewerbe, Option § 9 UStG)", typ: "checkbox" },
      { name: "kaution", label: "Kaution", typ: "geld" },
      {
        name: "mietart",
        label: "Mietart",
        typ: "auswahl",
        optionen: [
          { wert: "fest", label: "Festmiete" },
          { wert: "index", label: "Indexmiete" },
          { wert: "staffel", label: "Staffelmiete" },
        ],
      },
      { name: "notizen", label: "Notizen", typ: "textarea", breit: true },
    ],
  },
  darlehen: {
    label: "Darlehen",
    felder: [
      { name: "bank", label: "Bank", typ: "text", pflicht: true },
      { name: "darlehensnummer", label: "Darlehensnummer", typ: "text" },
      { name: "ursprungsbetrag", label: "Darlehensbetrag", typ: "geld", pflicht: true },
      { name: "auszahlung", label: "Auszahlung", typ: "datum" },
      { name: "zinssatz", label: "Sollzins p. a.", typ: "prozent", pflicht: true },
      { name: "anfTilgung", label: "Anfängliche Tilgung", typ: "prozent" },
      { name: "rateMonat", label: "Rate / Monat", typ: "geld", pflicht: true },
      { name: "zinsbindungBis", label: "Zinsbindung bis", typ: "datum" },
      { name: "restschuld", label: "Restschuld lt. Bank", typ: "geld", pflicht: true },
      { name: "restschuldStichtag", label: "Restschuld per", typ: "datum", pflicht: true },
      { name: "notizen", label: "Notizen", typ: "textarea", breit: true },
    ],
  },
  grundschuld: {
    label: "Grundschuld",
    felder: [
      { name: "glaeubiger", label: "Gläubiger", typ: "text", pflicht: true },
      { name: "betrag", label: "Betrag", typ: "geld", pflicht: true },
      { name: "rang", label: "Rang (Abt. III lfd. Nr.)", typ: "zahl" },
      { name: "eingetragenAm", label: "Eingetragen am", typ: "datum" },
      { name: "notizen", label: "Notizen", typ: "textarea", breit: true },
    ],
  },
  kosten: {
    label: "Laufende Kosten",
    felder: [
      {
        name: "kategorie",
        label: "Kategorie",
        typ: "auswahl",
        optionen: [
          { wert: "hausverwaltung", label: "Hausverwaltung / SEV" },
          { wert: "hausgeld", label: "Hausgeld (WEG)" },
          { wert: "grundsteuer", label: "Grundsteuer" },
          { wert: "versicherung", label: "Versicherung" },
          { wert: "instandhaltung", label: "Instandhaltung / Wartung" },
          { wert: "energie", label: "Energie / Allgemeinstrom" },
          { wert: "sonstiges", label: "Sonstiges" },
        ],
      },
      { name: "bezeichnung", label: "Bezeichnung", typ: "text", pflicht: true },
      { name: "betrag", label: "Betrag", typ: "geld", pflicht: true },
      {
        name: "intervall",
        label: "Intervall",
        typ: "auswahl",
        optionen: [
          { wert: "monatlich", label: "monatlich" },
          { wert: "quartalsweise", label: "quartalsweise" },
          { wert: "jaehrlich", label: "jährlich" },
        ],
      },
      { name: "umlagefaehig", label: "auf Mieter umlagefähig", typ: "checkbox" },
    ],
  },
  sanierung: {
    label: "Sanierungsprojekt",
    felder: [
      { name: "titel", label: "Titel", typ: "text", pflicht: true },
      {
        name: "status",
        label: "Status",
        typ: "auswahl",
        optionen: [
          { wert: "geplant", label: "geplant" },
          { wert: "laufend", label: "laufend" },
          { wert: "abgeschlossen", label: "abgeschlossen" },
        ],
      },
      { name: "budget", label: "Budget", typ: "geld", standard: 0 },
      { name: "beginn", label: "Beginn", typ: "datum" },
      { name: "ende", label: "Ende", typ: "datum" },
      { name: "notizen", label: "Notizen", typ: "textarea", breit: true },
    ],
  },
  sanierungsposten: {
    label: "Kostenposition",
    felder: [
      {
        name: "gewerk",
        label: "Gewerk",
        typ: "auswahl",
        optionen: [
          "Fassade / Gebäudehülle",
          "Dach",
          "Keller",
          "Heizung",
          "Elektrik",
          "Fenster / Türen",
          "Boden / Fliesen",
          "Trockenbau",
          "Maler",
          "Sanitär",
          "Küche",
          "Balkone",
          "Planung / Gutachten",
          "Sonstiges",
        ].map((g) => ({ wert: g, label: g })),
      },
      { name: "firma", label: "Firma", typ: "text" },
      { name: "betrag", label: "Betrag (brutto)", typ: "geld", pflicht: true },
      { name: "datum", label: "Rechnungsdatum", typ: "datum" },
      {
        name: "steuerlich",
        label: "Steuerlich",
        typ: "auswahl",
        optionen: [
          { wert: "erhaltung", label: "Erhaltungsaufwand (sofort)" },
          { wert: "herstellung", label: "Herstellungskosten (aktivieren)" },
        ],
      },
      { name: "bezahlt", label: "bezahlt", typ: "checkbox" },
    ],
  },
} satisfies Record<string, { label: string; felder: Feld[] }>;

export type EntitaetName = keyof typeof ENTITAETEN;
