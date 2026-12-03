/**
 * Kennzahlen für den Immobilienbestand. Reine Funktionen ohne Datenbankzugriff,
 * damit sie testbar sind und in Server- wie Client-Komponenten laufen.
 */

export const UST_SATZ = 0.19;

export interface VertragLite {
  id: number;
  beginn: string;
  ende: string | null;
  kaltmiete: number;
  nebenkosten: number;
  umsatzsteuer: boolean;
}

export interface DarlehenLite {
  zinssatz: number;
  rateMonat: number;
  restschuld: number;
  restschuldStichtag: string;
  zinsbindungBis: string | null;
}

export interface KostenLite {
  betrag: number;
  intervall: string;
  umlagefaehig: boolean;
}

/** "YYYY-MM" des heutigen Tages (oder eines Datums). */
export function monatKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function monatPlus(monat: string, delta: number): string {
  const [y, m] = monat.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return monatKey(d);
}

/** Ist der Vertrag im Monat (YYYY-MM) aktiv? */
export function vertragAktiv(v: Pick<VertragLite, "beginn" | "ende">, monat: string): boolean {
  const start = v.beginn.slice(0, 7);
  const ende = v.ende ? v.ende.slice(0, 7) : null;
  return start <= monat && (ende === null || ende >= monat);
}

/** Soll-Zahlung (Warmmiete brutto) eines Vertrags pro Monat. */
export function sollMonat(v: VertragLite): number {
  const netto = v.kaltmiete + v.nebenkosten;
  return v.umsatzsteuer ? netto * (1 + UST_SATZ) : netto;
}

export function kostenProMonat(k: KostenLite): number {
  switch (k.intervall) {
    case "quartalsweise":
      return k.betrag / 3;
    case "jaehrlich":
      return k.betrag / 12;
    default:
      return k.betrag;
  }
}

function monateZwischen(von: Date, bis: Date): number {
  return (bis.getFullYear() - von.getFullYear()) * 12 + (bis.getMonth() - von.getMonth());
}

/**
 * Restschuld eines Annuitätendarlehens zum Stichtag, fortgeschrieben ab dem letzten
 * bekannten Stand mit monatlicher Verzinsung (übliche Bankrechnung).
 */
export function restschuldAm(d: DarlehenLite, stichtag: Date = new Date()): number {
  const monate = Math.max(0, monateZwischen(new Date(d.restschuldStichtag), stichtag));
  let rs = d.restschuld;
  const z = d.zinssatz / 12;
  for (let i = 0; i < monate && rs > 0; i++) {
    rs = Math.max(0, rs * (1 + z) - d.rateMonat);
  }
  return rs;
}

/** Aktueller monatlicher Zinsanteil und Tilgungsanteil der Rate. */
export function rateAufteilung(d: DarlehenLite, stichtag: Date = new Date()) {
  const rs = restschuldAm(d, stichtag);
  const zinsen = Math.min(d.rateMonat, (rs * d.zinssatz) / 12);
  return { restschuld: rs, zinsen, tilgung: rs > 0 ? d.rateMonat - zinsen : 0 };
}

/** Restschuld am Ende der Zinsbindung (für Anschlussfinanzierung). */
export function restschuldZinsbindungsende(d: DarlehenLite): number | null {
  if (!d.zinsbindungBis) return null;
  return restschuldAm(d, new Date(d.zinsbindungBis));
}

/** Monate bis Ende der Zinsbindung (negativ = abgelaufen). */
export function monateBisZinsbindung(d: DarlehenLite, heute: Date = new Date()): number | null {
  if (!d.zinsbindungBis) return null;
  return monateZwischen(heute, new Date(d.zinsbindungBis));
}

