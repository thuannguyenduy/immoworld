import Link from "next/link";
import { Suspense } from "react";
import { zahlungErfassen, zahlungLoeschen } from "@/app/actions";
import { Badge, EINGABE, Karte, KNOPF_KLEIN, Kpi, KpiRaster, Ladeanzeige, Leer, Seite } from "@/components/ui";
import { eur, eur2, monatLabel } from "@/lib/format";
import { monatKey, monatPlus, offeneMonate, sollMonat, vertragAktiv } from "@/lib/portfolio";
import { requireUser } from "@/lib/server/auth";
import { ladeObjekteVoll } from "@/lib/server/daten";

async function Mieten({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser();
  const sp = await searchParams;
  const monat = typeof sp.monat === "string" && /^\d{4}-\d{2}$/.test(sp.monat) ? sp.monat : monatKey();
  const objekte = (await ladeObjekteVoll()).filter((o) => o.status !== "verkauft");

  const gruppen = objekte.map((o) => ({
    o,
    zeilen: o.einheiten.flatMap((e) =>
      e.mietvertraege
        .filter((v) => vertragAktiv(v, monat))
        .map((v) => {
          const zahlung = v.zahlungen.find((z) => z.monat === monat);
          const vormonate = offeneMonate(v, v.zahlungen, monatPlus(monat, -1), 12);
          return { e, v, soll: sollMonat(v), zahlung, ist: zahlung?.betrag ?? 0, vormonate };
        }),
    ),
  }));
  const alle = gruppen.flatMap((g) => g.zeilen.map((z) => ({ ...z, o: g.o })));
  const sollSumme = alle.reduce((s, z) => s + z.soll, 0);
  const istSumme = alle.reduce((s, z) => s + z.ist, 0);
  const anzahlOffen = alle.filter((z) => z.ist + 0.005 < z.soll).length;
  const rueckstaende = alle
    .filter((z) => z.vormonate.length > 0)
    .map((z) => ({
      objekt: z.o.name,
      einheit: z.e.bezeichnung,
      mieter: z.v.mieter,
      offen: z.vormonate.reduce((s, x) => s + x.offen, 0),
      monate: z.vormonate.length,
    }));

  return (
    <Seite
      titel="Mieteingänge"
      unter={monatLabel(monat)}
      aktionen={
        <div className="flex items-center gap-2">
          <Link className={KNOPF_KLEIN} href={`/mieten?monat=${monatPlus(monat, -1)}`}>← Vormonat</Link>
          <Link className={KNOPF_KLEIN} href={`/mieten?monat=${monatKey()}`}>Aktuell</Link>
          <Link className={KNOPF_KLEIN} href={`/mieten?monat=${monatPlus(monat, 1)}`}>Folgemonat →</Link>
        </div>
      }
    >
      <KpiRaster>
        <Kpi label="Soll (warm, brutto)" wert={eur(sollSumme)} />
        <Kpi label="Eingegangen" wert={eur(istSumme)} ton={istSumme + 0.005 >= sollSumme ? "gut" : "warn"} />
        <Kpi label="Offen" wert={eur(Math.max(0, sollSumme - istSumme))} unter={`${anzahlOffen} Mietverhältnisse`} ton={anzahlOffen ? "warn" : "gut"} />
        <Kpi label="Rückstände Vormonate" wert={eur(rueckstaende.reduce((s, r) => s + r.offen, 0))} unter="letzte 12 Monate" ton={rueckstaende.length ? "schlecht" : "gut"} />
      </KpiRaster>

      {rueckstaende.length > 0 && (
        <Karte titel="Rückstände aus Vormonaten">
          <ul className="divide-y divide-slate-100 text-sm">
            {rueckstaende.sort((a, b) => b.offen - a.offen).map((r, i) => (
              <li key={i} className="flex justify-between py-1.5">
                <span>{r.objekt} · {r.einheit} · <strong>{r.mieter}</strong></span>
                <span className="tabular-nums text-red-600">{eur2(r.offen)} ({r.monate} Mon.)</span>
              </li>
            ))}
          </ul>
        </Karte>
      )}

      {gruppen.every((g) => g.zeilen.length === 0) && <Leer>Im {monatLabel(monat)} gibt es keine aktiven Mietverträge.</Leer>}

      {gruppen.filter((g) => g.zeilen.length > 0).map(({ o, zeilen }) => (
        <Karte key={o.id} titel={<Link href={`/objekte/${o.id}`} className="hover:underline">{o.name}</Link>}>
          <div className="-mx-5 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-2 font-medium">Einheit / Mieter</th>
                  <th className="px-5 py-2 text-right font-medium">Soll</th>
                  <th className="px-5 py-2 text-right font-medium">Status</th>
                  <th className="px-5 py-2 font-medium">Zahlung erfassen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {zeilen.map(({ e, v, soll, zahlung, ist }) => (
                  <tr key={v.id}>
                    <td className="px-5 py-2">
                      <div className="font-medium">{e.bezeichnung}</div>
                      <div className="text-xs text-slate-500">{v.mieter}</div>
                    </td>
                    <td className="px-5 py-2 text-right tabular-nums">{eur2(soll)}</td>
                    <td className="px-5 py-2 text-right">
                      {!zahlung ? <Badge ton="warn">offen</Badge> : ist + 0.005 < soll ? <Badge ton="schlecht">Teilzahlung {eur2(ist)}</Badge> : <Badge ton="gut">bezahlt</Badge>}
                    </td>
                    <td className="px-5 py-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <form action={zahlungErfassen} className="flex items-center gap-2">
                          <input type="hidden" name="mietvertragId" value={v.id} />
                          <input type="hidden" name="monat" value={monat} />
                          <input name="betrag" defaultValue={String(zahlung?.betrag ?? Math.round(soll * 100) / 100).replace(".", ",")} inputMode="decimal" className={`${EINGABE} w-28 py-1`} />
                          <input name="eingang" type="date" defaultValue={zahlung?.eingang ?? ""} className={`${EINGABE} w-36 py-1`} />
                          <button className={`${KNOPF_KLEIN} whitespace-nowrap`}>{zahlung ? "Ändern" : "Eingang buchen"}</button>
                        </form>
                        {zahlung && (
                          <form action={zahlungLoeschen}>
                            <input type="hidden" name="mietvertragId" value={v.id} />
                            <input type="hidden" name="monat" value={monat} />
                            <button className="text-xs text-red-600 hover:underline">entfernen</button>
                          </form>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Karte>
      ))}
    </Seite>
  );
}

export default function Page(props: PageProps<"/mieten">) {
  return (
    <Suspense fallback={<Ladeanzeige />}>
      <Mieten searchParams={props.searchParams} />
    </Suspense>
  );
}
