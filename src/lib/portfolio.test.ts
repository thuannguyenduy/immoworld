import { describe, expect, it } from "vitest";
import { monatPlus, objektKennzahlen, offeneMonate, restschuldAm, sollMonat, vertragAktiv } from "./portfolio";

describe("Portfolio-Kennzahlen", () => {
  it("Vertragslaufzeit je Monat", () => {
    const v = { beginn: "2024-03-15", ende: "2025-06-30" };
    expect(vertragAktiv(v, "2024-02")).toBe(false);
    expect(vertragAktiv(v, "2024-03")).toBe(true);
    expect(vertragAktiv(v, "2025-06")).toBe(true);
    expect(vertragAktiv(v, "2025-07")).toBe(false);
    expect(vertragAktiv({ beginn: "2020-01-01", ende: null }, "2030-01")).toBe(true);
  });

  it("Monatsarithmetik über Jahresgrenzen", () => {
    expect(monatPlus("2026-12", 1)).toBe("2027-01");
    expect(monatPlus("2026-01", -1)).toBe("2025-12");
  });

  it("Gewerbemiete mit Umsatzsteuer", () => {
    expect(sollMonat({ id: 1, beginn: "2024-01-01", ende: null, kaltmiete: 1000, nebenkosten: 200, umsatzsteuer: true })).toBeCloseTo(1428, 6);
  });

  it("Restschuld wird monatlich fortgeschrieben", () => {
    const d = { zinssatz: 0.06, rateMonat: 1000, restschuld: 100000, restschuldStichtag: "2026-01-01", zinsbindungBis: null };
    // 1 Monat: 100000 * 1.005 - 1000 = 99500
    expect(restschuldAm(d, new Date("2026-02-01"))).toBeCloseTo(99500, 6);
    expect(restschuldAm(d, new Date("2026-01-20"))).toBe(100000);
  });

  it("Objektkennzahlen mit Leerstand, Gewerbe und Darlehen", () => {
    const k = objektKennzahlen(
      {
        kaufpreis: 1_000_000,
        kaufnebenkosten: 100_000,
        verkehrswert: 1_200_000,
        einheiten: [
          { art: "wohnen", flaeche: 80, zielmiete: 800, mietvertraege: [{ id: 1, beginn: "2020-01-01", ende: null, kaltmiete: 800, nebenkosten: 200, umsatzsteuer: false }] },
          { art: "gewerbe", flaeche: 120, zielmiete: 1500, mietvertraege: [{ id: 2, beginn: "2020-01-01", ende: null, kaltmiete: 1500, nebenkosten: 300, umsatzsteuer: true }] },
          { art: "wohnen", flaeche: 60, zielmiete: 600, mietvertraege: [] },
        ],
        darlehen: [{ zinssatz: 0.03, rateMonat: 2000, restschuld: 600_000, restschuldStichtag: "2026-12-01", zinsbindungBis: "2028-06-30" }],
        grundschulden: [{ betrag: 800_000 }],
        kosten: [
          { betrag: 300, intervall: "monatlich", umlagefaehig: false },
          { betrag: 1200, intervall: "jaehrlich", umlagefaehig: true },
        ],
      },
      "2026-12",
      new Date("2026-12-15"),
    );
    expect(k.einheitenVermietet).toBe(2);
    expect(k.leerstandQuote).toBeCloseTo(1 / 3, 10);
    expect(k.kaltmieteMonat).toBe(2300);
    expect(k.kaltmieteGewerbe).toBe(1500);
    expect(k.leerstandMieteMonat).toBe(600);
    expect(k.kostenUmlagefaehigMonat).toBe(100);
    expect(k.cashflowMonat).toBe(2300 - 300 - 2000);
    expect(k.zinsenMonat).toBeCloseTo(1500, 6);
    expect(k.ltv).toBeCloseTo(0.5, 10);
    expect(k.freieGrundschuld).toBe(200_000);
    expect(k.dscr).toBeCloseTo(1.0, 10);
    expect(k.naechsteZinsbindung?.monate).toBe(18);
  });
});

describe("Offene Mieten", () => {
  const v = { id: 1, beginn: "2020-01-01", ende: null, kaltmiete: 500, nebenkosten: 100, umsatzsteuer: false };
  it("zählt erst ab der ersten erfassten Zahlung", () => {
    const r = offeneMonate(v, [{ monat: "2026-10", betrag: 600 }], "2026-12", 12);
    expect(r.map((x) => x.monat)).toEqual(["2026-11", "2026-12"]);
  });
  it("ohne Zahlungen nur der Stichtagsmonat", () => {
    expect(offeneMonate(v, [], "2026-12", 12).map((x) => x.monat)).toEqual(["2026-12"]);
  });
  it("Teilzahlung bleibt offen", () => {
    const r = offeneMonate(v, [{ monat: "2026-12", betrag: 400 }], "2026-12", 1);
    expect(r[0].offen).toBe(200);
  });
});
