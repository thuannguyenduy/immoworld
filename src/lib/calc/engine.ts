import type {
  DarlehenInput,
  DarlehenJahr,
  Jahreswerte,
  KalkulationErgebnis,
  KalkulationInput,
  Steuermodus,
  Zukunftskennzahlen,
} from "./types";

/** Denkmal-AfA nach § 7i EStG: 8 Jahre 9 %, danach 4 Jahre 7 %. */
const DENKMAL_SAETZE = [0.09, 0.09, 0.09, 0.09, 0.09, 0.09, 0.09, 0.09, 0.07, 0.07, 0.07, 0.07];

/** Gewerbesteuer-Messzahl (§ 11 Abs. 2 GewStG) */
const GEWST_MESSZAHL = 0.035;

/**
 * Effektiver Ertragsteuersatz.
 * GmbH: KSt × (1 + Soli) + (ohne erweiterte Kürzung) Messzahl × Hebesatz.
 */
export function effektiverSteuersatz(steuer: Steuermodus): number {
  if (steuer.art === "privat") return steuer.grenzsteuersatz;
  const kst = steuer.koerperschaftsteuer * (1 + steuer.soli);
  const gewst = steuer.erweiterteKuerzung ? 0 : GEWST_MESSZAHL * steuer.gewerbesteuerHebesatz;
  return kst + gewst;
}

/** Tilgungsplan eines Annuitätendarlehens auf Jahresbasis (wie im Excel-Modell). */
export function tilgungsplan(d: DarlehenInput, kaufjahr: number, jahre: number): DarlehenJahr[] {
  const plan: DarlehenJahr[] = [];
  let zins = d.zinssatz;
  for (let i = 0; i < jahre; i++) {
    const jahr = kaufjahr + i;
    const prev = plan[i - 1];
    if (d.zinsaenderungen?.[jahr] !== undefined) zins = d.zinsaenderungen[jahr];
    else if (d.zinsbindungBis && d.anschlusszins != null && jahr === d.zinsbindungBis + 1) zins = d.anschlusszins;
    const restschuldBeginn = prev ? prev.restschuldEnde : d.betrag;
    const zinsen = zins * restschuldBeginn;
    const anschluss = Boolean(d.zinsbindungBis && d.anschlusszins != null && jahr === d.zinsbindungBis + 1);
    let tilgung: number;
    if (anschluss && d.neueSollTilgung?.[jahr] === undefined) {
      // Neue Annuität bei Anschlussfinanzierung: Anschlusszins + anfängliche Tilgung auf die Restschuld
      tilgung = Math.min(restschuldBeginn, (d.anschlusstilgung ?? d.tilgung) * restschuldBeginn);
    } else if (!prev) {
      tilgung = d.tilgung * restschuldBeginn;
    } else {
      const soll = d.neueSollTilgung?.[jahr];
      tilgung = Math.min(restschuldBeginn, soll !== undefined ? soll : Math.max(prev.annuitaet - zinsen, 0));
    }
    const sondertilgung = d.sondertilgungen?.[jahr] ?? 0;
    const restschuldEnde = Math.max(restschuldBeginn - tilgung - sondertilgung, 0);
    plan.push({
      jahr,
      zinssatz: zins,
      restschuldBeginn,
      zinsen,
      tilgung,
      sondertilgung,
      annuitaet: zinsen + tilgung,
      restschuldEnde,
    });
  }
  return plan;
}

function ersteJahr<T>(arr: T[], pred: (x: T) => boolean, jahr: (x: T) => number): number | null {
  const hit = arr.find(pred);
  return hit ? jahr(hit) : null;
}

