/**
 * Fiktive Demodaten zum Ausprobieren (nur lokale PGlite-Datenbank):
 *   npm run demo
 */
import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as s from "../src/db/schema";
import { beispielInput } from "../src/lib/calc/beispiel";

async function main() {
  if (process.env.DATABASE_URL) {
    console.error("Demodaten nur für die lokale Datenbank – DATABASE_URL ist gesetzt. Abbruch.");
    process.exit(1);
  }
  const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite");
  fs.mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir);
  const db = drizzle(client, { schema: s });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });

  const heute = new Date();
  const monat = (delta: number) => {
    const d = new Date(heute.getFullYear(), heute.getMonth() + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  };
  const iso = (d: Date) => d.toISOString().slice(0, 10);

  // --- Objekt 1: Wohn- und Geschäftshaus
  const [o1] = await db.insert(s.objekte).values({
    name: "WGH Lindenstraße 4", kuerzel: "LIN4", typ: "WGH", strasse: "Lindenstraße 4", plz: "45127", ort: "Essen",
    baujahr: 1962, kaufdatum: "2019-07-01", kaufpreis: 1_150_000, kaufnebenkosten: 92_000, gebaeudeanteil: 0.78, afaSatz: 0.02,
    verkehrswert: 1_420_000, verkehrswertStichtag: "2026-06-30", verwaltung: "Eigenverwaltung", status: "bestand",
  }).returning();
  const e1 = await db.insert(s.einheiten).values([
    { objektId: o1.id, bezeichnung: "Laden EG", art: "gewerbe", lage: "EG", flaeche: 140, zielmiete: 1900 },
    { objektId: o1.id, bezeichnung: "WE 01", art: "wohnen", lage: "1. OG links", flaeche: 72, zimmer: 3, zielmiete: 650 },
    { objektId: o1.id, bezeichnung: "WE 02", art: "wohnen", lage: "1. OG rechts", flaeche: 68, zimmer: 2.5, zielmiete: 620 },
    { objektId: o1.id, bezeichnung: "WE 03", art: "wohnen", lage: "2. OG links", flaeche: 72, zimmer: 3, zielmiete: 650 },
    { objektId: o1.id, bezeichnung: "WE 04", art: "wohnen", lage: "2. OG rechts", flaeche: 68, zimmer: 2.5, zielmiete: 620 },
    { objektId: o1.id, bezeichnung: "Garage 1", art: "stellplatz", zielmiete: 60 },
  ]).returning();
  const v1 = await db.insert(s.mietvertraege).values([
    { einheitId: e1[0].id, mieter: "Bäckerei Korn GmbH", beginn: "2020-01-01", ende: iso(new Date(heute.getFullYear(), heute.getMonth() + 2, 28)), kaltmiete: 1750, nebenkosten: 350, umsatzsteuer: true, mietart: "index" },
    { einheitId: e1[1].id, mieter: "Familie Yilmaz", beginn: "2016-04-01", kaltmiete: 560, nebenkosten: 190 },
    { einheitId: e1[2].id, mieter: "J. Becker", beginn: "2021-09-01", kaltmiete: 595, nebenkosten: 180 },
    { einheitId: e1[3].id, mieter: "S. Nowak", beginn: "2023-02-01", kaltmiete: 640, nebenkosten: 190, mietart: "staffel" },
    { einheitId: e1[5].id, mieter: "J. Becker", beginn: "2021-09-01", kaltmiete: 55, nebenkosten: 0 },
  ]).returning();
  await db.insert(s.darlehen).values([
    { objektId: o1.id, bank: "Sparkasse", darlehensnummer: "4711-01", ursprungsbetrag: 950_000, auszahlung: "2019-07-01", zinssatz: 0.0135, anfTilgung: 0.025, rateMonat: 3048, zinsbindungBis: iso(new Date(heute.getFullYear() + 1, 5, 30)), restschuld: 742_000, restschuldStichtag: "2025-12-31" },
  ]);
  await db.insert(s.grundschulden).values([{ objektId: o1.id, glaeubiger: "Sparkasse", betrag: 1_000_000, rang: 1, eingetragenAm: "2019-06-15" }]);
  await db.insert(s.kosten).values([
    { objektId: o1.id, kategorie: "grundsteuer", bezeichnung: "Grundsteuer", betrag: 2_400, intervall: "jaehrlich", umlagefaehig: true },
    { objektId: o1.id, kategorie: "versicherung", bezeichnung: "Gebäudeversicherung", betrag: 3_100, intervall: "jaehrlich", umlagefaehig: true },
    { objektId: o1.id, kategorie: "instandhaltung", bezeichnung: "Instandhaltungsrücklage", betrag: 450, intervall: "monatlich", umlagefaehig: false },
    { objektId: o1.id, kategorie: "sonstiges", bezeichnung: "Bankgebühren / Sonstiges", betrag: 40, intervall: "monatlich", umlagefaehig: false },
  ]);

  // --- Objekt 2: MFH in Sanierung
  const [o2] = await db.insert(s.objekte).values({
    name: "MFH Am Stadtpark 9", kuerzel: "SP9", typ: "MFH", strasse: "Am Stadtpark 9", plz: "44787", ort: "Bochum",
    baujahr: 1928, kaufdatum: iso(new Date(heute.getFullYear() - 1, 2, 1)), kaufpreis: 780_000, kaufnebenkosten: 70_000, gebaeudeanteil: 0.7, afaSatz: 0.025,
    verkehrswert: 780_000, verkehrswertStichtag: iso(new Date(heute.getFullYear() - 1, 2, 1)), verwaltung: "Hausverwaltung Ruhr GmbH", status: "sanierung",
  }).returning();
  const e2 = await db.insert(s.einheiten).values(
    Array.from({ length: 8 }, (_, i) => ({ objektId: o2.id, bezeichnung: `WE ${String(i + 1).padStart(2, "0")}`, art: "wohnen" as const, lage: `${Math.floor(i / 2)}. OG ${i % 2 ? "rechts" : "links"}`, flaeche: 64, zimmer: 2.5, zielmiete: 610 })),
  ).returning();
  const v2 = await db.insert(s.mietvertraege).values(
    e2.slice(0, 6).map((e, i) => ({ einheitId: e.id, mieter: ["A. Schulz", "M. Wagner", "K. Hoffmann", "L. Schäfer", "T. Koch", "R. Richter"][i], beginn: `20${12 + i}-0${(i % 9) + 1}-01`, kaltmiete: 480 + i * 15, nebenkosten: 170 })),
  ).returning();
  await db.insert(s.darlehen).values([
    { objektId: o2.id, bank: "Volksbank", darlehensnummer: "VB-88120", ursprungsbetrag: 700_000, auszahlung: iso(new Date(heute.getFullYear() - 1, 2, 1)), zinssatz: 0.0389, anfTilgung: 0.02, rateMonat: 3436, zinsbindungBis: iso(new Date(heute.getFullYear() + 9, 2, 1)), restschuld: 700_000, restschuldStichtag: iso(new Date(heute.getFullYear() - 1, 2, 1)) },
    { objektId: o2.id, bank: "KfW (Volksbank)", darlehensnummer: "KfW-261", ursprungsbetrag: 150_000, zinssatz: 0.0201, anfTilgung: 0.03, rateMonat: 626, zinsbindungBis: iso(new Date(heute.getFullYear() + 9, 2, 1)), restschuld: 150_000, restschuldStichtag: iso(new Date(heute.getFullYear() - 1, 2, 1)) },
  ]);
  await db.insert(s.grundschulden).values([{ objektId: o2.id, glaeubiger: "Volksbank", betrag: 900_000, rang: 1 }]);
  await db.insert(s.kosten).values([
    { objektId: o2.id, kategorie: "hausverwaltung", bezeichnung: "Hausverwaltung (8 × 28 €)", betrag: 224, intervall: "monatlich", umlagefaehig: false },
    { objektId: o2.id, kategorie: "grundsteuer", bezeichnung: "Grundsteuer", betrag: 1_600, intervall: "jaehrlich", umlagefaehig: true },
  ]);
  const [san] = await db.insert(s.sanierungen).values({ objektId: o2.id, titel: "Strangsanierung + Fassade", status: "laufend", budget: 145_000, beginn: iso(new Date(heute.getFullYear(), 0, 15)) }).returning();
  await db.insert(s.sanierungsposten).values([
    { sanierungId: san.id, gewerk: "Sanitär", firma: "Installateur Meier", betrag: 48_500, datum: iso(new Date(heute.getFullYear(), 2, 10)), steuerlich: "erhaltung", bezahlt: true },
    { sanierungId: san.id, gewerk: "Fassade / Gebäudehülle", firma: "Malerbetrieb Krämer", betrag: 31_200, datum: iso(new Date(heute.getFullYear(), 5, 2)), steuerlich: "erhaltung", bezahlt: false },
    { sanierungId: san.id, gewerk: "Elektrik", firma: "Elektro Yildiz", betrag: 18_900, datum: iso(new Date(heute.getFullYear(), 4, 20)), steuerlich: "erhaltung", bezahlt: true },
  ]);

  // Mieteingänge der letzten 3 Monate (ein Rückstand für die Demo)
  for (const v of [...v1, ...v2]) {
    for (const d of [-3, -2, -1]) {
      if (v.mieter === "T. Koch" && d === -1) continue;
      const soll = (v.kaltmiete + v.nebenkosten) * (v.umsatzsteuer ? 1.19 : 1);
      await db.insert(s.zahlungen).values({ mietvertragId: v.id, monat: monat(d), betrag: Math.round(soll * 100) / 100, eingang: `${monat(d)}-03` }).onConflictDoNothing();
    }
  }

  await db.insert(s.kalkulationen).values({ name: "Beispiel-Wohnung (Immocation-Muster)", adresse: "Musterstraße 11, 12345 Musterstadt", input: beispielInput });
  console.log("Demodaten angelegt.");
  await client.close();
}

main();