export interface ObjektKennzahlen {
  einheitenGesamt: number;
  einheitenVermietet: number;
  leerstandQuote: number;
  flaecheGesamt: number;
  flaecheWohnen: number;
  flaecheGewerbe: number;
  kaltmieteMonat: number;
  kaltmieteWohnen: number;
  kaltmieteGewerbe: number;
  /** Zielmiete der leerstehenden Einheiten */
  leerstandMieteMonat: number;
  kostenUmlagefaehigMonat: number;
  kostenNichtUmlagefaehigMonat: number;
  kapitaldienstMonat: number;
  zinsenMonat: number;
  tilgungMonat: number;
  /** Kaltmiete − nicht umlagefähige Kosten − Kapitaldienst */
  cashflowMonat: number;
  restschuld: number;
  grundschulden: number;
  /** Grundschulden − Restschuld: frei valutierender Teil der Grundschulden */
  freieGrundschuld: number;
  wert: number;
  ltv: number | null;
  nettovermoegen: number;
  /** Debt Service Coverage Ratio */
  dscr: number | null;
  bruttorendite: number | null;
  naechsteZinsbindung: { datum: string; monate: number; restschuld: number } | null;
}

export interface ObjektDaten {
  kaufpreis: number | null;
  kaufnebenkosten: number | null;
  verkehrswert: number | null;
  einheiten: {
    art: string;
    flaeche: number | null;
    zielmiete: number | null;
    mietvertraege: VertragLite[];
  }[];
  darlehen: DarlehenLite[];
  grundschulden: { betrag: number }[];
  kosten: KostenLite[];
}

export function objektKennzahlen(o: ObjektDaten, monat: string = monatKey(), heute = new Date()): ObjektKennzahlen {
  let vermietet = 0;
  let flaecheGesamt = 0;
  let flaecheWohnen = 0;
  let flaecheGewerbe = 0;
  let kaltmieteWohnen = 0;
  let kaltmieteGewerbe = 0;
  let kaltmieteSonst = 0;
  let leerstandMiete = 0;
  let nkVorauszahlung = 0;

  for (const e of o.einheiten) {
    const f = e.flaeche ?? 0;
    flaecheGesamt += f;
    if (e.art === "wohnen") flaecheWohnen += f;
    if (e.art === "gewerbe") flaecheGewerbe += f;
    const aktiv = e.mietvertraege.filter((v) => vertragAktiv(v, monat));
    if (aktiv.length > 0) {
      vermietet++;
      for (const v of aktiv) {
        if (e.art === "wohnen") kaltmieteWohnen += v.kaltmiete;
        else if (e.art === "gewerbe") kaltmieteGewerbe += v.kaltmiete;
        else kaltmieteSonst += v.kaltmiete;
        nkVorauszahlung += v.nebenkosten;
      }
    } else {
      leerstandMiete += e.zielmiete ?? 0;
    }
  }
  void nkVorauszahlung;

  const kaltmieteMonat = kaltmieteWohnen + kaltmieteGewerbe + kaltmieteSonst;
  const kostenUml = o.kosten.filter((k) => k.umlagefaehig).reduce((s, k) => s + kostenProMonat(k), 0);
  const kostenNU = o.kosten.filter((k) => !k.umlagefaehig).reduce((s, k) => s + kostenProMonat(k), 0);

  let restschuld = 0;
  let kapitaldienst = 0;
  let zinsen = 0;
  let tilgung = 0;
  let naechste: ObjektKennzahlen["naechsteZinsbindung"] = null;
  for (const d of o.darlehen) {
    const a = rateAufteilung(d, heute);
    restschuld += a.restschuld;
    if (a.restschuld > 0) kapitaldienst += d.rateMonat;
    zinsen += a.zinsen;
    tilgung += a.tilgung;
    const m = monateBisZinsbindung(d, heute);
    if (d.zinsbindungBis && m !== null && a.restschuld > 0 && (!naechste || m < naechste.monate)) {
      naechste = { datum: d.zinsbindungBis, monate: m, restschuld: restschuldZinsbindungsende(d) ?? 0 };
    }
  }

  const grundschulden = o.grundschulden.reduce((s, g) => s + g.betrag, 0);
  const wert = o.verkehrswert ?? o.kaufpreis ?? 0;
  const noi = kaltmieteMonat - kostenNU;

  return {
    einheitenGesamt: o.einheiten.length,
    einheitenVermietet: vermietet,
    leerstandQuote: o.einheiten.length ? 1 - vermietet / o.einheiten.length : 0,
    flaecheGesamt,
    flaecheWohnen,
    flaecheGewerbe,
    kaltmieteMonat,
    kaltmieteWohnen,
    kaltmieteGewerbe,
    leerstandMieteMonat: leerstandMiete,
    kostenUmlagefaehigMonat: kostenUml,
    kostenNichtUmlagefaehigMonat: kostenNU,
    kapitaldienstMonat: kapitaldienst,
    zinsenMonat: zinsen,
    tilgungMonat: tilgung,
    cashflowMonat: noi - kapitaldienst,
    restschuld,
    grundschulden,
    freieGrundschuld: grundschulden - restschuld,
    wert,
    ltv: wert > 0 ? restschuld / wert : null,
    nettovermoegen: wert - restschuld,
    dscr: kapitaldienst > 0 ? noi / kapitaldienst : null,
    bruttorendite: o.kaufpreis ? (12 * kaltmieteMonat) / o.kaufpreis : null,
    naechsteZinsbindung: naechste,
  };
}