export function berechne(input: KalkulationInput): KalkulationErgebnis {
  const n = input.jahre ?? 50;
  const nk = input.nebenkosten;
  const nebenkostenQuote = nk.makler + nk.notar + nk.grundbuch + nk.grunderwerbsteuer + nk.sonstige;
  const nebenkostenSumme = nebenkostenQuote * input.kaufpreis;
  const investitionenSumme = input.investitionen.reduce((s, i) => s + i.kosten, 0);
  const gesamtinvestition = input.kaufpreis + nebenkostenSumme + investitionenSumme;
  const darlehenSumme = input.darlehen.reduce((s, d) => s + d.betrag, 0);
  const eigenkapital = gesamtinvestition - darlehenSumme;

  const zinssatzGewichtet =
    darlehenSumme === 0 ? null : input.darlehen.reduce((s, d) => s + d.zinssatz * d.betrag, 0) / darlehenSumme;
  const tilgungGewichtet =
    darlehenSumme === 0 ? null : input.darlehen.reduce((s, d) => s + d.tilgung * d.betrag, 0) / darlehenSumme;
  const kapitaldienstMonat = input.darlehen.reduce((s, d) => s + ((d.zinssatz + d.tilgung) * d.betrag) / 12, 0);

  const afaBasis =
    input.gebaeudeanteil * (input.kaufpreis + nebenkostenSumme) +
    input.investitionen.filter((i) => i.aktivieren).reduce((s, i) => s + i.kosten, 0);
  const steuersatz = effektiverSteuersatz(input.steuer);

  // --- Monatswerte im Kaufjahr ---
  const ihr0 = (input.flaeche * input.eigeneInstandhaltungProQmJahr) / 12;
  const warm0 = input.nettokaltmieteMonat + input.umlagefaehigMonat;
  const mietausfall0 = input.mietausfallQuote * warm0;
  const nichtUmlagefaehigMonat =
    input.hausgeldNichtUmlagefaehigMonat + ihr0 + mietausfall0 + input.sonstigeNichtUmlagefaehigMonat;

  // --- Darlehen ---
  const darlehen = input.darlehen.map((d) => {
    const plan = tilgungsplan(d, input.kaufjahr, n);
    return {
      bezeichnung: d.bezeichnung,
      jahre: plan,
      volltilgungJahr:
        d.betrag > 0 ? ersteJahr(plan, (p) => p.restschuldEnde <= 1e-9, (p) => p.jahr) : null,
    };
  });

  // --- Zeitreihe ---
  const jahre: Jahreswerte[] = [];
  const wertStart =
    input.kaufpreis + input.investitionen.reduce((s, i) => s + i.wertsteigerung, 0);
  const regBasis = afaBasis - input.denkmalBasis;
  let kumAfaReg = 0;
  let kumAfaDenk = 0;

  for (let i = 0; i < n; i++) {
    const jahr = input.kaufjahr + i;
    const p = jahre[i - 1];
    const g = Math.pow(1 + input.kostensteigerung, i);

    const nettokaltmiete = p ? p.nettokaltmiete * (1 + input.mietsteigerung) : input.nettokaltmieteMonat;
    const umlagefaehig = input.umlagefaehigMonat * g;
    const warmmiete = nettokaltmiete + umlagefaehig;

    const bewirtschaftungOhneRuecklagen =
      -(input.umlagefaehigMonat + input.hausgeldNichtUmlagefaehigMonat + input.sonstigeNichtUmlagefaehigMonat) * g;
    const eigeneInstandhaltung = -ihr0 * g;
    const mietausfall = -input.mietausfallQuote * warmmiete;
    const massnahmen = -(input.massnahmen?.[jahr] ?? 0) / 12;
    const bewirtschaftungSumme = bewirtschaftungOhneRuecklagen + eigeneInstandhaltung + mietausfall + massnahmen;

    const zinsenJahr = darlehen.reduce((s, d) => s + d.jahre[i].zinsen, 0);
    const tilgungJahr = darlehen.reduce((s, d) => s + d.jahre[i].tilgung, 0);
    const restschuldBeginn = darlehen.reduce((s, d) => s + d.jahre[i].restschuldBeginn, 0);
    const restschuldEnde = darlehen.reduce((s, d) => s + d.jahre[i].restschuldEnde, 0);
    const zinsen = -zinsenJahr / 12;
    const tilgung = -tilgungJahr / 12;

    const cashflowOperativ = warmmiete + bewirtschaftungSumme + zinsen + tilgung;

    // AfA (regulär + Denkmal)
    const afaReg = i === 0 ? input.afaSatz * regBasis : Math.min(input.afaSatz * regBasis, regBasis - kumAfaReg);
    kumAfaReg += afaReg;
    const denkSatz = DENKMAL_SAETZE[i] ?? 0;
    const afaDenk =
      i === 0 ? denkSatz * input.denkmalBasis : Math.min(denkSatz * input.denkmalBasis, input.denkmalBasis - kumAfaDenk);
    kumAfaDenk += afaDenk;
    const afaJahr = afaReg + afaDenk;
    const afa = -afaJahr / 12;

    const zuVersteuern = warmmiete + bewirtschaftungOhneRuecklagen + massnahmen + zinsen + afa;
    const steuern = -steuersatz * zuVersteuern;
    const cashflowNachSteuern = cashflowOperativ + steuern;

    const kumulierterCashflow = (p?.kumulierterCashflow ?? 0) + 12 * cashflowNachSteuern;
    const wertBeginn = p ? p.wertEnde : wertStart;
    const wertEnde = wertBeginn * (1 + input.wertsteigerung);

    jahre.push({
      jahr,
      nettokaltmiete,
      umlagefaehig,
      warmmiete,
      bewirtschaftungOhneRuecklagen,
      eigeneInstandhaltung,
      mietausfall,
      massnahmen,
      bewirtschaftungSumme,
      zinsen,
      tilgung,
      cashflowOperativ,
      afa,
      zuVersteuern,
      steuern,
      cashflowNachSteuern,
      kumulierterCashflow,
      kumulierterCashflowInklEK: kumulierterCashflow - eigenkapital,
      wertBeginn,
      wertEnde,
      restschuldBeginn,
      restschuldEnde,
      afaJahr,
      zinsenJahr,
      tilgungJahr,
    });
  }

  // --- Kennzahlen heute (Kaufjahr, Monatsbasis) ---
  const j0 = jahre[0];
  const nettokaltmieteJahr = 12 * input.nettokaltmieteMonat;
  const bewirtschaftungHeute = -(input.umlagefaehigMonat + nichtUmlagefaehigMonat);
  const zinsenHeute = -(zinssatzGewichtet ?? 0) * darlehenSumme / 12;
  const tilgungHeute = -(tilgungGewichtet ?? 0) * darlehenSumme / 12;
  const cashflowOperativHeute = warm0 + bewirtschaftungHeute + zinsenHeute + tilgungHeute;
  const zuVersteuernHeute =
    warm0 + (bewirtschaftungHeute + ihr0 + mietausfall0) + zinsenHeute + j0.afa;
  const steuernHeute = -steuersatz * zuVersteuernHeute;
  const cashflowNachSteuernHeute = cashflowOperativHeute + steuernHeute;
  const wertsteigerungJahr1 = j0.wertEnde - j0.wertBeginn;
  const vermoegenszuwachsJahr = 12 * (-tilgungHeute + cashflowNachSteuernHeute) + wertsteigerungJahr1;
  const vermoegenszuwachsOhneWertsteigerung = vermoegenszuwachsJahr - wertsteigerungJahr1;

  const massnahmenErste3Jahre = [0, 1, 2].reduce(
    (s, k) => s + (input.massnahmen?.[input.kaufjahr + k] ?? 0),
    0,
  );
  const grenze15Prozent = 0.15 * input.gebaeudeanteil * (input.kaufpreis + nebenkostenSumme) * 1.19;

  return {
    input,
    nebenkostenSumme,
    nebenkostenQuote,
    investitionenSumme,
    gesamtinvestition,
    darlehenSumme,
    eigenkapital,
    zinssatzGewichtet,
    tilgungGewichtet,
    kapitaldienstMonat,
    afaBasis,
    steuersatz,
    grenze15Prozent,
    massnahmenErste3Jahre,
    grenze15Ueberschritten: massnahmenErste3Jahre > grenze15Prozent,
    empfohleneInstandhaltungProQmJahr:
      input.flaeche > 0
        ? (input.gebaeudeanteil * input.kaufpreis * (1.5 / 80) - 12 * input.wegRuecklageMonat) / input.flaeche
        : 0,
    nichtUmlagefaehigMonat,
    nichtUmlagefaehigQuote: input.nettokaltmieteMonat > 0 ? nichtUmlagefaehigMonat / input.nettokaltmieteMonat : 0,
    heute: {
      nettokaltmieteJahr,
      bruttomietrendite: input.kaufpreis > 0 ? nettokaltmieteJahr / input.kaufpreis : 0,
      kaufpreisfaktor: nettokaltmieteJahr > 0 ? input.kaufpreis / nettokaltmieteJahr : 0,
      nettomietrendite:
        gesamtinvestition > 0 ? (nettokaltmieteJahr - 12 * nichtUmlagefaehigMonat) / gesamtinvestition : 0,
      warmmiete: warm0,
      bewirtschaftung: bewirtschaftungHeute,
      zinsen: zinsenHeute,
      tilgung: tilgungHeute,
      cashflowOperativ: cashflowOperativHeute,
      steuern: steuernHeute,
      cashflowNachSteuern: cashflowNachSteuernHeute,
      zuVersteuern: zuVersteuernHeute,
      afa: j0.afa,
      vermoegenszuwachsJahr,
      vermoegenszuwachsOhneWertsteigerung,
      eigenkapitalrendite: eigenkapital > 0 ? vermoegenszuwachsJahr / eigenkapital : null,
      eigenkapitalrenditeOhneWertsteigerung:
        eigenkapital > 0 ? vermoegenszuwachsOhneWertsteigerung / eigenkapital : null,
    },
    jahre,
    darlehen,
    breakEven: {
      cashflowNachSteuernPositiv: ersteJahr(jahre, (j) => j.cashflowNachSteuern > 0, (j) => j.jahr),
      kumulierterCashflowPositiv: ersteJahr(jahre, (j) => j.kumulierterCashflow > 0, (j) => j.jahr),
      kumulierterCashflowInklEKPositiv: ersteJahr(jahre, (j) => j.kumulierterCashflowInklEK > 0, (j) => j.jahr),
    },
  };
}

