import Link from "next/link";
import type { ReactNode } from "react";

export function Seite({ titel, unter, aktionen, children }: { titel: string; unter?: ReactNode; aktionen?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{titel}</h1>
          {unter && <div className="mt-1 text-sm text-slate-500">{unter}</div>}
        </div>
        {aktionen && <div className="flex flex-wrap gap-2">{aktionen}</div>}
      </div>
      <div className="space-y-6">{children}</div>
    </div>
  );
}

export function Karte({ titel, aktion, children, className = "" }: { titel?: ReactNode; aktion?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white shadow-sm ${className}`}>
      {(titel || aktion) && (
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-3">
          <h2 className="text-sm font-semibold text-slate-800">{titel}</h2>
          {aktion}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Kpi({ label, wert, unter, ton }: { label: string; wert: ReactNode; unter?: ReactNode; ton?: "gut" | "warn" | "schlecht" }) {
  const farbe = ton === "gut" ? "text-emerald-700" : ton === "warn" ? "text-amber-600" : ton === "schlecht" ? "text-red-600" : "text-slate-900";
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`mt-1 text-xl font-semibold tabular-nums ${farbe}`}>{wert}</div>
      {unter && <div className="mt-0.5 text-xs text-slate-500">{unter}</div>}
    </div>
  );
}

export function KpiRaster({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">{children}</div>;
}

export function Tabelle({ kopf, children, fuss }: { kopf: ReactNode[]; children: ReactNode; fuss?: ReactNode }) {
  return (
    <div className="-mx-5 overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
            {kopf.map((k, i) => (
              <th key={i} className={`whitespace-nowrap px-5 py-2 font-medium ${i > 0 ? "text-right" : ""}`}>
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
        {fuss && <tfoot className="border-t-2 border-slate-200 font-semibold">{fuss}</tfoot>}
      </table>
    </div>
  );
}

export function Td({ children, links, className = "" }: { children: ReactNode; links?: boolean; className?: string }) {
  return <td className={`whitespace-nowrap px-5 py-2 tabular-nums ${links ? "text-left" : "text-right"} ${className}`}>{children}</td>;
}

export function Knopf({ href, children, variante = "primaer" }: { href: string; children: ReactNode; variante?: "primaer" | "sekundaer" }) {
  return (
    <Link href={href} className={variante === "primaer" ? KNOPF_PRIMAER : KNOPF_SEKUNDAER}>
      {children}
    </Link>
  );
}

export const KNOPF_PRIMAER =
  "inline-flex items-center gap-1 rounded-lg bg-teal-700 px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-teal-800 disabled:opacity-50";
export const KNOPF_SEKUNDAER =
  "inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50";
export const KNOPF_KLEIN =
  "inline-flex items-center rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50";
export const EINGABE =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20";

export function Badge({ children, ton = "neutral" }: { children: ReactNode; ton?: "neutral" | "gut" | "warn" | "schlecht" | "info" }) {
  const c = {
    neutral: "bg-slate-100 text-slate-700",
    gut: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    warn: "bg-amber-50 text-amber-700 ring-amber-600/20",
    schlecht: "bg-red-50 text-red-700 ring-red-600/20",
    info: "bg-sky-50 text-sky-700 ring-sky-600/20",
  }[ton];
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ring-transparent ${c}`}>{children}</span>;
}

export function Leer({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">{children}</div>;
}

export function Ladeanzeige() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-8">
      <div className="h-7 w-64 animate-pulse rounded bg-slate-200" />
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-20 animate-pulse rounded-xl bg-slate-200/70" />
        ))}
      </div>
      <div className="mt-6 h-64 animate-pulse rounded-xl bg-slate-200/70" />
    </div>
  );
}
