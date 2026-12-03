import { describe, expect, it } from "vitest";
import { berechne, effektiverSteuersatz, zukunft } from "./engine";
import { beispielInput } from "./beispiel";

/**
 * Referenzwerte stammen aus dem Beispielobjekt der Immocation-Kalkulationstabelle
 * (Cockpit Pro, Stand 05/2025). Die App muss bei identischen Eingaben identisch rechnen.
 */
describe("Rechenkern – Abgleich mit Excel-Referenz", () => {
  const r = berechne(beispielInput);

  it("Investition und Finanzierung", () => {
    expect(r.nebenkostenSumme).toBeCloseTo(6638.5, 6);
    expect(r.gesamtinvestition).toBeCloseTo(64138.5, 6);
    expect(r.darlehenSumme).toBeCloseTo(54000, 6);
    expect(r.eigenkapital).toBeCloseTo(10138.5, 6);
    expect(r.zinssatzGewichtet).toBeCloseTo(0.020925925925925924, 12);
    expect(r.tilgungGewichtet).toBeCloseTo(0.028333333333333332, 12);
    expect(r.kapitaldienstMonat).toBeCloseTo(221.66666666666666, 8);
    expect(r.afaBasis).toBeCloseTo(48728.875, 6);
    expect(r.grenze15Prozent).toBeCloseTo(8251.8541875, 6);
    expect(r.empfohleneInstandhaltungProQmJahr).toBeCloseTo(16.04637096774194, 8);
  });

  it("Kennzahlen heute", () => {
    expect(r.nichtUmlagefaehigMonat).toBeCloseTo(89.38333333333333, 8);
    expect(r.nichtUmlagefaehigQuote).toBeCloseTo(0.23156303972366146, 10);
    expect(r.heute.bruttomietrendite).toBeCloseTo(0.08421818181818182, 12);
    expect(r.heute.kaufpreisfaktor).toBeCloseTo(11.87392055267703, 10);
    expect(r.heute.nettomietrendite).toBeCloseTo(0.055495529206326936, 12);
    expect(r.heute.cashflowOperativ).toBeCloseTo(74.95, 8);
    expect(r.heute.zuVersteuern).toBeCloseTo(161.61854166666666, 8);
    expect(r.heute.steuern).toBeCloseTo(-67.87978749999999, 8);
    expect(r.heute.cashflowNachSteuern).toBeCloseTo(7.070212499999997, 8);
    expect(r.heute.vermoegenszuwachsJahr).toBeCloseTo(2794.84255, 6);
    expect(r.heute.eigenkapitalrendite!).toBeCloseTo(0.2756662770626818, 10);
    expect(r.heute.eigenkapitalrenditeOhneWertsteigerung!).toBeCloseTo(0.15927825122059475, 10);
  });

  it("Zeitreihe Cashflow nach Steuern", () => {
    const excel = [
      7.070212499999997, 11.13624583333339, 15.344664833333368, 19.700149163333336, 24.20752703843334,
      28.871779845290362, 33.69804690376722, 38.69163037476065, 43.85800031866145, 49.20279990903258,
      54.731850806230966, 90.85414963341941, 108.288970787496, 114.76268223842132, 121.45293200692032,
      131.63502326727058, 168.8855491395801, 176.68918097591168, 184.75108920207637, 193.07950545846336,
      201.68291800164863, 210.5700795962182, 219.7500156472153,
    ];
    excel.forEach((v, i) => expect(r.jahre[i].cashflowNachSteuern).toBeCloseTo(v, 6));
    expect(r.jahre[6].kumulierterCashflow).toBeCloseTo(1680.3435134098922, 6);
    expect(r.jahre[0].kumulierterCashflowInklEK).toBeCloseTo(-10053.65745, 6);
  });

  it("Darlehen und Volltilgung", () => {
    expect(r.darlehen[0].jahre[1].tilgung).toBeCloseTo(897.6, 8);
    expect(r.darlehen[0].jahre[2].tilgung).toBeCloseTo(915.552, 8);
    expect(r.darlehen[0].jahre[1].restschuldEnde).toBeCloseTo(42222.4, 8);
    expect(r.darlehen.map((d) => d.volltilgungJahr)).toEqual([2057, 2033, 2037, null]);
  });

  it("Kennzahlen in der Zukunft (2032)", () => {
    const z = zukunft(r, 2032);
    expect(z.jahreNachKauf).toBe(10);
    expect(z.nettokaltmieteJahr).toBeCloseTo(6225.020669121974, 6);
    expect(z.wert).toBeCloseTo(73359.08419528451, 6);
    expect(z.warmmiete).toBeCloseTo(639.4321700063122, 8);
    expect(z.bewirtschaftung).toBeCloseTo(-231.08482844261135, 8);
    expect(z.zinsen).toBeCloseTo(-63.642337297556715, 8);
    expect(z.tilgung).toBeCloseTo(-158.02432936910995, 8);
    expect(z.cashflowOperativ).toBeCloseTo(186.68067489703415, 8);
    expect(z.steuern).toBeCloseTo(-131.94882409080319, 8);
    expect(z.cashflowNachSteuern).toBeCloseTo(54.731850806230966, 8);
    expect(z.restschuld).toBeCloseTo(35222.09534003855, 6);
    expect(z.kumulierterCashflow).toBeCloseTo(3918.15489031412, 6);
    expect(z.vermoegenszuwachs).toBeCloseTo(31916.64374556008, 6);
    expect(z.beleihungsreserve).toBeCloseTo(38136.98885524596, 6);
    expect(z.kontostand).toBeCloseTo(-6220.34510968588, 6);
    expect(z.zinsenFuerCashflowNull).toBeCloseTo(158.00759730829975, 8);
    expect(z.zinssatzFuerCashflowNull!).toBeCloseTo(0.0510822615422291, 10);
  });

  it("Break-Even", () => {
    expect(r.breakEven.cashflowNachSteuernPositiv).toBe(2022);
    expect(r.breakEven.kumulierterCashflowPositiv).toBe(2022);
    expect(r.breakEven.kumulierterCashflowInklEKPositiv).toBe(2037);
  });
});