/** Kennzahlen für ein Betrachtungsjahr in der Zukunft (Cockpit „Kennzahlen in der Zukunft“). */
export function zukunft(e: KalkulationErgebnis, jahr: number): Zukunftskennzahlen {
  const idx = Math.max(0, Math.min(e.jahre.length - 1, jahr - e.input.kaufjahr));
  const j = e.jahre[idx];
  const zinsenFuerCashflowNull = -(j.zinsen - j.cashflowNachSteuern / (1 - e.steuersatz));
  return {
    jahr: j.jahr,
    jahreNachKauf: idx,
    nettokaltmieteJahr: 12 * j.nettokaltmiete,
    nettokaltmieteProQm: e.input.flaeche > 0 ? j.nettokaltmiete / e.input.flaeche : 0,
    wert: j.wertEnde,
    wertProQm: e.input.flaeche > 0 ? j.wertEnde / e.input.flaeche : 0,
    warmmiete: j.warmmiete,
    bewirtschaftung: j.bewirtschaftungSumme,
    zinsen: j.zinsen,
    tilgung: j.tilgung,
    cashflowOperativ: j.cashflowOperativ,
    steuern: j.steuern,
    cashflowNachSteuern: j.cashflowNachSteuern,
    restschuld: j.restschuldEnde,
    kumulierterCashflow: j.kumulierterCashflow,
    vermoegenszuwachs: j.wertEnde - j.restschuldEnde - e.eigenkapital + j.kumulierterCashflow,
    beleihungsreserve: j.wertEnde - j.restschuldEnde,
    kontostand: j.kumulierterCashflowInklEK,
    zinsenFuerCashflowNull,
    zinssatzFuerCashflowNull:
      j.restschuldBeginn > 0 ? (zinsenFuerCashflowNull * 12) / j.restschuldBeginn : null,
  };
}

