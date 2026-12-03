import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EntityForm } from "@/components/EntityForm";
import { LoeschKnopf } from "@/components/LoeschKnopf";
import { Badge, Karte, Kpi, KpiRaster, Ladeanzeige, Leer, Seite, Tabelle, Td } from "@/components/ui";
import { datum, eur, eur2, num, num2, pct } from "@/lib/format";
import {
  kostenProMonat,
  monatKey,
  monateBisZinsbindung,
  rateAufteilung,
  restschuldZinsbindungsende,
  sollMonat,
  vertragAktiv,
} from "@/lib/portfolio";
import { requireUser } from "@/lib/server/auth";
import { kennzahlen, ladeObjekt } from "@/lib/server/daten";
import { ENTITAETEN } from "@/lib/entities";

const ART_REIHENFOLGE = ["gewerbe", "wohnen", "sonstiges", "stellplatz"];
const einheitSortierung = (a: { art: string; bezeichnung: string }, b: { art: string; bezeichnung: string }) =>
  ART_REIHENFOLGE.indexOf(a.art) - ART_REIHENFOLGE.indexOf(b.art) ||
  a.bezeichnung.localeCompare(b.bezeichnung, "de", { numeric: true });

const ART_LABEL: Record<string, string> = { wohnen: "Wohnen", gewerbe: "Gewerbe", stellplatz: "Stellplatz", sonstiges: "Sonstiges" };
const optLabel = (feld: string, wert: string) =>
  ENTITAETEN.kosten.felder.find((f) => f.name === feld)?.optionen?.find((o) => o.wert === wert)?.label ?? wert;

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const id = Number((await params).id);
  const o = Number.isFinite(id) ? await ladeObjekt(id) : undefined;
  if (!o) notFound();
  const monat = monatKey();
  const k = kennzahlen(o, monat);

  // 15 %-Grenze (anschaffungsnahe Herstellungskosten, § 6 Abs. 1 Nr. 1a EStG)
  const kaufdatum = o.kaufdatum ? new Date(o.kaufdatum) : null;
  const grenzeEnde = kaufdatum ? new Date(kaufdatum.getFullYear() + 3, kaufdatum.getMonth(), kaufdatum.getDate()) : null;
  const grenze =
    o.kaufpreis && o.gebaeudeanteil ? 0.15 * o.gebaeudeanteil * (o.kaufpreis + (o.kaufnebenkosten ?? 0)) * 1.19 : null;
  const erhaltung3J = o.sanierungen
    .flatMap((s) => s.posten)
    .filter((p) => p.steuerlich === "erhaltung" && p.datum && kaufdatum && grenzeEnde && new Date(p.datum) >= kaufdatum && new Date(p.datum) < grenzeEnde)
    .reduce((s, p) => s + p.betrag, 0);
  const grenzeAktiv = grenzeEnde && grenzeEnde > new Date();

  return (
    <Seite
      titel={o.name}
      unter={
        <span className="flex flex-wrap items-center gap-2">
          {[o.strasse, [o.plz, o.ort].filter(Boolean).join(" ")].filter(Boolean).join(", ") || "Keine Adresse"}
          <Badge>{o.typ}</Badge>
          {o.kuerzel && <Badge ton="info">{o.kuerzel}</Badge>}
        </span>
      }
      aktionen={<LoeschKnopf entitaet="objekt" id={o.id} zurueck="/objekte" label="Objekt löschen" />}
    >
      <KpiRaster>
        <Kpi label="Einheiten" wert={`${k.einheitenVermietet} / ${k.einheitenGesamt}`} unter={`vermietet · ${num(k.flaecheGesamt)} m²`} />
        <Kpi label="Kaltmiete / Monat" wert={eur(k.kaltmieteMonat)} unter={k.kaltmieteGewerbe > 0 ? `davon Gewerbe ${eur(k.kaltmieteGewerbe)}` : undefined} />
        <Kpi label="Kapitaldienst / Monat" wert={eur(k.kapitaldienstMonat)} unter={`Zins ${eur(k.zinsenMonat)} · Tilg. ${eur(k.tilgungMonat)}`} />
        <Kpi label="Cashflow / Monat" wert={eur(k.cashflowMonat)} unter="nach n. u. Kosten und Kapitaldienst" ton={k.cashflowMonat >= 0 ? "gut" : "schlecht"} />
        <Kpi label="Restschuld" wert={eur(k.restschuld)} unter={`LTV ${pct(k.ltv)}`} />
        <Kpi label="Freie Grundschuld" wert={eur(k.freieGrundschuld)} unter={`Grundschulden ${eur(k.grundschulden)}`} ton={k.freieGrundschuld > 0 ? "gut" : undefined} />
        <Kpi label="Wert" wert={eur(k.wert)} unter={o.verkehrswertStichtag ? `per ${datum(o.verkehrswertStichtag)}` : "Kaufpreis"} />
        <Kpi label="Nettovermögen" wert={eur(k.nettovermoegen)} />
        <Kpi label="Bruttorendite" wert={pct(k.bruttorendite)} unter="Jahreskaltmiete / Kaufpreis" />
        <Kpi label="DSCR" wert={num2(k.dscr)} ton={k.dscr == null ? undefined : k.dscr < 1 ? "schlecht" : k.dscr < 1.2 ? "warn" : "gut"} />
      </KpiRaster>

      {/* ---------------------------------------------------------- Einheiten */}
      <Karte titel={`Einheiten & Mietverträge (${o.einheiten.length})`} aktion={<EntityForm entitaet="einheit" parentId={o.id} klein />}>
        {o.einheiten.length === 0 ? (
          <Leer>Noch keine Einheiten. Lege Wohnungen, Gewerbeflächen und Stellplätze an.</Leer>
        ) : (
          <div className="space-y-3">
            {[...o.einheiten].sort(einheitSortierung).map((e) => {
              const aktiv = e.mietvertraege.find((v) => vertragAktiv(v, monat));
              const weitere = e.mietvertraege.filter((v) => v !== aktiv);
              return (
                <div key={e.id} className="rounded-lg border border-slate-200 p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 font-medium">
                        {e.bezeichnung}
                        <Badge ton={e.art === "gewerbe" ? "info" : "neutral"}>{ART_LABEL[e.art] ?? e.art}</Badge>
                        {!aktiv && <Badge ton="warn">Leerstand</Badge>}
                      </div>
                      <div className="text-xs text-slate-500">
                        {[e.lage, e.flaeche ? `${num(e.flaeche)} m²` : null, e.zimmer ? `${num(e.zimmer)} Zi.` : null, e.zielmiete ? `Zielmiete ${eur(e.zielmiete)}` : null]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <EntityForm entitaet="mietvertrag" parentId={e.id} klein knopf="+ Mietvertrag" />
                      <EntityForm entitaet="einheit" id={e.id} werte={e} klein />
                      <LoeschKnopf entitaet="einheit" id={e.id} />
                    </div>
                  </div>
                  {[aktiv, ...weitere].filter(Boolean).length > 0 && (
                    <div className="mt-2 space-y-2">
                      {[aktiv, ...weitere].filter((v): v is NonNullable<typeof v> => Boolean(v)).map((v) => (
                        <div key={v.id} className={`flex flex-wrap items-center justify-between gap-2 rounded-md px-3 py-2 text-sm ${v === aktiv ? "bg-emerald-50" : "bg-slate-50 text-slate-500"}`}>
                          <div>
                            <span className="font-medium">{v.mieter}</span>{" "}
                            <span className="text-xs">
                              seit {datum(v.beginn)}
                              {v.ende ? ` bis ${datum(v.ende)}` : ""} · {v.mietart}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 tabular-nums">
                            <span>Kalt {eur2(v.kaltmiete)}</span>
                            <span>NK {eur2(v.nebenkosten)}</span>
                            {v.umsatzsteuer && <Badge ton="info">+USt</Badge>}
                            <span className="font-medium">Soll {eur2(sollMonat(v))}</span>
                            {e.flaeche ? <span className="text-xs text-slate-500">{eur2(v.kaltmiete / e.flaeche)}/m²</span> : null}
                            <EntityForm entitaet="mietvertrag" id={v.id} werte={v} klein />
                            <LoeschKnopf entitaet="mietvertrag" id={v.id} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Karte>

      {/* ---------------------------------------------------------- Finanzierung */}
      <div className="grid gap-6">
        <Karte titel="Darlehen" aktion={<EntityForm entitaet="darlehen" parentId={o.id} klein />}>
          {o.darlehen.length === 0 ? (
            <Leer>Keine Darlehen erfasst.</Leer>
          ) : (
            <Tabelle kopf={["Bank", "Zins", "Rate/M", "davon Zins", "Restschuld heute", "Zinsbindung", "RS bei Ablauf", ""]}>
              {o.darlehen.map((d) => {
                const a = rateAufteilung(d);
                const m = monateBisZinsbindung(d);
                return (
                  <tr key={d.id}>
                    <Td links>
                      <div className="font-medium">{d.bank}</div>
                      <div className="text-xs text-slate-500">{d.darlehensnummer ?? ""} · urspr. {eur(d.ursprungsbetrag)}</div>
                    </Td>
                    <Td>{pct(d.zinssatz)}</Td>
                    <Td>{eur2(d.rateMonat)}</Td>
                    <Td>{eur2(a.zinsen)}</Td>
                    <Td>{eur(a.restschuld)}</Td>
                    <Td>
                      {d.zinsbindungBis ? (
                        <span className="inline-flex items-center gap-1">
                          {datum(d.zinsbindungBis)}
                          {m !== null && m <= 24 && <Badge ton={m <= 12 ? "schlecht" : "warn"}>{m} M.</Badge>}
                        </span>
                      ) : (
                        "–"
                      )}
                    </Td>
                    <Td>{eur(restschuldZinsbindungsende(d))}</Td>
                    <Td>
                      <span className="inline-flex gap-2">
                        <EntityForm entitaet="darlehen" id={d.id} werte={d} klein />
                        <LoeschKnopf entitaet="darlehen" id={d.id} />
                      </span>
                    </Td>
                  </tr>
                );
              })}
            </Tabelle>
          )}
        </Karte>
        <Karte titel="Grundbuch Abt. III" aktion={<EntityForm entitaet="grundschuld" parentId={o.id} klein />}>
          {o.grundschulden.length === 0 ? (
            <Leer>Keine Grundschulden erfasst.</Leer>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {o.grundschulden.map((g) => (
                <li key={g.id} className="flex items-center justify-between gap-2 py-2">
                  <div>
                    <div className="font-medium">
                      {g.rang ? `Nr. ${g.rang} · ` : ""}
                      {g.glaeubiger}
                    </div>
                    <div className="text-xs text-slate-500">{g.eingetragenAm ? `eingetragen ${datum(g.eingetragenAm)}` : ""}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums">{eur(g.betrag)}</span>
                    <EntityForm entitaet="grundschuld" id={g.id} werte={g} klein />
                    <LoeschKnopf entitaet="grundschuld" id={g.id} />
                  </div>
                </li>
              ))}
              <li className="flex justify-between py-2 font-semibold">
                <span>Summe / frei</span>
                <span className="tabular-nums">
                  {eur(k.grundschulden)} / {eur(k.freieGrundschuld)}
                </span>
              </li>
            </ul>
          )}
        </Karte>
      </div>

      {/* ---------------------------------------------------------- Kosten */}
      <Karte titel="Laufende Kosten & Verwaltung" aktion={<EntityForm entitaet="kosten" parentId={o.id} klein />}>
        {o.kosten.length === 0 ? (
          <Leer>Keine laufenden Kosten erfasst (Hausverwaltung, Versicherung, Grundsteuer …).</Leer>
        ) : (
          <Tabelle
            kopf={["Kosten", "Kategorie", "Betrag", "Intervall", "pro Monat", "umlagefähig", ""]}
            fuss={
              <tr>
                <Td links>Summe nicht umlagefähig / umlagefähig</Td>
                <Td>{""}</Td>
                <Td>{""}</Td>
                <Td>{""}</Td>
                <Td>
                  {eur2(k.kostenNichtUmlagefaehigMonat)} / {eur2(k.kostenUmlagefaehigMonat)}
                </Td>
                <Td>{""}</Td>
                <Td>{""}</Td>
              </tr>
            }
          >
            {o.kosten.map((c) => (
              <tr key={c.id}>
                <Td links>{c.bezeichnung}</Td>
                <Td>{optLabel("kategorie", c.kategorie)}</Td>
                <Td>{eur2(c.betrag)}</Td>
                <Td>{c.intervall}</Td>
                <Td>{eur2(kostenProMonat(c))}</Td>
                <Td>{c.umlagefaehig ? "ja" : "nein"}</Td>
                <Td>
                  <span className="inline-flex gap-2">
                    <EntityForm entitaet="kosten" id={c.id} werte={c} klein />
                    <LoeschKnopf entitaet="kosten" id={c.id} />
                  </span>
                </Td>
              </tr>
            ))}
          </Tabelle>
        )}
      </Karte>

      {/* ---------------------------------------------------------- Sanierung */}
      <Karte titel="Sanierung" aktion={<EntityForm entitaet="sanierung" parentId={o.id} klein />}>
        {grenze !== null && kaufdatum && (
          <div className={`mb-4 rounded-lg px-4 py-3 text-sm ${erhaltung3J > grenze ? "bg-red-50 text-red-800" : grenzeAktiv ? "bg-amber-50 text-amber-900" : "bg-slate-50 text-slate-600"}`}>
            <strong>15 %-Grenze (anschaffungsnahe Herstellungskosten):</strong> Erhaltungsaufwand bis {datum(grenzeEnde)} bisher{" "}
            {eur(erhaltung3J)} von max. {eur(grenze)} brutto ({pct(grenze > 0 ? erhaltung3J / grenze : 0)}).{" "}
            {erhaltung3J > grenze
              ? "Überschritten – die Kosten sind voraussichtlich nicht sofort abziehbar, sondern über die AfA zu verteilen. Steuerberater einbeziehen."
              : grenzeAktiv
                ? `Noch ${eur(grenze - erhaltung3J)} Spielraum.`
                : "Frist abgelaufen."}
          </div>
        )}
        {o.sanierungen.length === 0 ? (
          <Leer>Keine Sanierungsprojekte.</Leer>
        ) : (
          <ul className="space-y-2">
            {o.sanierungen.map((s) => {
              const ist = s.posten.reduce((x, p) => x + p.betrag, 0);
              return (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm">
                  <Link href={`/sanierung/${s.id}`} className="font-medium text-teal-800 hover:underline">
                    {s.titel}
                  </Link>
                  <span className="flex items-center gap-3 tabular-nums">
                    <Badge ton={s.status === "abgeschlossen" ? "gut" : s.status === "laufend" ? "warn" : "neutral"}>{s.status}</Badge>
                    Ist {eur(ist)} / Budget {eur(s.budget)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Karte>

      <Karte titel="Stammdaten" aktion={<EntityForm entitaet="objekt" id={o.id} werte={o} klein />}>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm md:grid-cols-4">
          {[
            ["Kaufdatum", datum(o.kaufdatum)],
            ["Kaufpreis", eur(o.kaufpreis)],
            ["Kaufnebenkosten", eur(o.kaufnebenkosten)],
            ["Baujahr", o.baujahr ?? "–"],
            ["Grundstück", o.grundstuecksflaeche ? `${num(o.grundstuecksflaeche)} m²` : "–"],
            ["Gebäudeanteil", pct(o.gebaeudeanteil)],
            ["AfA-Satz", pct(o.afaSatz)],
            ["AfA p. a.", o.kaufpreis && o.gebaeudeanteil && o.afaSatz ? eur(o.gebaeudeanteil * (o.kaufpreis + (o.kaufnebenkosten ?? 0)) * o.afaSatz) : "–"],
            ["Hausverwaltung", o.verwaltung ?? "–"],
            ["Status", o.status],
          ].map(([l, v]) => (
            <div key={String(l)}>
              <dt className="text-xs text-slate-500">{l}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>
        {o.notizen && <p className="mt-4 whitespace-pre-wrap text-sm text-slate-600">{o.notizen}</p>}
      </Karte>
    </Seite>
  );
}

export default function Page(props: PageProps<"/objekte/[id]">) {
  return (
    <Suspense fallback={<Ladeanzeige />}>
      <Detail params={props.params} />
    </Suspense>
  );
}
