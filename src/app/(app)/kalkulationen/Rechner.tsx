"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Area, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { kalkulationLoeschen, kalkulationSpeichern, kalkulationStatus, kalkulationUebernehmen } from "@/app/actions";
import { berechne, szenario, zukunft } from "@/lib/calc/engine";
import type { DarlehenInput, KalkulationEinheit, KalkulationInput } from "@/lib/calc/types";
import { eur, eur2, num, num2, pct, parseZahl } from "@/lib/format";
import { Badge, EINGABE, Karte, KNOPF_KLEIN, KNOPF_PRIMAER, KNOPF_SEKUNDAER, Kpi } from "@/components/ui";

// ------------------------------------------------------------------ Eingabefelder

function Zahl({
  label,
  wert,
  onChange,
  prozent,
  einheit,
  hinweis,
}: {
  label: string;
  wert: number;
  onChange: (v: number) => void;
  prozent?: boolean;
  einheit?: string;
  hinweis?: string;
}) {
  const anzeigen = (v: number) => (prozent ? num(v * 100) : num(v)).replace(/\./g, "");
  const [text, setText] = useState(anzeigen(wert));
  const [fokus, setFokus] = useState(false);
  const sichtbar = fokus ? text : anzeigen(wert);
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      <div className="relative">
        <input
          inputMode="decimal"
          className={`${EINGABE} pr-10 text-right tabular-nums`}
          value={sichtbar}
          onFocus={() => {
            setText(anzeigen(wert));
            setFokus(true);
          }}
          onBlur={() => setFokus(false)}
          onChange={(e) => {
            setText(e.target.value);
            const n = parseZahl(e.target.value);
            onChange(n == null ? 0 : prozent ? n / 100 : n);
          }}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-400">{prozent ? "%" : einheit ?? ""}</span>
      </div>
      {hinweis && <span className="mt-0.5 block text-[11px] text-slate-500">{hinweis}</span>}
    </label>
  );
}

function Zeile({ label, wert, fett, ton }: { label: string; wert: string; fett?: boolean; ton?: "gut" | "schlecht" }) {
  return (
    <div className={`flex justify-between py-1 text-sm ${fett ? "border-t border-slate-200 font-semibold" : ""}`}>
      <span className="text-slate-600">{label}</span>
      <span className={`tabular-nums ${ton === "gut" ? "text-emerald-700" : ton === "schlecht" ? "text-red-600" : ""}`}>{wert}</span>
    </div>
  );
}

const ampel = (v: number | null, gruen: number, gelb: number): "gut" | "warn" | "schlecht" | undefined =>
  v == null ? undefined : v >= gruen ? "gut" : v >= gelb ? "warn" : "schlecht";

// ------------------------------------------------------------------ Rechner