/** Sensitivität: Cashflow nach Steuern (Kaufjahr, Monat) bei Variation eines Parameters. */
export type SzenarioParameter = "kaufpreis" | "zinssatz" | "tilgung" | "nettokaltmiete" | "beleihung";

export function szenario(
  input: KalkulationInput,
  parameter: SzenarioParameter,
  werte: number[],
): { wert: number; cashflowOperativ: number; cashflowNachSteuern: number; bruttomietrendite: number }[] {
  return werte.map((wert) => {
    const v: KalkulationInput = structuredClone(input);
    const hd = v.darlehen[0];
    switch (parameter) {
      case "kaufpreis": {
        const quote = hd && input.kaufpreis > 0 ? hd.betrag / input.kaufpreis : 0;
        v.kaufpreis = wert;
        if (hd) hd.betrag = quote * wert;
        break;
      }
      case "zinssatz":
        if (hd) hd.zinssatz = wert;
        break;
      case "tilgung":
        if (hd) hd.tilgung = wert;
        break;
      case "nettokaltmiete":
        v.nettokaltmieteMonat = wert;
        break;
      case "beleihung":
        if (hd) hd.betrag = wert * v.kaufpreis;
        break;
    }
    const r = berechne(v);
    return {
      wert,
      cashflowOperativ: r.heute.cashflowOperativ,
      cashflowNachSteuern: r.heute.cashflowNachSteuern,
      bruttomietrendite: r.heute.bruttomietrendite,
    };
  });
}
