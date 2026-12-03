import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { EntityForm } from "@/components/EntityForm";
import { LoeschKnopf } from "@/components/LoeschKnopf";
import { Badge, Karte, Kpi, KpiRaster, Ladeanzeige, Leer, Seite, Tabelle, Td } from "@/components/ui";
import { datum, eur, eur2, pct } from "@/lib/format";
import { requireUser } from "@/lib/server/auth";

async function Projekt({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const id = Number((await params).id);
  const db = await getDb();
  const s = Number.isFinite(id)
    ? await db.query.sanierungen.findFirst({ where: eq(schema.sanierungen.id, id), with: { posten: true, objekt: true } })
    : undefined;
  if (!s) notFound();
  const ist = s.posten.reduce((x, p) => x + p.betrag, 0);
  const proGewerk = Object.entries(
    s.posten.reduce<Record<string, number>>((acc, p) => ((acc[p.gewerk] = (acc[p.gewerk] ?? 0) + p.betrag), acc), {}),
  ).sort((a, b) => b[1] - a[1]);

  return (
    <Seite
      titel={s.titel}
      unter={<Link className="hover:underline" href={`/objekte/${s.objekt.id}`}>{s.objekt.name}</Link>}
      aktionen={
        <div className="flex items-center gap-3">
          <EntityForm entitaet="sanierung" id={s.id} werte={s} />
          <LoeschKnopf entitaet="sanierung" id={s.id} zurueck="/sanierung" />
        </div>
      }
    >
      <KpiRaster>
        <Kpi label="Status" wert={<Badge ton={s.status === "abgeschlossen" ? "gut" : s.status === "laufend" ? "warn" : "neutral"}>{s.status}</Badge>} unter={`${datum(s.beginn)} – ${datum(s.ende)}`} />
        <Kpi label="Budget" wert={eur(s.budget)} />
        <Kpi label="Ist-Kosten" wert={eur(ist)} unter={s.budget > 0 ? `${pct(ist / s.budget)} vom Budget` : undefined} ton={s.budget > 0 && ist > s.budget ? "schlecht" : undefined} />
        <Kpi label="Rest-Budget" wert={eur(s.budget - ist)} ton={s.budget - ist < 0 ? "schlecht" : "gut"} />
        <Kpi label="Erhaltungsaufwand" wert={eur(s.posten.filter((p) => p.steuerlich === "erhaltung").reduce((x, p) => x + p.betrag, 0))} unter="sofort abziehbar (15 %-Grenze beachten)" />
        <Kpi label="Herstellungskosten" wert={eur(s.posten.filter((p) => p.steuerlich === "herstellung").reduce((x, p) => x + p.betrag, 0))} unter="über AfA" />
      </KpiRaster>

      <Karte titel="Kostenpositionen" aktion={<EntityForm entitaet="sanierungsposten" parentId={s.id} klein knopf="+ Rechnung/Angebot" />}>
        {s.posten.length === 0 ? (
          <Leer>Noch keine Positionen.</Leer>
        ) : (
          <Tabelle kopf={["Gewerk / Firma", "Datum", "Betrag", "Steuerlich", "Bezahlt", ""]}>
            {s.posten.map((p) => (
              <tr key={p.id}>
                <Td links>
                  <div className="font-medium">{p.gewerk}</div>
                  <div className="text-xs text-slate-500">{p.firma}</div>
                </Td>
                <Td>{datum(p.datum)}</Td>
                <Td>{eur2(p.betrag)}</Td>
                <Td>{p.steuerlich === "erhaltung" ? "Erhaltung" : "Herstellung"}</Td>
                <Td>{p.bezahlt ? <Badge ton="gut">ja</Badge> : <Badge ton="warn">offen</Badge>}</Td>
                <Td>
                  <span className="inline-flex gap-2">
                    <EntityForm entitaet="sanierungsposten" id={p.id} werte={p} klein />
                    <LoeschKnopf entitaet="sanierungsposten" id={p.id} />
                  </span>
                </Td>
              </tr>
            ))}
          </Tabelle>
        )}
      </Karte>

      {proGewerk.length > 0 && (
        <Karte titel="Kosten nach Gewerk">
          <ul className="space-y-2 text-sm">
            {proGewerk.map(([g, b]) => (
              <li key={g}>
                <div className="flex justify-between"><span>{g}</span><span className="tabular-nums">{eur(b)}</span></div>
                <div className="mt-1 h-2 rounded bg-slate-100"><div className="h-2 rounded bg-teal-600" style={{ width: `${(b / ist) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Karte>
      )}
    </Seite>
  );
}

export default function Page(props: PageProps<"/sanierung/[id]">) {
  return (
    <Suspense fallback={<Ladeanzeige />}>
      <Projekt params={props.params} />
    </Suspense>
  );
}
