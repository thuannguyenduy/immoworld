"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb, schema } from "@/db";
import { ENTITAETEN, type EntitaetName } from "@/lib/entities";
import { parseZahl } from "@/lib/format";
import type { KalkulationInput } from "@/lib/calc/types";
import { berechne } from "@/lib/calc/engine";
import {
  beendeSitzung,
  erstelleSitzung,
  pruefePasswort,
  requireUser,
} from "@/lib/server/auth";

const TABELLEN = {
  objekt: { tabelle: schema.objekte, parent: null },
  einheit: { tabelle: schema.einheiten, parent: "objektId" },
  mietvertrag: { tabelle: schema.mietvertraege, parent: "einheitId" },
  darlehen: { tabelle: schema.darlehen, parent: "objektId" },
  grundschuld: { tabelle: schema.grundschulden, parent: "objektId" },
  kosten: { tabelle: schema.kosten, parent: "objektId" },
  sanierung: { tabelle: schema.sanierungen, parent: "objektId" },
  sanierungsposten: { tabelle: schema.sanierungsposten, parent: "sanierungId" },
} as const;

export type FormStatus = { fehler?: string; ok?: boolean; eingabe?: Record<string, string> };

/** Eingaben zurückgeben, damit das Formular nach einem Fehler nicht geleert wird. */
const eingabeVon = (fd: FormData) =>
  Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string") as [string, string][]);

function werteAusFormular(entitaet: EntitaetName, fd: FormData): Record<string, unknown> | string {
  const werte: Record<string, unknown> = {};
  for (const f of ENTITAETEN[entitaet].felder) {
    const raw = fd.get(f.name);
    let v: unknown;
    switch (f.typ) {
      case "checkbox":
        v = raw === "on";
        break;
      case "zahl":
      case "geld":
        v = parseZahl(raw);
        break;
      case "prozent": {
        const n = parseZahl(raw);
        v = n == null ? null : n / 100;
        break;
      }
      case "auswahl":
        v = raw ? String(raw) : (f.optionen?.[0]?.wert ?? null);
        break;
      default:
        v = raw == null || String(raw).trim() === "" ? null : String(raw).trim();
    }
    if (v === null && "standard" in f && f.standard !== undefined) v = f.standard;
    if (f.pflicht && (v === null || v === "")) return `Bitte „${f.label}“ ausfüllen.`;
    werte[f.name] = v;
  }
  return werte;
}

/** Generisches Anlegen/Bearbeiten für alle Stammdaten. */
export async function speichern(
  entitaet: EntitaetName,
  id: number | null,
  parentId: number | null,
  _prev: FormStatus,
  fd: FormData,
): Promise<FormStatus> {
  await requireUser();
  const cfg = TABELLEN[entitaet];
  if (!cfg) return { fehler: "Unbekannter Datentyp." };
  const werte = werteAusFormular(entitaet, fd);
  if (typeof werte === "string") return { fehler: werte, eingabe: eingabeVon(fd) };

  const db = await getDb();
  // Tabellen sind strukturell verschieden; die Felder sind über ENTITAETEN validiert.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const t = cfg.tabelle as any;
  let neueId = id;
  try {
    if (id) {
      await db.update(t).set(werte).where(eq(t.id, id));
    } else {
      if (cfg.parent) {
        if (!parentId) return { fehler: "Zuordnung fehlt." };
        werte[cfg.parent] = parentId;
      }
      const [row] = await db.insert(t).values(werte).returning({ id: t.id });
      neueId = row.id;
    }
  } catch (e) {
    console.error("Speichern fehlgeschlagen", entitaet, e);
    return { fehler: "Speichern fehlgeschlagen – bitte Eingaben prüfen.", eingabe: eingabeVon(fd) };
  }
  revalidatePath("/", "layout");
  if (entitaet === "objekt" && !id) redirect(`/objekte/${neueId}`);
  return { ok: true };
}

export async function loeschen(entitaet: EntitaetName, id: number, zurueck?: string) {
  await requireUser();
  const cfg = TABELLEN[entitaet];
  const db = await getDb();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const t = cfg.tabelle as any;
  await db.delete(t).where(eq(t.id, id));
  revalidatePath("/", "layout");
  if (zurueck) redirect(zurueck);
}

// ---------------------------------------------------------------- Mieteingänge

export async function zahlungErfassen(fd: FormData) {
  await requireUser();
  const mietvertragId = Number(fd.get("mietvertragId"));
  const monat = String(fd.get("monat"));
  const betrag = parseZahl(fd.get("betrag"));
  const eingang = (fd.get("eingang") as string) || new Date().toISOString().slice(0, 10);
  if (!mietvertragId || !/^\d{4}-\d{2}$/.test(monat) || betrag == null) return;
  const db = await getDb();
  await db
    .insert(schema.zahlungen)
    .values({ mietvertragId, monat, betrag, eingang })
    .onConflictDoUpdate({
      target: [schema.zahlungen.mietvertragId, schema.zahlungen.monat],
      set: { betrag, eingang },
    });
  revalidatePath("/", "layout");
}

