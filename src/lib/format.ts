const eurFmt = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const eur2Fmt = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const numFmt = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 });
const num2Fmt = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pctFmt = new Intl.NumberFormat("de-DE", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 2 });

export const eur = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "–" : eurFmt.format(v));
export const eur2 = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "–" : eur2Fmt.format(v));
export const num = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "–" : numFmt.format(v));
export const num2 = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "–" : num2Fmt.format(v));
export const pct = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "–" : pctFmt.format(v));

export function datum(v: string | Date | null | undefined): string {
  if (!v) return "–";
  const d = typeof v === "string" ? new Date(v) : v;
  return d.toLocaleDateString("de-DE");
}

export function monatLabel(monat: string): string {
  const [y, m] = monat.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("de-DE", { month: "long", year: "numeric" });
}

/** Deutsche Zahleneingabe ("1.234,56") robust parsen. */
export function parseZahl(raw: unknown): number | null {
  if (raw == null) return null;
  let s = String(raw).trim().replace(/\s|€|%/g, "");
  if (s === "") return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ""); // "500.000" = Tausenderpunkt
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Farbe für Werte (positiv/negativ) */
export const vorzeichenFarbe = (v: number) => (v < 0 ? "text-red-600" : "text-emerald-700");
