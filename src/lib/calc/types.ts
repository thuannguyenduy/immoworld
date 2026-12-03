/**
 * Eingabe- und Ergebnistypen der Rentabilitätsrechnung.
 *
 * Alle Prozentwerte als Dezimalzahl (0.02 = 2 %). Alle Monatswerte in € pro Monat,
 * alle Jahreswerte in € pro Jahr. Kosten in den Zeitreihen sind negativ.
 */

export type Steuermodus =
  | {
      /** Privatperson: pauschal mit dem persönlichen Grenzsteuersatz. */
      art: "privat";
      grenzsteuersatz: number;
    }
  | {
      /** Kapitalgesellschaft (GmbH). */
      art: "gmbh";
      /** Körperschaftsteuer, i. d. R. 0.15 */
      koerperschaftsteuer: number;
      /** Solidaritätszuschlag auf die KSt, i. d. R. 0.055 */
      soli: number;
      /** Gewerbesteuer-Hebesatz der Gemeinde, z. B. 4.0 für 400 % */
      gewerbesteuerHebesatz: number;
      /** Erweiterte Kürzung nach § 9 Nr. 1 S. 2 GewStG (rein vermögensverwaltend) */
      erweiterteKuerzung: boolean;
    };

export interface Investition {
  bezeichnung: string;
  /** Kosten in € (anfängliche Investition, z. B. Küche) */
  kosten: number;
  /** true: wird der AfA-Basis zugeschlagen */
  aktivieren: boolean;
  /** Erhöhung des Immobilienwerts durch die Maßnahme in € */
  wertsteigerung: number;
}

export interface DarlehenInput {
  bezeichnung: string;
  betrag: number;
  zinssatz: number;
  /** anfängliche Tilgung p. a. */
  tilgung: number;
  /** Ende der Zinsbindung (Jahr), nur informativ für Warnungen */
  zinsbindungBis?: number | null;
  /** Zinssatz der Anschlussfinanzierung ab dem Jahr nach Ende der Zinsbindung */
  anschlusszins?: number | null;
  /** Anfängliche Tilgung der Anschlussfinanzierung (Standard: ursprüngliche Tilgung) */
  anschlusstilgung?: number | null;
  /** Neuer Zinssatz ab Jahr X (z. B. Anschlussfinanzierung) */
  zinsaenderungen?: Record<number, number>;
  /** Neue Soll-Tilgung in € p. a. ab Jahr X */
  neueSollTilgung?: Record<number, number>;
  /** Einmalige Sondertilgung in € im Jahr X */
  sondertilgungen?: Record<number, number>;
}

export interface KalkulationEinheit {
  bezeichnung: string;
  art: "wohnen" | "gewerbe" | "stellplatz" | "sonstiges";
  flaeche: number;
  nettokaltmiete: number;
}

export interface KalkulationInput {
  kaufjahr: number;
  /** Wohn-/Nutzfläche gesamt in m² */
  flaeche: number;
  kaufpreis: number;

  nebenkosten: {
    makler: number;
    notar: number;
    grundbuch: number;
    grunderwerbsteuer: number;
    sonstige: number;
  };

  investitionen: Investition[];

  /** Nettokaltmiete gesamt pro Monat (Wohnen + Gewerbe + Stellplätze + Sonstiges) */
  nettokaltmieteMonat: number;

  /** Umlagefähige Kosten pro Monat (Hausgeld umlagef. Teil, Grundsteuer, Sonstiges) */
  umlagefaehigMonat: number;

  /** Nicht umlagefähiger Teil des Hausgelds pro Monat (inkl. WEG-Rücklage) */
  hausgeldNichtUmlagefaehigMonat: number;
  /** davon WEG-Instandhaltungsrücklage pro Monat (nur für Empfehlung) */
  wegRuecklageMonat: number;
  /** Sonstige nicht umlagefähige Kosten pro Monat (z. B. Verwaltung, Versicherung) */
  sonstigeNichtUmlagefaehigMonat: number;

  /** Eigene Instandhaltungsrücklage in € pro m² und Jahr */
  eigeneInstandhaltungProQmJahr: number;
  /** Kalkulatorischer Mietausfall in % der Warmmiete */
  mietausfallQuote: number;

  afaSatz: number;
  /** Anteil Gebäude am Kaufpreis (Rest = Grund und Boden) */
  gebaeudeanteil: number;
  /** Basis für Denkmal-AfA (§ 7i EStG); 9 % für 8 Jahre, 7 % für 4 Jahre */
  denkmalBasis: number;

