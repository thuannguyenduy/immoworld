import type { KalkulationInput } from "./types";

/** Beispielobjekt (entspricht den Musterwerten der Immocation-Tabelle) – Basis für Tests. */
export const beispielInput: KalkulationInput = {
  kaufjahr: 2022,
  flaeche: 31,
  kaufpreis: 55000,
  nebenkosten: { makler: 0.0357, notar: 0.015, grundbuch: 0.005, grunderwerbsteuer: 0.065, sonstige: 0 },
  investitionen: [{ bezeichnung: "Küche", kosten: 2500, aktivieren: true, wertsteigerung: 4000 }],
  nettokaltmieteMonat: 31 * 11 + 45,
  umlagefaehigMonat: 90 + 9,
  hausgeldNichtUmlagefaehigMonat: 49,
  wegRuecklageMonat: 23,
  sonstigeNichtUmlagefaehigMonat: 0,
  eigeneInstandhaltungProQmJahr: 10,
  mietausfallQuote: 0.03,
  afaSatz: 0.02,
  gebaeudeanteil: 0.75,
  denkmalBasis: 0,
  kostensteigerung: 0.02,
  mietsteigerung: 0.03,
  wertsteigerung: 0.02,
  darlehen: [
    { bezeichnung: "Darlehen I", betrag: 44000, zinssatz: 0.02, tilgung: 0.02 },
    { bezeichnung: "Darlehen II", betrag: 5000, zinssatz: 0.02, tilgung: 0.08 },
    { bezeichnung: "Darlehen III", betrag: 5000, zinssatz: 0.03, tilgung: 0.05 },
    { bezeichnung: "Darlehen IV", betrag: 0, zinssatz: 0, tilgung: 0 },
  ],
  steuer: { art: "privat", grenzsteuersatz: 0.42 },
};

/** Sinnvolle Startwerte für eine neue Kalkulation der IVIMU GmbH. */
export function neueKalkulation(): KalkulationInput {
  return {
    kaufjahr: new Date().getFullYear(),
    flaeche: 0,
    kaufpreis: 0,
    nebenkosten: { makler: 0.0357, notar: 0.015, grundbuch: 0.005, grunderwerbsteuer: 0.065, sonstige: 0 },
    investitionen: [],
    nettokaltmieteMonat: 0,
    umlagefaehigMonat: 0,
    hausgeldNichtUmlagefaehigMonat: 0,
    wegRuecklageMonat: 0,
    sonstigeNichtUmlagefaehigMonat: 0,
    eigeneInstandhaltungProQmJahr: 10,
    mietausfallQuote: 0.03,
    afaSatz: 0.02,
    gebaeudeanteil: 0.75,
    denkmalBasis: 0,
    kostensteigerung: 0.02,
    mietsteigerung: 0.02,
    wertsteigerung: 0.02,
    darlehen: [{ bezeichnung: "Darlehen I", betrag: 0, zinssatz: 0.04, tilgung: 0.02 }],
    massnahmen: {},
    steuer: { art: "gmbh", koerperschaftsteuer: 0.15, soli: 0.055, gewerbesteuerHebesatz: 4, erweiterteKuerzung: true },
  };
}