export async function zahlungLoeschen(fd: FormData) {
  await requireUser();
  const db = await getDb();
  await db
    .delete(schema.zahlungen)
    .where(
      and(
        eq(schema.zahlungen.mietvertragId, Number(fd.get("mietvertragId"))),
        eq(schema.zahlungen.monat, String(fd.get("monat"))),
      ),
    );
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------- Ankaufskalkulation

export async function kalkulationSpeichern(
  id: number | null,
  name: string,
  adresse: string,
  input: KalkulationInput,
): Promise<{ id: number }> {
  await requireUser();
  berechne(input); // validiert, dass die Eingaben rechenbar sind
  const db = await getDb();
  if (id) {
    await db
      .update(schema.kalkulationen)
      .set({ name, adresse, input, updatedAt: new Date() })
      .where(eq(schema.kalkulationen.id, id));
    revalidatePath("/kalkulationen", "layout");
    return { id };
  }
  const [row] = await db
    .insert(schema.kalkulationen)
    .values({ name: name || "Neue Kalkulation", adresse, input })
    .returning({ id: schema.kalkulationen.id });
  revalidatePath("/kalkulationen", "layout");
  return { id: row.id };
}

export async function kalkulationStatus(id: number, status: string) {
  await requireUser();
  const db = await getDb();
  await db.update(schema.kalkulationen).set({ status }).where(eq(schema.kalkulationen.id, id));
  revalidatePath("/kalkulationen", "layout");
}

/** Gekauftes Objekt aus der Kalkulation in den Bestand übernehmen. */
export async function kalkulationUebernehmen(id: number) {
  await requireUser();
  const db = await getDb();
  const [k] = await db.select().from(schema.kalkulationen).where(eq(schema.kalkulationen.id, id));
  if (!k) return;
  if (k.objektId) redirect(`/objekte/${k.objektId}`);
  const e = berechne(k.input);
  const heute = new Date().toISOString().slice(0, 10);
  const [o] = await db
    .insert(schema.objekte)
    .values({
      name: k.name,
      strasse: k.adresse,
      kaufdatum: `${k.input.kaufjahr}-01-01`,
      kaufpreis: k.input.kaufpreis,
      kaufnebenkosten: e.nebenkostenSumme,
      gebaeudeanteil: k.input.gebaeudeanteil,
      afaSatz: k.input.afaSatz,
      verkehrswert: k.input.kaufpreis,
      verkehrswertStichtag: heute,
      status: "bestand",
    })
    .returning({ id: schema.objekte.id });
  for (const d of k.input.darlehen.filter((d) => d.betrag > 0)) {
    await db.insert(schema.darlehen).values({
      objektId: o.id,
      bank: d.bezeichnung,
      ursprungsbetrag: d.betrag,
      zinssatz: d.zinssatz,
      anfTilgung: d.tilgung,
      rateMonat: Math.round(((d.zinssatz + d.tilgung) * d.betrag) / 12 * 100) / 100,
      zinsbindungBis: d.zinsbindungBis ? `${d.zinsbindungBis}-12-31` : null,
      restschuld: d.betrag,
      restschuldStichtag: heute,
    });
  }
  await db
    .update(schema.kalkulationen)
    .set({ status: "gekauft", objektId: o.id })
    .where(eq(schema.kalkulationen.id, id));
  revalidatePath("/", "layout");
  redirect(`/objekte/${o.id}`);
}

export async function kalkulationLoeschen(id: number) {
  await requireUser();
  const db = await getDb();
  await db.delete(schema.kalkulationen).where(eq(schema.kalkulationen.id, id));
  revalidatePath("/kalkulationen", "layout");
  redirect("/kalkulationen");
}

// ---------------------------------------------------------------- Login

export async function anmelden(_prev: FormStatus, fd: FormData): Promise<FormStatus> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const passwort = String(fd.get("passwort") ?? "");
  const db = await getDb();
  const [u] = await db.select().from(schema.benutzer).where(eq(schema.benutzer.email, email));
  if (!u || !(await pruefePasswort(passwort, u.passwortHash))) {
    return { fehler: "E-Mail oder Passwort falsch.", eingabe: { email } };
  }
  await erstelleSitzung(u.id);
  redirect("/");
}

export async function abmelden() {
  await beendeSitzung();
  redirect("/login");
}
