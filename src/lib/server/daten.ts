import "server-only";
import { asc, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { objektKennzahlen, type ObjektDaten } from "@/lib/portfolio";

export async function ladeObjekteVoll() {
  const db = await getDb();
  return db.query.objekte.findMany({
    orderBy: [asc(schema.objekte.name)],
    with: {
      einheiten: { orderBy: [asc(schema.einheiten.bezeichnung)], with: { mietvertraege: { orderBy: [desc(schema.mietvertraege.beginn)], with: { zahlungen: true } } } },
      darlehen: { orderBy: [asc(schema.darlehen.bank)] },
      grundschulden: { orderBy: [asc(schema.grundschulden.rang)] },
      kosten: { orderBy: [asc(schema.kosten.kategorie)] },
      sanierungen: { orderBy: [desc(schema.sanierungen.createdAt)], with: { posten: true } },
    },
  });
}

export type ObjektVoll = Awaited<ReturnType<typeof ladeObjekteVoll>>[number];

export async function ladeObjekt(id: number) {
  const db = await getDb();
  return db.query.objekte.findFirst({
    where: eq(schema.objekte.id, id),
    with: {
      einheiten: { orderBy: [asc(schema.einheiten.bezeichnung)], with: { mietvertraege: { orderBy: [desc(schema.mietvertraege.beginn)], with: { zahlungen: true } } } },
      darlehen: { orderBy: [asc(schema.darlehen.bank)] },
      grundschulden: { orderBy: [asc(schema.grundschulden.rang)] },
      kosten: { orderBy: [asc(schema.kosten.kategorie)] },
      sanierungen: { orderBy: [desc(schema.sanierungen.createdAt)], with: { posten: true } },
    },
  });
}

/** Wandelt DB-Daten in das Format der Kennzahlen-Funktionen. */
export function alsObjektDaten(o: ObjektVoll): ObjektDaten {
  return {
    kaufpreis: o.kaufpreis,
    kaufnebenkosten: o.kaufnebenkosten,
    verkehrswert: o.verkehrswert,
    einheiten: o.einheiten.map((e) => ({
      art: e.art,
      flaeche: e.flaeche,
      zielmiete: e.zielmiete,
      mietvertraege: e.mietvertraege.map((v) => ({
        id: v.id,
        beginn: v.beginn,
        ende: v.ende,
        kaltmiete: v.kaltmiete,
        nebenkosten: v.nebenkosten,
        umsatzsteuer: v.umsatzsteuer,
      })),
    })),
    darlehen: o.darlehen.map((d) => ({
      zinssatz: d.zinssatz,
      rateMonat: d.rateMonat,
      restschuld: d.restschuld,
      restschuldStichtag: d.restschuldStichtag,
      zinsbindungBis: d.zinsbindungBis,
    })),
    grundschulden: o.grundschulden,
    kosten: o.kosten,
  };
}

export function kennzahlen(o: ObjektVoll, monat?: string) {
  return objektKennzahlen(alsObjektDaten(o), monat);
}

export async function ladeKalkulationen() {
  const db = await getDb();
  return db.select().from(schema.kalkulationen).orderBy(desc(schema.kalkulationen.updatedAt));
}

export async function ladeKalkulation(id: number) {
  const db = await getDb();
  const [k] = await db.select().from(schema.kalkulationen).where(eq(schema.kalkulationen.id, id));
  return k ?? null;
}
