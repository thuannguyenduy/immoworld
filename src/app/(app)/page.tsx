import Link from "next/link";
import { Suspense } from "react";
import { Badge, Karte, Knopf, Kpi, KpiRaster, Ladeanzeige, Leer, Seite, Tabelle, Td } from "@/components/ui";
import { eur, monatLabel, num2, pct } from "@/lib/format";
import { monatKey, monatPlus, offeneMonate, summiere, vertragAktiv } from "@/lib/portfolio";
import { requireUser } from "@/lib/server/auth";
import { kennzahlen, ladeObjekteVoll } from "@/lib/server/daten";
import { MieteChart } from "./MieteChart";

async function Dashboard() {
  await requireUser();
  const objekte = (await ladeObjekteVoll()).filter((o) => o.status !== "verkauft");
  const monat = monatKey();
  const liste = objekte.map((o) => ({ o, k: kennzahlen(o, monat) }));
  const s = summiere(liste.map((x) => x.k));

  type Hinweis = { ton: "warn" | "schlecht" | "info"; text: string; href: string };
  const hinweise: Hinweis[] = [];
  let offenSumme = 0;
  const in3Monaten = monatPlus(monat, 3);
  for (const { o, k } of liste) {
    if (k.naechsteZinsbindung && k.naechsteZinsbindung.monate <= 24) {
      hinweise.push({
        ton: k.naechsteZinsbindung.monate <= 12 ? "schlecht" : "warn",
        text: `${o.name}: Zinsbindung endet in ${k.naechsteZinsbindung.monate} Monaten (Restschuld dann ca. ${eur(k.naechsteZinsbindung.restschuld)}) – Anschlussfinanzierung/Forward-Darlehen prüfen.`,
        href: `/objekte/${o.id}`,
      });
    }
    if (k.dscr !== null && k.dscr < 1.2) {
      hinweise.push({ ton: k.dscr < 1 ? "schlecht" : "warn", text: `${o.name}: Schuldendienstdeckung (DSCR) nur ${num2(k.dscr)}.`, href: `/objekte/${o.id}` });
    }
    if (k.ltv !== null && k.ltv > 0.8) {
      hinweise.push({ ton: "warn", text: `${o.name}: Beleihungsquote ${pct(k.ltv)} über 80 %.`, href: `/objekte/${o.id}` });
    }
    for (const e of o.einheiten) {
      const aktiv = e.mietvertraege.filter((v) => vertragAktiv(v, monat));
      if (aktiv.length === 0) hinweise.push({ ton: "info", text: `${o.name} · ${e.bezeichnung}: Leerstand.`, href: `/objekte/${o.id}` });
      for (const v of aktiv) {
        offenSumme += offeneMonate(v, v.zahlungen, monat, 3).reduce((x, m) => x + m.offen, 0);
        if (v.ende && v.ende.slice(0, 7) <= in3Monaten) {
          hinweise.push({ ton: "warn", text: `${o.name} · ${e.bezeichnung}: Mietvertrag ${v.mieter} endet am ${new Date(v.ende).toLocaleDateString("de-DE")}.`, href: `/objekte/${o.id}` });
        }
      }
    }
  }

  return (
    <Seite titel="Portfolio-Übersicht" unter={`Stand ${monatLabel(monat)} · ${s.objekte} Objekte · ${s.einheitenGesamt} Einheiten`} aktionen={<Knopf href="/objekte/neu">+ Objekt</Knopf>}>
      {objekte.length === 0 ? (
        <Leer>
          Noch keine Objekte erfasst. <Link className="font-medium text-teal-700 underline" href="/objekte/neu">Erstes Objekt anlegen</Link>
        </Leer>
      ) : (
        <>
          <KpiRaster>
            <Kpi label="Kaltmiete / Monat" wert={eur(s.kaltmieteMonat)} unter={`Wohnen ${eur(s.kaltmieteWohnen)} · Gewerbe ${eur(s.kaltmieteGewerbe)}`} />
            <Kpi label="Cashflow / Monat" wert={eur(s.cashflowMonat)} unter="vor Steuern, nach Kapitaldienst" ton={s.cashflowMonat >= 0 ? "gut" : "schlecht"} />
            <Kpi label="Kapitaldienst / Monat" wert={eur(s.kapitaldienstMonat)} unter={`Zins ${eur(s.zinsenMonat)} · Tilgung ${eur(s.tilgungMonat)}`} />
            <Kpi label="Restschuld" wert={eur(s.restschuld)} unter={`Grundschulden ${eur(s.grundschulden)}`} />
            <Kpi label="Portfoliowert" wert={eur(s.wert)} unter={`Nettovermögen ${eur(s.nettovermoegen)}`} />
            <Kpi label="LTV" wert={pct(s.ltv)} unter="Restschuld / Wert" ton={s.ltv == null ? undefined : s.ltv > 0.8 ? "schlecht" : s.ltv > 0.6 ? "warn" : "gut"} />
            <Kpi label="DSCR" wert={num2(s.dscr)} unter="(Kaltmiete − n. u. Kosten) / Kapitaldienst" ton={s.dscr == null ? undefined : s.dscr < 1 ? "schlecht" : s.dscr < 1.2 ? "warn" : "gut"} />
            <Kpi label="Leerstand" wert={pct(s.leerstandQuote)} unter={`${s.einheitenGesamt - s.einheitenVermietet} Einheiten · ${eur(s.leerstandMieteMonat)} entgangen`} ton={s.leerstandQuote > 0.05 ? "warn" : "gut"} />
            <Kpi label="Offene Mieten" wert={eur(offenSumme)} unter="letzte 3 Monate" ton={offenSumme > 0 ? "warn" : "gut"} />
            <Kpi label="Nicht umlagef. Kosten" wert={eur(s.kostenNichtUmlagefaehigMonat)} unter="pro Monat" />
          </KpiRaster>

          <div className="grid gap-6 lg:grid-cols-3">
            <Karte titel="Handlungsbedarf" className="lg:col-span-1">
              {hinweise.length === 0 ? (
                <p className="text-sm text-slate-500">Keine offenen Hinweise. 👍</p>
              ) : (
                <ul className="max-h-96 space-y-2 overflow-y-auto">
                  {hinweise
                    .sort((a, b) => ["schlecht", "warn", "info"].indexOf(a.ton) - ["schlecht", "warn", "info"].indexOf(b.ton))
                    .map((h, i) => (
                      <li key={i} className="flex gap-2 text-sm">
                        <Badge ton={h.ton}>{h.ton === "schlecht" ? "dringend" : h.ton === "warn" ? "prüfen" : "info"}</Badge>
                        <Link href={h.href} className="text-slate-700 hover:underline">{h.text}</Link>
                      </li>
                    ))}
                </ul>
              )}
            </Karte>
            <Karte titel="Kaltmiete, Kapitaldienst und Cashflow je Objekt" className="lg:col-span-2">
              <MieteChart daten={liste.map(({ o, k }) => ({ name: o.kuerzel || o.name, miete: Math.round(k.kaltmieteMonat), kapitaldienst: Math.round(k.kapitaldienstMonat), cashflow: Math.round(k.cashflowMonat) }))} />
            </Karte>
          </div>

          <Karte titel="Objekte">
            <Tabelle kopf={["Objekt", "Einheiten", "Leerstand", "Kaltmiete/M", "Kapitaldienst/M", "Cashflow/M", "Restschuld", "Wert", "LTV", "DSCR", "Zinsbindung"]}>
              {liste.map(({ o, k }) => (
                <tr key={o.id} className="hover:bg-slate-50">
                  <Td links>
                    <Link href={`/objekte/${o.id}`} className="font-medium text-teal-800 hover:underline">{o.name}</Link>
                    <div className="text-xs text-slate-500">{[o.typ, o.ort].filter(Boolean).join(" · ")}</div>
                  </Td>
                  <Td>{k.einheitenGesamt}</Td>
                  <Td>{pct(k.leerstandQuote)}</Td>
                  <Td>{eur(k.kaltmieteMonat)}</Td>
                  <Td>{eur(k.kapitaldienstMonat)}</Td>
                  <Td className={k.cashflowMonat < 0 ? "text-red-600" : "text-emerald-700"}>{eur(k.cashflowMonat)}</Td>
                  <Td>{eur(k.restschuld)}</Td>
                  <Td>{eur(k.wert)}</Td>
                  <Td>{pct(k.ltv)}</Td>
                  <Td>{num2(k.dscr)}</Td>
                  <Td>{k.naechsteZinsbindung ? new Date(k.naechsteZinsbindung.datum).toLocaleDateString("de-DE") : "–"}</Td>
                </tr>
              ))}
            </Tabelle>
          </Karte>
        </>
      )}
    </Seite>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Ladeanzeige />}>
      <Dashboard />
    </Suspense>
  );
}