describe("GmbH-Besteuerung", () => {
  it("mit erweiterter Kürzung nur KSt + Soli", () => {
    expect(
      effektiverSteuersatz({ art: "gmbh", koerperschaftsteuer: 0.15, soli: 0.055, gewerbesteuerHebesatz: 4, erweiterteKuerzung: true }),
    ).toBeCloseTo(0.15825, 10);
  });
  it("ohne erweiterte Kürzung mit Gewerbesteuer", () => {
    expect(
      effektiverSteuersatz({ art: "gmbh", koerperschaftsteuer: 0.15, soli: 0.055, gewerbesteuerHebesatz: 4, erweiterteKuerzung: false }),
    ).toBeCloseTo(0.29825, 10);
  });
});

describe("Anschlussfinanzierung", () => {
  it("wechselt den Zins im Jahr nach der Zinsbindung und bildet eine neue Annuität", () => {
    const r = berechne({
      ...beispielInput,
      darlehen: [{ bezeichnung: "A", betrag: 100000, zinssatz: 0.02, tilgung: 0.02, zinsbindungBis: 2023, anschlusszins: 0.05 }],
    });
    const plan = r.darlehen[0].jahre;
    expect(plan[1].zinssatz).toBe(0.02);
    expect(plan[2].zinssatz).toBe(0.05);
    expect(plan[2].annuitaet).toBeCloseTo((0.05 + 0.02) * plan[1].restschuldEnde, 8);
    expect(plan[3].annuitaet).toBeCloseTo(plan[2].annuitaet, 8);
    expect(plan[2].zinsen).toBeCloseTo(0.05 * plan[1].restschuldEnde, 8);
  });
});