export function Rechner({
  id: startId,
  name: startName,
  adresse: startAdresse,
  status,
  objektId,
  input: startInput,
}: {
  id: number | null;
  name: string;
  adresse: string;
  status: string;
  objektId: number | null;
  input: KalkulationInput;
}) {
  const router = useRouter();
  const [id, setId] = useState(startId);
  const [name, setName] = useState(startName);
  const [adresse, setAdresse] = useState(startAdresse);
  const [inp, setInp] = useState<KalkulationInput>(startInput);
  const [betrachtung, setBetrachtung] = useState(startInput.kaufjahr + 10);
  const [gespeichert, setGespeichert] = useState(true);
  const [pending, start] = useTransition();
  const [tabelleOffen, setTabelleOffen] = useState(false);

  const set = (patch: Partial<KalkulationInput>) => {
    setInp((p) => ({ ...p, ...patch }));
    setGespeichert(false);
  };
  const setNk = (k: keyof KalkulationInput["nebenkosten"], v: number) => set({ nebenkosten: { ...inp.nebenkosten, [k]: v } });
  const setD = (i: number, patch: Partial<DarlehenInput>) =>
    set({ darlehen: inp.darlehen.map((d, j) => (j === i ? { ...d, ...patch } : d)) });

  // Einheiten (MFH-Kalkulator): Summen übernehmen
  const einheiten = inp.einheiten ?? [];
  const setEinheiten = (list: KalkulationEinheit[]) =>
    set({
      einheiten: list,
      ...(list.length > 0
        ? {
            nettokaltmieteMonat: list.reduce((s, e) => s + e.nettokaltmiete, 0),
            flaeche: list.reduce((s, e) => s + (e.art === "stellplatz" ? 0 : e.flaeche), 0),
          }
        : {}),
    });

  const r = useMemo(() => berechne(inp), [inp]);
  const z = zukunft(r, betrachtung);
  const gmbh = inp.steuer.art === "gmbh";

  const szKaufpreis = useMemo(() => {
    const step = Math.max(5000, Math.round(inp.kaufpreis * 0.05 / 5000) * 5000);
    return szenario(inp, "kaufpreis", [-3, -2, -1, 0, 1, 2, 3].map((k) => inp.kaufpreis + k * step).filter((v) => v > 0));
  }, [inp]);
  const szZins = useMemo(() => {
    const basis = inp.darlehen[0]?.zinssatz ?? 0;
    return szenario(inp, "zinssatz", [-0.01, -0.005, 0, 0.005, 0.01, 0.015, 0.02].map((d) => basis + d).filter((v) => v >= 0));
  }, [inp]);

  const chartDaten = r.jahre.slice(0, 30).map((j) => ({
    jahr: j.jahr,
    wert: Math.round(j.wertEnde),
    restschuld: Math.round(j.restschuldEnde),
    kumCF: Math.round(j.kumulierterCashflow),
  }));

  function speichern() {
    start(async () => {
      const res = await kalkulationSpeichern(id, name, adresse, inp);
      setGespeichert(true);
      if (!id) {
        setId(res.id);
        router.replace(`/kalkulationen/${res.id}`);
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Kopf */}
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-64 flex-1">
          <span className="mb-1 block text-xs font-medium text-slate-600">Bezeichnung</span>
          <input className={EINGABE} value={name} onChange={(e) => (setName(e.target.value), setGespeichert(false))} placeholder="z. B. MFH Hauptstraße 12" />
        </label>
        <label className="min-w-64 flex-1">
          <span className="mb-1 block text-xs font-medium text-slate-600">Adresse</span>
          <input className={EINGABE} value={adresse} onChange={(e) => (setAdresse(e.target.value), setGespeichert(false))} />
        </label>
        <button className={KNOPF_PRIMAER} disabled={pending} onClick={speichern}>
          {pending ? "Speichert …" : gespeichert && id ? "Gespeichert ✓" : "Speichern"}
        </button>
        {id && (
          <>
            {status !== "gekauft" && (
              <button className={KNOPF_SEKUNDAER} onClick={() => start(() => kalkulationStatus(id, status === "abgelehnt" ? "offen" : "abgelehnt"))}>
                {status === "abgelehnt" ? "Wieder öffnen" : "Ablehnen"}
              </button>
            )}
            <button
              className={KNOPF_SEKUNDAER}
              onClick={() => {
                if (objektId || confirm("Objekt als gekauft markieren und mit Darlehen in den Bestand übernehmen?")) start(() => kalkulationUebernehmen(id));
              }}
            >
              {objektId ? "Zum Bestandsobjekt" : "Gekauft → in Bestand übernehmen"}
            </button>
            <button className="text-xs text-red-600 hover:underline" onClick={() => confirm("Kalkulation löschen?") && start(() => kalkulationLoeschen(id))}>
              Löschen
            </button>
          </>
        )}
      </div>

      {/* Kennzahlen */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
        <Kpi label="Kaufpreisfaktor" wert={num(r.heute.kaufpreisfaktor)} ton={r.heute.kaufpreisfaktor === 0 ? undefined : r.heute.kaufpreisfaktor <= 20 ? "gut" : r.heute.kaufpreisfaktor <= 25 ? "warn" : "schlecht"} />
        <Kpi label="Bruttomietrendite" wert={pct(r.heute.bruttomietrendite)} ton={ampel(r.heute.bruttomietrendite, 0.05, 0.04)} />
        <Kpi label="Nettomietrendite" wert={pct(r.heute.nettomietrendite)} ton={ampel(r.heute.nettomietrendite, 0.04, 0.03)} />
        <Kpi label="Cashflow operativ" wert={eur(r.heute.cashflowOperativ)} unter="pro Monat" ton={r.heute.cashflowOperativ >= 0 ? "gut" : "schlecht"} />
        <Kpi label="Cashflow n. St." wert={eur(r.heute.cashflowNachSteuern)} unter="pro Monat" ton={r.heute.cashflowNachSteuern >= 0 ? "gut" : "schlecht"} />
        <Kpi label="Eigenkapital" wert={eur(r.eigenkapital)} unter={`${pct(r.gesamtinvestition > 0 ? r.eigenkapital / r.gesamtinvestition : 0)} der Investition`} />
        <Kpi label="EK-Rendite" wert={pct(r.heute.eigenkapitalrendite)} unter={`ohne Wertst. ${pct(r.heute.eigenkapitalrenditeOhneWertsteigerung)}`} ton={ampel(r.heute.eigenkapitalrendite, 0.2, 0.1)} />
        <Kpi label="Vermögenszuwachs" wert={eur(r.heute.vermoegenszuwachsJahr)} unter="pro Jahr (Tilgung + CF + Wertst.)" />
      </div>

      {r.grenze15Ueberschritten && (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
          Die geplanten Maßnahmen in den ersten 3 Jahren ({eur(r.massnahmenErste3Jahre)}) überschreiten die 15 %-Grenze von {eur(r.grenze15Prozent)} (brutto). Diese Kosten werden voraussichtlich zu anschaffungsnahen Herstellungskosten und sind nur über die AfA absetzbar.
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        {/* ---------------------------------------------- Spalte 1: Objekt & Investition */}
        <div className="space-y-6">
          <Karte titel="Objekt und Kaufpreis">
            <div className="grid grid-cols-2 gap-3">
              <Zahl label="Kaufjahr" wert={inp.kaufjahr} onChange={(v) => set({ kaufjahr: Math.round(v) })} />
              <Zahl label="Wohn-/Nutzfläche" einheit="m²" wert={inp.flaeche} onChange={(v) => set({ flaeche: v })} hinweis={einheiten.length ? "aus Einheiten" : undefined} />
              <Zahl label="Kaufpreis" einheit="€" wert={inp.kaufpreis} onChange={(v) => set({ kaufpreis: v })} hinweis={inp.flaeche > 0 ? `${eur(inp.kaufpreis / inp.flaeche)} / m²` : undefined} />
            </div>
            <div className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Kaufnebenkosten</div>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <Zahl label="Grunderwerbsteuer" prozent wert={inp.nebenkosten.grunderwerbsteuer} onChange={(v) => setNk("grunderwerbsteuer", v)} hinweis="je Bundesland 3,5–6,5 %" />
              <Zahl label="Makler" prozent wert={inp.nebenkosten.makler} onChange={(v) => setNk("makler", v)} />
              <Zahl label="Notar" prozent wert={inp.nebenkosten.notar} onChange={(v) => setNk("notar", v)} />
              <Zahl label="Grundbuch" prozent wert={inp.nebenkosten.grundbuch} onChange={(v) => setNk("grundbuch", v)} />
              <Zahl label="Sonstige" prozent wert={inp.nebenkosten.sonstige} onChange={(v) => setNk("sonstige", v)} />
            </div>
            <div className="mt-3">
              <Zeile label={`Kaufnebenkosten (${pct(r.nebenkostenQuote)})`} wert={eur(r.nebenkostenSumme)} />
              <Zeile label="Anfängliche Investitionen" wert={eur(r.investitionenSumme)} />
              <Zeile label="Gesamtinvestition" wert={eur(r.gesamtinvestition)} fett />
            </div>
          </Karte>

          <Karte
            titel="Anfängliche Investitionen"
            aktion={
              <button className={KNOPF_KLEIN} onClick={() => set({ investitionen: [...inp.investitionen, { bezeichnung: "Neue Investition", kosten: 0, aktivieren: true, wertsteigerung: 0 }] })}>
                + Position
              </button>
            }
          >
            {inp.investitionen.length === 0 && <p className="text-sm text-slate-500">z. B. Küche, Modernisierung vor Vermietung</p>}
            <div className="space-y-3">
              {inp.investitionen.map((iv, i) => {
                const upd = (p: Partial<typeof iv>) => set({ investitionen: inp.investitionen.map((x, j) => (j === i ? { ...x, ...p } : x)) });
                return (
                  <div key={i} className="rounded-lg border border-slate-200 p-3">
                    <div className="flex gap-2">
                      <input className={EINGABE} value={iv.bezeichnung} onChange={(e) => upd({ bezeichnung: e.target.value })} />
                      <button className="text-xs text-red-600" onClick={() => set({ investitionen: inp.investitionen.filter((_, j) => j !== i) })}>✕</button>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <Zahl label="Kosten" einheit="€" wert={iv.kosten} onChange={(v) => upd({ kosten: v })} />
                      <Zahl label="Wertsteigerung" einheit="€" wert={iv.wertsteigerung} onChange={(v) => upd({ wertsteigerung: v })} />
                    </div>
                    <label className="mt-2 flex items-center gap-2 text-xs text-slate-600">
                      <input type="checkbox" checked={iv.aktivieren} onChange={(e) => upd({ aktivieren: e.target.checked })} className="accent-teal-700" />
                      aktivieren (in AfA-Basis)
                    </label>
                  </div>
                );
              })}
            </div>
          </Karte>

          <Karte
            titel="Geplante Maßnahmen (Erhaltungsaufwand)"
            aktion={
              <button
                className={KNOPF_KLEIN}
                onClick={() => {
                  const jahre = Object.keys(inp.massnahmen ?? {}).map(Number);
                  const j = jahre.length ? Math.max(...jahre) + 1 : inp.kaufjahr;
                  set({ massnahmen: { ...(inp.massnahmen ?? {}), [j]: 0 } });
                }}
              >
                + Jahr
              </button>
            }
          >
            <p className="mb-2 text-xs text-slate-500">
              Mindern Cashflow und Steuer im jeweiligen Jahr. 15 %-Grenze in den ersten 3 Jahren: {eur(r.grenze15Prozent)} brutto.
            </p>
            <div className="space-y-2">
              {Object.entries(inp.massnahmen ?? {})
                .sort(([a], [b]) => Number(a) - Number(b))
                .map(([jahr, betrag]) => (
                  <div key={jahr} className="flex items-end gap-2">
                    <div className="w-20 pb-2 text-sm font-medium">{jahr}</div>
                    <div className="flex-1">
                      <Zahl label="Betrag" einheit="€" wert={betrag} onChange={(v) => set({ massnahmen: { ...inp.massnahmen, [jahr]: v } })} />
                    </div>
                    <button
                      className="pb-2 text-xs text-red-600"
                      onClick={() => {
                        const m = { ...inp.massnahmen };
                        delete m[Number(jahr)];
                        set({ massnahmen: m });
                      }}
                    >
                      ✕
                    </button>
                  </div>
                ))}
            </div>
          </Karte>
        </div>

        {/* ---------------------------------------------- Spalte 2: Miete & Kosten */}
        <div className="space-y-6">
          <Karte
            titel="Mieteinnahmen"
            aktion={
              <button
                className={KNOPF_KLEIN}
                onClick={() => setEinheiten([...einheiten, { bezeichnung: `Einheit ${einheiten.length + 1}`, art: "wohnen", flaeche: 0, nettokaltmiete: 0 }])}
              >
                + Einheit
              </button>
            }
          >
            {einheiten.length === 0 ? (
              <Zahl label="Nettokaltmiete gesamt / Monat" einheit="€" wert={inp.nettokaltmieteMonat} onChange={(v) => set({ nettokaltmieteMonat: v })} hinweis={inp.flaeche > 0 ? `${eur2(inp.nettokaltmieteMonat / inp.flaeche)} / m²` : "Oder Einheiten einzeln erfassen (Mehrfamilienhaus / Gewerbe)"} />
            ) : (
              <div className="space-y-2">
                {einheiten.map((e, i) => {
                  const upd = (p: Partial<KalkulationEinheit>) => setEinheiten(einheiten.map((x, j) => (j === i ? { ...x, ...p } : x)));
                  return (
                    <div key={i} className="grid grid-cols-12 items-end gap-2">
                      <input className={`${EINGABE} col-span-4`} value={e.bezeichnung} onChange={(ev) => upd({ bezeichnung: ev.target.value })} />
                      <select className={`${EINGABE} col-span-3`} value={e.art} onChange={(ev) => upd({ art: ev.target.value as KalkulationEinheit["art"] })}>
                        <option value="wohnen">Wohnen</option>
                        <option value="gewerbe">Gewerbe</option>
                        <option value="stellplatz">Stellplatz</option>
                        <option value="sonstiges">Sonstiges</option>
                      </select>
                      <div className="col-span-2">
                        <Zahl label="m²" wert={e.flaeche} onChange={(v) => upd({ flaeche: v })} />
                      </div>
                      <div className="col-span-2">
                        <Zahl label="Miete" wert={e.nettokaltmiete} onChange={(v) => upd({ nettokaltmiete: v })} />
                      </div>
                      <button className="col-span-1 pb-2 text-xs text-red-600" onClick={() => setEinheiten(einheiten.filter((_, j) => j !== i))}>✕</button>
                    </div>
                  );
                })}
                <Zeile label="Nettokaltmiete gesamt / Monat" wert={eur2(inp.nettokaltmieteMonat)} fett />
              </div>
            )}
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Zahl label="Mietsteigerung p. a." prozent wert={inp.mietsteigerung} onChange={(v) => set({ mietsteigerung: v })} />
              <Zahl label="Mietausfallwagnis" prozent wert={inp.mietausfallQuote} onChange={(v) => set({ mietausfallQuote: v })} hinweis="der Warmmiete; Gewerbe eher 5 %+" />
            </div>
          </Karte>

          <Karte titel="Bewirtschaftungskosten (pro Monat)">
            <div className="grid grid-cols-2 gap-3">
              <Zahl label="Umlagefähige Kosten" einheit="€" wert={inp.umlagefaehigMonat} onChange={(v) => set({ umlagefaehigMonat: v })} hinweis="Hausgeld umlagef., Grundsteuer, …" />
              <Zahl label="Hausgeld nicht umlagef." einheit="€" wert={inp.hausgeldNichtUmlagefaehigMonat} onChange={(v) => set({ hausgeldNichtUmlagefaehigMonat: v })} hinweis="bei MFH: Verwaltung, Versicherung …" />
              <Zahl label="davon WEG-Rücklage" einheit="€" wert={inp.wegRuecklageMonat} onChange={(v) => set({ wegRuecklageMonat: v })} />
              <Zahl label="Sonstige n. u. Kosten" einheit="€" wert={inp.sonstigeNichtUmlagefaehigMonat} onChange={(v) => set({ sonstigeNichtUmlagefaehigMonat: v })} />
              <Zahl
                label="Eigene Instandhaltungsrückl."
                einheit="€/m²·a"
                wert={inp.eigeneInstandhaltungProQmJahr}
                onChange={(v) => set({ eigeneInstandhaltungProQmJahr: v })}
                hinweis={`Empfehlung: ${eur2(r.empfohleneInstandhaltungProQmJahr)} /m²·a`}
              />
              <Zahl label="Kostensteigerung p. a." prozent wert={inp.kostensteigerung} onChange={(v) => set({ kostensteigerung: v })} />
            </div>
            <div className="mt-3">
              <Zeile label="Nicht umlagefähig gesamt" wert={eur2(r.nichtUmlagefaehigMonat)} />
              <Zeile label="in % der Nettokaltmiete" wert={pct(r.nichtUmlagefaehigQuote)} />
              <Zeile label="Warmmiete" wert={eur2(r.heute.warmmiete)} fett />
            </div>
          </Karte>

          <Karte titel="Steuern und Wertentwicklung">
            <div className="mb-3 flex gap-2">
              <button
                className={gmbh ? KNOPF_PRIMAER : KNOPF_SEKUNDAER}
                onClick={() => set({ steuer: { art: "gmbh", koerperschaftsteuer: 0.15, soli: 0.055, gewerbesteuerHebesatz: 4, erweiterteKuerzung: true } })}
              >
                GmbH
              </button>
              <button className={!gmbh ? KNOPF_PRIMAER : KNOPF_SEKUNDAER} onClick={() => set({ steuer: { art: "privat", grenzsteuersatz: 0.42 } })}>
                Privatperson
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {inp.steuer.art === "gmbh" ? (
                <>
                  <Zahl label="Gewerbesteuer-Hebesatz" prozent wert={inp.steuer.gewerbesteuerHebesatz} onChange={(v) => inp.steuer.art === "gmbh" && set({ steuer: { ...inp.steuer, gewerbesteuerHebesatz: v } })} />
                  <label className="flex items-center gap-2 self-center text-sm text-slate-700">
                    <input
                      type="checkbox"
                      className="accent-teal-700"
                      checked={inp.steuer.erweiterteKuerzung}
                      onChange={(e) => inp.steuer.art === "gmbh" && set({ steuer: { ...inp.steuer, erweiterteKuerzung: e.target.checked } })}
                    />
                    erweiterte Gewerbesteuerkürzung
                  </label>
                </>
              ) : (
                <Zahl label="Grenzsteuersatz" prozent wert={inp.steuer.grenzsteuersatz} onChange={(v) => set({ steuer: { art: "privat", grenzsteuersatz: v } })} />
              )}
              <Zahl label="Gebäudeanteil" prozent wert={inp.gebaeudeanteil} onChange={(v) => set({ gebaeudeanteil: v })} />
              <Zahl label="AfA-Satz" prozent wert={inp.afaSatz} onChange={(v) => set({ afaSatz: v })} hinweis="2 % / 2,5 % vor 1925 / 3 % ab 2023" />
              <Zahl label="Denkmal-AfA-Basis" einheit="€" wert={inp.denkmalBasis} onChange={(v) => set({ denkmalBasis: v })} />
              <Zahl label="Wertsteigerung p. a." prozent wert={inp.wertsteigerung} onChange={(v) => set({ wertsteigerung: v })} />
            </div>
            <div className="mt-3">
              <Zeile label="Effektiver Steuersatz" wert={pct(r.steuersatz)} />
              <Zeile label="AfA-Basis" wert={eur(r.afaBasis)} />
              <Zeile label="AfA pro Jahr" wert={eur(r.jahre[0]?.afaJahr)} />
            </div>
            {gmbh && (
              <p className="mt-2 text-[11px] text-slate-500">
                GmbH: 15 % KSt + 5,5 % Soli = 15,825 %. Ohne erweiterte Kürzung kommt die Gewerbesteuer (3,5 % × Hebesatz) hinzu. Die erweiterte Kürzung setzt reine
                Vermögensverwaltung voraus – Betriebsvorrichtungen, Mitvermietung von Inventar oder gewerblicher Grundstückshandel können sie gefährden. Verluste werden
                hier sofort mit anderen Gewinnen der GmbH verrechnet.
              </p>
            )}
          </Karte>
        </div>

        {/* ---------------------------------------------- Spalte 3: Finanzierung & Ergebnis */}
        <div className="space-y-6">
          <Karte
            titel="Finanzierung"
            aktion={
              <button className={KNOPF_KLEIN} onClick={() => set({ darlehen: [...inp.darlehen, { bezeichnung: `Darlehen ${inp.darlehen.length + 1}`, betrag: 0, zinssatz: 0.04, tilgung: 0.02 }] })}>
                + Darlehen
              </button>
            }
          >
            <div className="space-y-4">
              {inp.darlehen.map((d, i) => (
                <div key={i} className="rounded-lg border border-slate-200 p-3">
                  <div className="flex gap-2">
                    <input className={EINGABE} value={d.bezeichnung} onChange={(e) => setD(i, { bezeichnung: e.target.value })} />
                    {inp.darlehen.length > 1 && (
                      <button className="text-xs text-red-600" onClick={() => set({ darlehen: inp.darlehen.filter((_, j) => j !== i) })}>✕</button>
                    )}
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <Zahl label="Betrag" einheit="€" wert={d.betrag} onChange={(v) => setD(i, { betrag: v })} hinweis={inp.kaufpreis > 0 ? `${pct(d.betrag / inp.kaufpreis)} vom Kaufpreis` : undefined} />
                    <Zahl label="Zinssatz" prozent wert={d.zinssatz} onChange={(v) => setD(i, { zinssatz: v })} />
                    <Zahl label="Anf. Tilgung" prozent wert={d.tilgung} onChange={(v) => setD(i, { tilgung: v })} />
                    <Zahl label="Zinsbindung bis (Jahr)" wert={d.zinsbindungBis ?? 0} onChange={(v) => setD(i, { zinsbindungBis: v > 0 ? Math.round(v) : null })} />
                    {d.zinsbindungBis ? (
                      <Zahl label="Anschlusszins" prozent wert={d.anschlusszins ?? 0} onChange={(v) => setD(i, { anschlusszins: v })} />
                    ) : null}
                  </div>
                  <div className="mt-2 text-xs text-slate-500">
                    Rate {eur2(((d.zinssatz + d.tilgung) * d.betrag) / 12)} / Monat · Volltilgung {r.darlehen[i]?.volltilgungJahr ?? "–"}
                    {d.zinsbindungBis && r.darlehen[i] ? ` · Restschuld ${d.zinsbindungBis}: ${eur(r.darlehen[i].jahre.find((j) => j.jahr === d.zinsbindungBis)?.restschuldEnde)}` : ""}
                  </div>
                </div>
              ))}
              <button className={KNOPF_KLEIN} onClick={() => setD(0, { betrag: Math.max(0, r.gesamtinvestition - r.darlehenSumme + (inp.darlehen[0]?.betrag ?? 0)) })}>
                Darlehen I so setzen, dass kein Eigenkapital nötig ist
              </button>
            </div>
            <div className="mt-3">
              <Zeile label="Darlehen gesamt" wert={eur(r.darlehenSumme)} />
              <Zeile label="Eigenkapital" wert={eur(r.eigenkapital)} />
              <Zeile label="Zins / Tilgung gewichtet" wert={`${pct(r.zinssatzGewichtet)} / ${pct(r.tilgungGewichtet)}`} />
              <Zeile label="Kapitaldienst / Monat" wert={eur2(r.kapitaldienstMonat)} fett />
            </div>
          </Karte>

          <Karte titel="Cashflow-Rechnung (Monat, Kaufjahr)">
            <Zeile label="Warmmiete" wert={eur2(r.heute.warmmiete)} />
            <Zeile label="− Bewirtschaftungskosten" wert={eur2(r.heute.bewirtschaftung)} />
            <Zeile label="− Zinsen" wert={eur2(r.heute.zinsen)} />
            <Zeile label="− Tilgung" wert={eur2(r.heute.tilgung)} />
            <Zeile label="= Cashflow operativ" wert={eur2(r.heute.cashflowOperativ)} fett ton={r.heute.cashflowOperativ >= 0 ? "gut" : "schlecht"} />
            <Zeile label="− Steuern" wert={eur2(r.heute.steuern)} />
            <Zeile label="= Cashflow nach Steuern" wert={eur2(r.heute.cashflowNachSteuern)} fett ton={r.heute.cashflowNachSteuern >= 0 ? "gut" : "schlecht"} />
            <div className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Nebenrechnung Steuer</div>
            <Zeile label="zu versteuern (inkl. AfA)" wert={eur2(r.heute.zuVersteuern)} />
            <Zeile label="davon AfA" wert={eur2(r.heute.afa)} />
          </Karte>

          <Karte titel="Break-Even">
            <Zeile label="Cashflow n. St. erstmals positiv" wert={String(r.breakEven.cashflowNachSteuernPositiv ?? "–")} />
            <Zeile label="Kumulierter Cashflow positiv" wert={String(r.breakEven.kumulierterCashflowPositiv ?? "–")} />
            <Zeile label="… inkl. Eigenkapital positiv" wert={String(r.breakEven.kumulierterCashflowInklEKPositiv ?? "–")} />
          </Karte>
        </div>
      </div>

      {/* ---------------------------------------------- Zukunft */}
      <Karte
        titel={`Kennzahlen in der Zukunft – ${z.jahr} (${z.jahreNachKauf} Jahre nach Kauf)`}
        aktion={
          <input
            type="range"
            min={inp.kaufjahr}
            max={inp.kaufjahr + 49}
            value={betrachtung}
            onChange={(e) => setBetrachtung(Number(e.target.value))}
            className="w-48 accent-teal-700"
          />
        }
      >
        <div className="grid gap-6 md:grid-cols-3">
          <div>
            <Zeile label="Nettokaltmiete p. a." wert={eur(z.nettokaltmieteJahr)} />
            <Zeile label="… pro m² und Monat" wert={eur2(z.nettokaltmieteProQm)} />
            <Zeile label="Wert der Immobilie" wert={eur(z.wert)} />
            <Zeile label="… pro m²" wert={eur(z.wertProQm)} />
          </div>
          <div>
            <Zeile label="Cashflow operativ / M" wert={eur2(z.cashflowOperativ)} />
            <Zeile label="Steuern / M" wert={eur2(z.steuern)} />
            <Zeile label="Cashflow n. St. / M" wert={eur2(z.cashflowNachSteuern)} fett ton={z.cashflowNachSteuern >= 0 ? "gut" : "schlecht"} />
            <Zeile label="Zinssatz für CF n. St. = 0" wert={pct(z.zinssatzFuerCashflowNull)} />
          </div>
          <div>
            <Zeile label="Restschuld" wert={eur(z.restschuld)} />
            <Zeile label="Kumulierter Cashflow" wert={eur(z.kumulierterCashflow)} />
            <Zeile label="Beleihungsreserve (Wert − RS)" wert={eur(z.beleihungsreserve)} />
            <Zeile label="Vermögenszuwachs" wert={eur(z.vermoegenszuwachs)} fett ton="gut" />
          </div>
        </div>
        <div className="mt-6 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartDaten}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="jahr" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => `${Math.round(v / 1000)}k`} tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v) => eur(Number(v))} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area isAnimationActive={false} dataKey="wert" name="Wert" fill="#ccfbf1" stroke="#0f766e" />
              <Line isAnimationActive={false} dataKey="restschuld" name="Restschuld" stroke="#64748b" dot={false} strokeWidth={2} />
              <Line isAnimationActive={false} dataKey="kumCF" name="Kum. Cashflow" stroke="#f59e0b" dot={false} strokeWidth={2} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Karte>

      {/* ---------------------------------------------- Szenarien */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Karte titel="Szenario: Kaufpreis (Beleihungsquote bleibt)">
          <SzenarioTabelle zeilen={szKaufpreis} format={eur} basis={inp.kaufpreis} />
        </Karte>
        <Karte titel="Szenario: Zinssatz Darlehen I">
          <SzenarioTabelle zeilen={szZins} format={pct} basis={inp.darlehen[0]?.zinssatz ?? 0} />
        </Karte>
      </div>

      {/* ---------------------------------------------- Jahrestabelle */}
      <Karte titel="Entwicklung über die Jahre" aktion={<button className={KNOPF_KLEIN} onClick={() => setTabelleOffen(!tabelleOffen)}>{tabelleOffen ? "einklappen" : "alle 50 Jahre"}</button>}>
        <div className="-mx-5 overflow-x-auto">
          <table className="min-w-full text-xs tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 text-right text-slate-500">
                {["Jahr", "NKM/M", "Warm/M", "Bewirt./M", "Zins/M", "Tilg./M", "CF op./M", "Steuer/M", "CF n.St./M", "Kum. CF", "Restschuld", "Wert", "Netto-Verm."].map((h) => (
                  <th key={h} className="whitespace-nowrap px-3 py-2 font-medium first:pl-5 first:text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {r.jahre.slice(0, tabelleOffen ? 50 : 15).map((j) => (
                <tr key={j.jahr} className="text-right">
                  <td className="px-3 py-1.5 pl-5 text-left font-medium">{j.jahr}</td>
                  <td className="px-3">{num2(j.nettokaltmiete)}</td>
                  <td className="px-3">{num2(j.warmmiete)}</td>
                  <td className="px-3">{num2(j.bewirtschaftungSumme)}</td>
                  <td className="px-3">{num2(j.zinsen)}</td>
                  <td className="px-3">{num2(j.tilgung)}</td>
                  <td className="px-3">{num2(j.cashflowOperativ)}</td>
                  <td className="px-3">{num2(j.steuern)}</td>
                  <td className={`px-3 font-medium ${j.cashflowNachSteuern < 0 ? "text-red-600" : "text-emerald-700"}`}>{num2(j.cashflowNachSteuern)}</td>
                  <td className="px-3">{eur(j.kumulierterCashflow)}</td>
                  <td className="px-3">{eur(j.restschuldEnde)}</td>
                  <td className="px-3">{eur(j.wertEnde)}</td>
                  <td className="px-3">{eur(j.wertEnde - j.restschuldEnde)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Karte>
      <p className="text-xs text-slate-500">
        Rechenlogik nach dem Immocation-Kalkulationsmodell, ergänzt um GmbH-Besteuerung, Anschlussfinanzierung und 15 %-Prüfung. Keine Steuer- oder Rechtsberatung.
        {status !== "offen" && <> · Status: <Badge>{status}</Badge></>}
      </p>
    </div>
  );
}

function SzenarioTabelle({
  zeilen,
  format,
  basis,
}: {
  zeilen: { wert: number; cashflowOperativ: number; cashflowNachSteuern: number; bruttomietrendite: number }[];
  format: (v: number) => string;
  basis: number;
}) {
  return (
    <table className="w-full text-sm tabular-nums">
      <thead>
        <tr className="border-b border-slate-200 text-right text-xs text-slate-500">
          <th className="py-1.5 text-left font-medium">Wert</th>
          <th className="font-medium">Bruttorendite</th>
          <th className="font-medium">CF op. / M</th>
          <th className="font-medium">CF n. St. / M</th>
        </tr>
      </thead>
      <tbody>
        {zeilen.map((z) => (
          <tr key={z.wert} className={`text-right ${Math.abs(z.wert - basis) < 1e-9 ? "bg-teal-50 font-semibold" : ""}`}>
            <td className="py-1 text-left">{format(z.wert)}</td>
            <td>{pct(z.bruttomietrendite)}</td>
            <td className={z.cashflowOperativ < 0 ? "text-red-600" : ""}>{eur(z.cashflowOperativ)}</td>
            <td className={z.cashflowNachSteuern < 0 ? "text-red-600" : "text-emerald-700"}>{eur(z.cashflowNachSteuern)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