  kostensteigerung: number;
  mietsteigerung: number;
  wertsteigerung: number;

  darlehen: DarlehenInput[];

  /** Geplante Investitionsmaßnahmen (Erhaltungsaufwand) in € je Jahr */
  massnahmen?: Record<number, number>;

  steuer: Steuermodus;

  /** Optionale Aufstellung der Einheiten (wie MFH-Kalkulator); Summe ergibt Miete und Fläche */
  einheiten?: KalkulationEinheit[];

  /** Betrachtungszeitraum in Jahren (Excel: 50) */
  jahre?: number;
}

export interface DarlehenJahr {
  jahr: number;
  zinssatz: number;
  restschuldBeginn: number;
  zinsen: number;
  tilgung: number;
  sondertilgung: number;
  annuitaet: number;
  restschuldEnde: number;
}

export interface Jahreswerte {
  jahr: number;
  /** Monatswerte */
  nettokaltmiete: number;
  umlagefaehig: number;
  warmmiete: number;
  bewirtschaftungOhneRuecklagen: number;
  eigeneInstandhaltung: number;
  mietausfall: number;
  massnahmen: number;
  bewirtschaftungSumme: number;
  zinsen: number;
  tilgung: number;
  cashflowOperativ: number;
  afa: number;
  zuVersteuern: number;
  steuern: number;
  cashflowNachSteuern: number;
  /** Jahreswerte */
  kumulierterCashflow: number;
  kumulierterCashflowInklEK: number;
  wertBeginn: number;
  wertEnde: number;
  restschuldBeginn: number;
  restschuldEnde: number;
  afaJahr: number;
  zinsenJahr: number;
  tilgungJahr: number;
}

export interface KalkulationErgebnis {
  input: KalkulationInput;
  nebenkostenSumme: number;
  nebenkostenQuote: number;
  investitionenSumme: number;
  gesamtinvestition: number;
  darlehenSumme: number;
  eigenkapital: number;
  zinssatzGewichtet: number | null;
  tilgungGewichtet: number | null;
  kapitaldienstMonat: number;
  afaBasis: number;
  steuersatz: number;
  /** 15 %-Grenze anschaffungsnahe Herstellungskosten (brutto) */
  grenze15Prozent: number;
  /** Summe Maßnahmen in den ersten 3 Jahren */
  massnahmenErste3Jahre: number;
  grenze15Ueberschritten: boolean;
  empfohleneInstandhaltungProQmJahr: number;
  nichtUmlagefaehigMonat: number;
  nichtUmlagefaehigQuote: number;

  heute: {
    nettokaltmieteJahr: number;
    bruttomietrendite: number;
    kaufpreisfaktor: number;
    nettomietrendite: number;
    warmmiete: number;
    bewirtschaftung: number;
    zinsen: number;
    tilgung: number;
    cashflowOperativ: number;
    steuern: number;
    cashflowNachSteuern: number;
    zuVersteuern: number;
    afa: number;
    vermoegenszuwachsJahr: number;
    vermoegenszuwachsOhneWertsteigerung: number;
    eigenkapitalrendite: number | null;
    eigenkapitalrenditeOhneWertsteigerung: number | null;
  };

  jahre: Jahreswerte[];
  darlehen: { bezeichnung: string; jahre: DarlehenJahr[]; volltilgungJahr: number | null }[];

  breakEven: {
    cashflowNachSteuernPositiv: number | null;
    kumulierterCashflowPositiv: number | null;
    kumulierterCashflowInklEKPositiv: number | null;
  };
}

export interface Zukunftskennzahlen {
  jahr: number;
  jahreNachKauf: number;
  nettokaltmieteJahr: number;
  nettokaltmieteProQm: number;
  wert: number;
  wertProQm: number;
  warmmiete: number;
  bewirtschaftung: number;
  zinsen: number;
  tilgung: number;
  cashflowOperativ: number;
  steuern: number;
  cashflowNachSteuern: number;
  restschuld: number;
  kumulierterCashflow: number;
  vermoegenszuwachs: number;
  beleihungsreserve: number;
  kontostand: number;
  /** Monatliche Zinsen, bei denen der Cashflow nach Steuern 0 wäre */
  zinsenFuerCashflowNull: number;
  zinssatzFuerCashflowNull: number | null;
}
