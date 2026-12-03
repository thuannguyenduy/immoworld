import Link from "next/link";
import { Suspense } from "react";
import { Badge, Karte, Kpi, KpiRaster, Ladeanzeige, Leer, Seite, Tabelle, Td } from "@/components/ui";
import { eur, pct } from "@/lib/format";
import { requireUser } from "@/lib/server/auth";
import { ladeObjekteVoll } from "@/lib/server/daten";

async function Sanierung() {
  await requireUser();
  const objekte = await ladeObjekteVoll();
  const projekte = objekte.flatMap((o) =>
    o.sanierungen.map((s) => {
      const ist = s.posten.reduce((x, p) => x + p.betrag, 0);
      const offen = s.posten.filter((p) => !p.bezahlt).reduce((x, p) => x + p.betrag, 0);
      return { o, s, ist, offen };
    }),
  );
  const aktiv = projekte.filter((p) => p.s.status !== "abgeschlossen");
  return (
    <Seite titel="Sanierung" unter="Projekte anlegen: im jeweiligen Objekt unter „Sanierung“">
      <KpiRaster>
        <Kpi label="Laufende/geplante Projekte" wert={aktiv.length} />
        <Kpi label="Budget (aktiv)" wert={eur(aktiv.reduce((s, p) => s + p.s.budget, 0))} />
        <Kpi label="Ist-Kosten (aktiv)" wert={eur(aktiv.reduce((s, p) => s + p.ist, 0))} />
        <Kpi label="Unbezahlte Rechnungen" wert={eur(projekte.reduce((s, p) => s + p.offen, 0))} ton={projekte.some((p) => p.offen > 0) ? "warn" : "gut"} />
      </KpiRaster>
      <Karte titel="Alle Projekte">
        {projekte.length === 0 ? (
          <Leer>Noch keine Sanierungsprojekte.</Leer>
        ) : (
          <Tabelle kopf={["Projekt", "Status", "Budget", "Ist", "Ausschöpfung", "unbezahlt"]}>
            {projekte.map(({ o, s, ist, offen }) => (
              <tr key={s.id}>
                <Td links>
                  <Link href={`/sanierung/${s.id}`} className="font-medium text-teal-800 hover:underline">{s.titel}</Link>
                  <div className="text-xs text-slate-500">{o.name}</div>
                </Td>
                <Td><Badge ton={s.status === "abgeschlossen" ? "gut" : s.status === "laufend" ? "warn" : "neutral"}>{s.status}</Badge></Td>
                <Td>{eur(s.budget)}</Td>
                <Td>{eur(ist)}</Td>
                <Td className={s.budget > 0 && ist > s.budget ? "text-red-600" : ""}>{s.budget > 0 ? pct(ist / s.budget) : "–"}</Td>
                <Td>{eur(offen)}</Td>
              </tr>
            ))}
          </Tabelle>
        )}
      </Karte>
    </Seite>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Ladeanzeige />}>
      <Sanierung />
    </Suspense>
  );
}
