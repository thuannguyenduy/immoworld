import Link from "next/link";
import { Suspense } from "react";
import { Badge, Karte, Knopf, Ladeanzeige, Leer, Seite, Tabelle, Td } from "@/components/ui";
import { eur, num, pct } from "@/lib/format";
import { requireUser } from "@/lib/server/auth";
import { kennzahlen, ladeObjekteVoll } from "@/lib/server/daten";

async function Liste() {
  await requireUser();
  const objekte = await ladeObjekteVoll();
  return (
    <Seite titel="Objekte" unter={`${objekte.length} Objekte`} aktionen={<Knopf href="/objekte/neu">+ Objekt</Knopf>}>
      <Karte>
        {objekte.length === 0 ? (
          <Leer>Noch keine Objekte.</Leer>
        ) : (
          <Tabelle kopf={["Objekt", "Art", "Einheiten (W / G / S)", "Fläche m²", "Kaltmiete/M", "Bruttorendite", "Cashflow/M", "Status"]}>
            {objekte.map((o) => {
              const k = kennzahlen(o);
              const anz = (art: string) => o.einheiten.filter((e) => e.art === art).length;
              return (
                <tr key={o.id} className="hover:bg-slate-50">
                  <Td links>
                    <Link href={`/objekte/${o.id}`} className="font-medium text-teal-800 hover:underline">{o.name}</Link>
                    <div className="text-xs text-slate-500">{[o.strasse, [o.plz, o.ort].filter(Boolean).join(" ")].filter(Boolean).join(", ")}</div>
                  </Td>
                  <Td>{o.typ}</Td>
                  <Td>{`${anz("wohnen")} / ${anz("gewerbe")} / ${anz("stellplatz")}`}</Td>
                  <Td>{num(k.flaecheGesamt)}</Td>
                  <Td>{eur(k.kaltmieteMonat)}</Td>
                  <Td>{pct(k.bruttorendite)}</Td>
                  <Td className={k.cashflowMonat < 0 ? "text-red-600" : "text-emerald-700"}>{eur(k.cashflowMonat)}</Td>
                  <Td><Badge ton={o.status === "verkauft" ? "neutral" : o.status === "sanierung" ? "warn" : "gut"}>{o.status}</Badge></Td>
                </tr>
              );
            })}
          </Tabelle>
        )}
      </Karte>
    </Seite>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Ladeanzeige />}>
      <Liste />
    </Suspense>
  );
}
