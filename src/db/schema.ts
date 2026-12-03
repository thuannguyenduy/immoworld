import { relations } from "drizzle-orm";
import {
  boolean,
  date,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { KalkulationInput } from "@/lib/calc/types";

const geld = (name: string) => numeric(name, { precision: 14, scale: 2, mode: "number" });
const prozent = (name: string) => numeric(name, { precision: 9, scale: 6, mode: "number" });
const created = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();

// ---------------------------------------------------------------- Benutzer

export const benutzer = pgTable("benutzer", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwortHash: text("passwort_hash").notNull(),
  createdAt: created(),
});

export const sitzungen = pgTable("sitzungen", {
  token: text("token").primaryKey(),
  benutzerId: integer("benutzer_id")
    .notNull()
    .references(() => benutzer.id, { onDelete: "cascade" }),
  ablauf: timestamp("ablauf", { withTimezone: true }).notNull(),
});

// ---------------------------------------------------------------- Objekte

export const objekte = pgTable("objekte", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  kuerzel: text("kuerzel"),
  strasse: text("strasse"),
  plz: text("plz"),
  ort: text("ort"),
  /** MFH, WGH (Wohn- und Geschäftshaus), Gewerbe, ETW, EFH, Sonstiges */
  typ: text("typ").notNull().default("MFH"),
  baujahr: integer("baujahr"),
  grundstuecksflaeche: numeric("grundstuecksflaeche", { precision: 10, scale: 2, mode: "number" }),
  kaufdatum: date("kaufdatum"),
  kaufpreis: geld("kaufpreis"),
  kaufnebenkosten: geld("kaufnebenkosten"),
  gebaeudeanteil: prozent("gebaeudeanteil"),
  afaSatz: prozent("afa_satz"),
  verkehrswert: geld("verkehrswert"),
  verkehrswertStichtag: date("verkehrswert_stichtag"),
  /** Hausverwaltung / WEG-Verwaltung */
  verwaltung: text("verwaltung"),
  status: text("status").notNull().default("bestand"),
  notizen: text("notizen"),
  createdAt: created(),
});

/** Wohnen, Gewerbe, Stellplatz, Sonstiges */
export const EINHEIT_ARTEN = ["wohnen", "gewerbe", "stellplatz", "sonstiges"] as const;
export type EinheitArt = (typeof EINHEIT_ARTEN)[number];

export const einheiten = pgTable("einheiten", {
  id: serial("id").primaryKey(),
  objektId: integer("objekt_id")
    .notNull()
    .references(() => objekte.id, { onDelete: "cascade" }),
  bezeichnung: text("bezeichnung").notNull(),
  art: text("art").$type<EinheitArt>().notNull().default("wohnen"),
  lage: text("lage"),
  flaeche: numeric("flaeche", { precision: 10, scale: 2, mode: "number" }),
  zimmer: numeric("zimmer", { precision: 4, scale: 1, mode: "number" }),
  /** Markt-/Zielmiete netto kalt (für Leerstandsbewertung) */
  zielmiete: geld("zielmiete"),
  notizen: text("notizen"),
  createdAt: created(),
});

// ---------------------------------------------------------------- Mietverträge & Zahlungen

export const mietvertraege = pgTable("mietvertraege", {
  id: serial("id").primaryKey(),
  einheitId: integer("einheit_id")
    .notNull()
    .references(() => einheiten.id, { onDelete: "cascade" }),
  mieter: text("mieter").notNull(),
  kontakt: text("kontakt"),
  beginn: date("beginn").notNull(),
  ende: date("ende"),
  kaltmiete: geld("kaltmiete").notNull(),
  nebenkosten: geld("nebenkosten").notNull().default(0),
  /** Gewerbe: Umsatzsteuer auf Miete (Option nach § 9 UStG) */
  umsatzsteuer: boolean("umsatzsteuer").notNull().default(false),
  kaution: geld("kaution"),
  /** fest, index, staffel */
  mietart: text("mietart").notNull().default("fest"),
  notizen: text("notizen"),
  createdAt: created(),
});

export const zahlungen = pgTable(
  "zahlungen",
  {
    id: serial("id").primaryKey(),
    mietvertragId: integer("mietvertrag_id")
      .notNull()
      .references(() => mietvertraege.id, { onDelete: "cascade" }),
    /** Sollmonat im Format YYYY-MM */
    monat: text("monat").notNull(),
    betrag: geld("betrag").notNull(),
    eingang: date("eingang"),
    notiz: text("notiz"),
    createdAt: created(),
  },
  (t) => [uniqueIndex("zahlung_vertrag_monat").on(t.mietvertragId, t.monat)],
);

// ---------------------------------------------------------------- Finanzierung

export const darlehen = pgTable("darlehen", {
  id: serial("id").primaryKey(),
  objektId: integer("objekt_id")
    .notNull()
    .references(() => objekte.id, { onDelete: "cascade" }),
  bank: text("bank").notNull(),
  darlehensnummer: text("darlehensnummer"),
  ursprungsbetrag: geld("ursprungsbetrag").notNull(),
  auszahlung: date("auszahlung"),
  zinssatz: prozent("zinssatz").notNull(),
  anfTilgung: prozent("anf_tilgung"),
  /** Monatliche Rate (Zins + Tilgung) */
  rateMonat: geld("rate_monat").notNull(),
  zinsbindungBis: date("zinsbindung_bis"),
  /** Restschuld laut letztem Kontoauszug */
  restschuld: geld("restschuld").notNull(),
  restschuldStichtag: date("restschuld_stichtag").notNull(),
  notizen: text("notizen"),
  createdAt: created(),
});

