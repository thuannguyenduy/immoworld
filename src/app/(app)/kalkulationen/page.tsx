import Link from "next/link";
import { Suspense } from "react";
import { Badge, Karte, Knopf, Ladeanzeige, Leer, Seite, Tabelle, Td } from "@/components/ui";
import { berechne } from "@/lib/calc/engine";
import { eur, num, pct } from "@/lib/format";
import { requireUser } from "@/lib/server/auth";
import { ladeKalkulationen } from "@/lib/server/daten";

async function Liste() {
  await requireUser();
  const list = await ladeKalkulationen();
  return (
    <Seite
      titel="Ankaufsprüfung"
      unter="Rentabilitätsrechnung vor dem Kauf"
      aktionen={
        <>
          <Knopf href="/kalkulationen/neu?beispiel=1" variante="sekundaer">Beispiel öffnen</Knopf>
          <Knopf href="/kalkulationen/neu">+ Neue Kalkulation</Knopf>
        </>
      }
    >
      <Karte>
        {list.length === 0 ? (
          <Leer>Noch keine Kalkulationen gespeichert.</Leer>
        ) : (
          <Tabelle kopf={["Objekt", "Kaufpreis", "Faktor", "Bruttorendite", "CF n. St./M", "EK", "EK-Rendite", "Status"]}>
            {list.map((k) => {
              const r = berechne(k.input);
              return (
                <tr key={k.id} className="hover:bg-slate-50">
                  <Td links>
                    <Link href={`/kalkulationen/${k.id}`} className="font-medium text-teal-800 hover:underline">{k.name}</Link>
                    <div className="text-xs text-slate-500">{k.adresse}</div>
                  </Td>
                  <Td>{eur(k.input.kaufpreis)}</Td>
                  <Td>{num(r.heute.kaufpreisfaktor)}</Td>
                  <Td>{pct(r.heute.bruttomietrendite)}</Td>
                  <Td className={r.heute.cashflowNachSteuern < 0 ? "text-red-600" : "text-emerald-700"}>{eur(r.heute.cashflowNachSteuern)}</Td>
                  <Td>{eur(r.eigenkapital)}</Td>
                  <Td>{pct(r.heute.eigenkapitalrendite)}</Td>
                  <Td><Badge ton={k.status === "gekauft" ? "gut" : k.status === "abgelehnt" ? "schlecht" : "info"}>{k.status}</Badge></Td>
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
