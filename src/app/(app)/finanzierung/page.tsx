import Link from "next/link";
import { Suspense } from "react";
import { Badge, Karte, Kpi, KpiRaster, Ladeanzeige, Leer, Seite, Tabelle, Td } from "@/components/ui";
import { datum, eur, eur2, pct } from "@/lib/format";
import { monateBisZinsbindung, rateAufteilung, restschuldZinsbindungsende } from "@/lib/portfolio";
import { requireUser } from "@/lib/server/auth";
import { kennzahlen, ladeObjekteVoll } from "@/lib/server/daten";

async function Finanzierung() {
  await requireUser();
  const objekte = await ladeObjekteVoll();
  const alle = objekte.flatMap((o) => o.darlehen.map((d) => ({ o, d, a: rateAufteilung(d), m: monateBisZinsbindung(d) })));
  const rs = alle.reduce((s, x) => s + x.a.restschuld, 0);
  const rate = alle.filter((x) => x.a.restschuld > 0).reduce((s, x) => s + x.d.rateMonat, 0);
  const zins = alle.reduce((s, x) => s + x.a.zinsen, 0);
  const zinsGew = rs > 0 ? alle.reduce((s, x) => s + x.d.zinssatz * x.a.restschuld, 0) / rs : null;
  const kritisch = alle.filter((x) => x.m !== null && x.m <= 24 && x.a.restschuld > 0);

  return (
    <Seite titel="Finanzierung" unter="Alle Darlehen und Grundschulden des Portfolios">
      <KpiRaster>
        <Kpi label="Restschuld gesamt" wert={eur(rs)} />
        <Kpi label="Raten / Monat" wert={eur(rate)} unter={`Zins ${eur(zins)} · Tilgung ${eur(rate - zins)}`} />
        <Kpi label="Ø Zinssatz" wert={pct(zinsGew)} unter="gewichtet nach Restschuld" />
        <Kpi label="Zinsbindung ≤ 24 Monate" wert={kritisch.length} unter={eur(kritisch.reduce((s, x) => s + (restschuldZinsbindungsende(x.d) ?? 0), 0)) + " Anschluss"} ton={kritisch.length ? "warn" : "gut"} />
      </KpiRaster>

      <Karte titel="Darlehen nach Ablauf der Zinsbindung">
        {alle.length === 0 ? (
          <Leer>Keine Darlehen erfasst.</Leer>
        ) : (
          <Tabelle kopf={["Objekt / Bank", "Zins", "Rate/M", "Zins/M", "Tilgung/M", "Restschuld", "Zinsbindung", "RS bei Ablauf", "+1 %-Punkt Zins"]}>
            {alle
              .sort((a, b) => (a.d.zinsbindungBis ?? "9999").localeCompare(b.d.zinsbindungBis ?? "9999"))
              .map(({ o, d, a, m }) => {
                const rsAblauf = restschuldZinsbindungsende(d);
                return (
                  <tr key={d.id}>
                    <Td links>
                      <Link href={`/objekte/${o.id}`} className="font-medium text-teal-800 hover:underline">{o.name}</Link>
                      <div className="text-xs text-slate-500">{d.bank} {d.darlehensnummer ? `· ${d.darlehensnummer}` : ""}</div>
                    </Td>
                    <Td>{pct(d.zinssatz)}</Td>
                    <Td>{eur2(d.rateMonat)}</Td>
                    <Td>{eur2(a.zinsen)}</Td>
                    <Td>{eur2(a.tilgung)}</Td>
                    <Td>{eur(a.restschuld)}</Td>
                    <Td>
                      {d.zinsbindungBis ? (
                        <span className="inline-flex items-center gap-1">
                          {datum(d.zinsbindungBis)}
                          {m !== null && m <= 24 && <Badge ton={m <= 12 ? "schlecht" : "warn"}>{m} M.</Badge>}
                        </span>
                      ) : "–"}
                    </Td>
                    <Td>{eur(rsAblauf)}</Td>
                    <Td className="text-red-600">{rsAblauf ? `+${eur((rsAblauf * 0.01) / 12)}/M` : "–"}</Td>
                  </tr>
                );
              })}
          </Tabelle>
        )}
      </Karte>

      <Karte titel="Grundschulden vs. Restschuld je Objekt">
        <Tabelle kopf={["Objekt", "Grundschulden", "Restschuld", "Frei valutierend", "Wert", "LTV", "Beleihungsreserve (80 %)"]}>
          {objekte.map((o) => {
            const k = kennzahlen(o);
            return (
              <tr key={o.id}>
                <Td links><Link href={`/objekte/${o.id}`} className="font-medium text-teal-800 hover:underline">{o.name}</Link></Td>
                <Td>{eur(k.grundschulden)}</Td>
                <Td>{eur(k.restschuld)}</Td>
                <Td className={k.freieGrundschuld > 0 ? "text-emerald-700" : ""}>{eur(k.freieGrundschuld)}</Td>
                <Td>{eur(k.wert)}</Td>
                <Td>{pct(k.ltv)}</Td>
                <Td>{eur(Math.max(0, 0.8 * k.wert - k.restschuld))}</Td>
              </tr>
            );
          })}
        </Tabelle>
        <p className="mt-3 text-xs text-slate-500">
          Frei valutierende Grundschulden können ohne neue Notar- und Grundbuchkosten für Nachfinanzierungen genutzt werden (Sicherungsabrede mit der Bank prüfen).
          Die Beleihungsreserve ist eine grobe Schätzung bei 80 % Beleihung auf den angegebenen Wert; Banken rechnen mit dem niedrigeren Beleihungswert.
        </p>
      </Karte>
    </Seite>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Ladeanzeige />}>
      <Finanzierung />
    </Suspense>
  );
}