/** Grundschulden (Grundbuch, Abteilung III) */
export const grundschulden = pgTable("grundschulden", {
  id: serial("id").primaryKey(),
  objektId: integer("objekt_id")
    .notNull()
    .references(() => objekte.id, { onDelete: "cascade" }),
  glaeubiger: text("glaeubiger").notNull(),
  betrag: geld("betrag").notNull(),
  rang: integer("rang"),
  eingetragenAm: date("eingetragen_am"),
  notizen: text("notizen"),
  createdAt: created(),
});

// ---------------------------------------------------------------- Kosten

export const KOSTEN_KATEGORIEN = [
  "hausverwaltung",
  "hausgeld",
  "grundsteuer",
  "versicherung",
  "instandhaltung",
  "energie",
  "sonstiges",
] as const;
export const INTERVALLE = ["monatlich", "quartalsweise", "jaehrlich"] as const;

/** Laufende Bewirtschaftungs- und Verwaltungskosten */
export const kosten = pgTable("kosten", {
  id: serial("id").primaryKey(),
  objektId: integer("objekt_id")
    .notNull()
    .references(() => objekte.id, { onDelete: "cascade" }),
  kategorie: text("kategorie").notNull(),
  bezeichnung: text("bezeichnung").notNull(),
  betrag: geld("betrag").notNull(),
  intervall: text("intervall").notNull().default("monatlich"),
  umlagefaehig: boolean("umlagefaehig").notNull().default(false),
  createdAt: created(),
});

// ---------------------------------------------------------------- Sanierung

export const sanierungen = pgTable("sanierungen", {
  id: serial("id").primaryKey(),
  objektId: integer("objekt_id")
    .notNull()
    .references(() => objekte.id, { onDelete: "cascade" }),
  einheitId: integer("einheit_id").references(() => einheiten.id, { onDelete: "set null" }),
  titel: text("titel").notNull(),
  /** geplant, laufend, abgeschlossen */
  status: text("status").notNull().default("geplant"),
  budget: geld("budget").notNull().default(0),
  beginn: date("beginn"),
  ende: date("ende"),
  notizen: text("notizen"),
  createdAt: created(),
});

export const sanierungsposten = pgTable("sanierungsposten", {
  id: serial("id").primaryKey(),
  sanierungId: integer("sanierung_id")
    .notNull()
    .references(() => sanierungen.id, { onDelete: "cascade" }),
  gewerk: text("gewerk").notNull(),
  firma: text("firma"),
  betrag: geld("betrag").notNull(),
  datum: date("datum"),
  /** erhaltung (sofort abziehbar) oder herstellung (aktivieren) */
  steuerlich: text("steuerlich").notNull().default("erhaltung"),
  bezahlt: boolean("bezahlt").notNull().default(false),
  createdAt: created(),
});

// ---------------------------------------------------------------- Ankaufskalkulationen

export const kalkulationen = pgTable("kalkulationen", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  adresse: text("adresse"),
  /** offen, gekauft, abgelehnt */
  status: text("status").notNull().default("offen"),
  input: jsonb("input").$type<KalkulationInput>().notNull(),
  objektId: integer("objekt_id").references(() => objekte.id, { onDelete: "set null" }),
  createdAt: created(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// ---------------------------------------------------------------- Relationen

export const objekteRelations = relations(objekte, ({ many }) => ({
  einheiten: many(einheiten),
  darlehen: many(darlehen),
  grundschulden: many(grundschulden),
  kosten: many(kosten),
  sanierungen: many(sanierungen),
}));

export const einheitenRelations = relations(einheiten, ({ one, many }) => ({
  objekt: one(objekte, { fields: [einheiten.objektId], references: [objekte.id] }),
  mietvertraege: many(mietvertraege),
}));

export const mietvertraegeRelations = relations(mietvertraege, ({ one, many }) => ({
  einheit: one(einheiten, { fields: [mietvertraege.einheitId], references: [einheiten.id] }),
  zahlungen: many(zahlungen),
}));

export const zahlungenRelations = relations(zahlungen, ({ one }) => ({
  mietvertrag: one(mietvertraege, { fields: [zahlungen.mietvertragId], references: [mietvertraege.id] }),
}));

export const darlehenRelations = relations(darlehen, ({ one }) => ({
  objekt: one(objekte, { fields: [darlehen.objektId], references: [objekte.id] }),
}));

export const grundschuldenRelations = relations(grundschulden, ({ one }) => ({
  objekt: one(objekte, { fields: [grundschulden.objektId], references: [objekte.id] }),
}));

export const kostenRelations = relations(kosten, ({ one }) => ({
  objekt: one(objekte, { fields: [kosten.objektId], references: [objekte.id] }),
}));

export const sanierungenRelations = relations(sanierungen, ({ one, many }) => ({
  objekt: one(objekte, { fields: [sanierungen.objektId], references: [objekte.id] }),
  einheit: one(einheiten, { fields: [sanierungen.einheitId], references: [einheiten.id] }),
  posten: many(sanierungsposten),
}));

export const sanierungspostenRelations = relations(sanierungsposten, ({ one }) => ({
  sanierung: one(sanierungen, { fields: [sanierungsposten.sanierungId], references: [sanierungen.id] }),
}));