/** Summe mehrerer Objekt-Kennzahlen für das Portfolio-Dashboard. */
export function summiere(list: ObjektKennzahlen[]) {
  const sum = (f: (k: ObjektKennzahlen) => number) => list.reduce((s, k) => s + f(k), 0);
  const einheitenGesamt = sum((k) => k.einheitenGesamt);
  const einheitenVermietet = sum((k) => k.einheitenVermietet);
  const kaltmieteMonat = sum((k) => k.kaltmieteMonat);
  const kostenNU = sum((k) => k.kostenNichtUmlagefaehigMonat);
  const kapitaldienstMonat = sum((k) => k.kapitaldienstMonat);
  const restschuld = sum((k) => k.restschuld);
  const wert = sum((k) => k.wert);
  return {
    objekte: list.length,
    einheitenGesamt,
    einheitenVermietet,
    leerstandQuote: einheitenGesamt ? 1 - einheitenVermietet / einheitenGesamt : 0,
    flaecheGesamt: sum((k) => k.flaecheGesamt),
    kaltmieteMonat,
    kaltmieteWohnen: sum((k) => k.kaltmieteWohnen),
    kaltmieteGewerbe: sum((k) => k.kaltmieteGewerbe),
    leerstandMieteMonat: sum((k) => k.leerstandMieteMonat),
    kostenNichtUmlagefaehigMonat: kostenNU,
    kapitaldienstMonat,
    zinsenMonat: sum((k) => k.zinsenMonat),
    tilgungMonat: sum((k) => k.tilgungMonat),
    cashflowMonat: sum((k) => k.cashflowMonat),
    restschuld,
    grundschulden: sum((k) => k.grundschulden),
    wert,
    ltv: wert > 0 ? restschuld / wert : null,
    nettovermoegen: wert - restschuld,
    dscr: kapitaldienstMonat > 0 ? (kaltmieteMonat - kostenNU) / kapitaldienstMonat : null,
  };
}

/** Offene Soll-Mieten eines Vertrags in den letzten `anzahl` Monaten bis einschließlich `bis`. */
export function offeneMonate(
  v: VertragLite,
  zahlungen: { monat: string; betrag: number }[],
  bis: string = monatKey(),
  anzahl = 3,
): { monat: string; soll: number; ist: number; offen: number }[] {
  const res: { monat: string; soll: number; ist: number; offen: number }[] = [];
  // Erst ab der ersten erfassten Zahlung prüfen – sonst wären alle Monate vor Beginn
  // der Erfassung in der App fälschlich „offen“. Ohne Zahlung: nur der letzte Monat.
  const ersteZahlung = zahlungen.reduce<string | null>((min, z) => (min === null || z.monat < min ? z.monat : min), null);
  const ab = ersteZahlung ?? bis;
  for (let i = anzahl - 1; i >= 0; i--) {
    const m = monatPlus(bis, -i);
    if (m < ab || !vertragAktiv(v, m)) continue;
    const soll = sollMonat(v);
    const ist = zahlungen.filter((z) => z.monat === m).reduce((s, z) => s + z.betrag, 0);
    if (ist + 0.005 < soll) res.push({ monat: m, soll, ist, offen: soll - ist });
  }
  return res;
}
