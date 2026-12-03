"use client";

import { useActionState, useState } from "react";
import { speichern, type FormStatus } from "@/app/actions";
import { ENTITAETEN, type EntitaetName } from "@/lib/entities";
import { EINGABE, KNOPF_KLEIN, KNOPF_PRIMAER, KNOPF_SEKUNDAER } from "./ui";

function anzeigeWert(typ: string, v: unknown): string {
  if (v == null) return "";
  if (typ === "prozent") return String(Math.round(Number(v) * 100 * 10000) / 10000).replace(".", ",");
  if (typ === "geld" || typ === "zahl") return String(v).replace(".", ",");
  return String(v);
}

/** Formular für Anlegen/Bearbeiten, ein- und ausklappbar. */
export function EntityForm({
  entitaet,
  id = null,
  parentId = null,
  werte = {},
  knopf,
  offen: startOffen = false,
  klein = false,
}: {
  entitaet: EntitaetName;
  id?: number | null;
  parentId?: number | null;
  werte?: Record<string, unknown>;
  knopf?: string;
  offen?: boolean;
  klein?: boolean;
}) {
  const cfg = ENTITAETEN[entitaet];
  const [offen, setOffen] = useState(startOffen);
  const [status, action, pending] = useActionState<FormStatus, FormData>(
    async (prev, fd) => {
      const r = await speichern(entitaet, id, parentId, prev, fd);
      if (r.ok && !startOffen) setOffen(false);
      return r;
    },
    {},
  );

  if (!offen) {
    return (
      <button type="button" className={klein ? KNOPF_KLEIN : KNOPF_SEKUNDAER} onClick={() => setOffen(true)}>
        {knopf ?? (id ? "Bearbeiten" : `+ ${cfg.label}`)}
      </button>
    );
  }

  return (
    <form action={action} className="w-full rounded-xl border border-teal-200 bg-teal-50/40 p-4">
      <div className="mb-3 text-sm font-semibold text-slate-800">
        {cfg.label} {id ? "bearbeiten" : "anlegen"}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cfg.felder.map((f) => {
          const vorlage = status.eingabe;
          const def = vorlage ? (vorlage[f.name] ?? "") : anzeigeWert(f.typ, werte[f.name]);
          const label = (
            <span className="mb-1 block text-xs font-medium text-slate-600">
              {f.label}
              {f.pflicht && " *"}
              {f.typ === "prozent" && " (%)"}
            </span>
          );
          if (f.typ === "checkbox") {
            return (
              <label key={f.name} className="flex items-center gap-2 self-end pb-2 text-sm text-slate-700">
                <input type="checkbox" name={f.name} defaultChecked={vorlage ? vorlage[f.name] === "on" : Boolean(werte[f.name])} className="h-4 w-4 accent-teal-700" />
                {f.label}
              </label>
            );
          }
          return (
            <label key={f.name} className={"breit" in f && f.breit ? "sm:col-span-2 lg:col-span-4" : ""}>
              {label}
              {f.typ === "auswahl" ? (
                <select name={f.name} defaultValue={def || f.optionen?.[0]?.wert} className={EINGABE}>
                  {f.optionen?.map((o) => (
                    <option key={o.wert} value={o.wert}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : f.typ === "textarea" ? (
                <textarea name={f.name} defaultValue={def} rows={2} className={EINGABE} />
              ) : (
                <input
                  name={f.name}
                  type={f.typ === "datum" ? "date" : "text"}
                  inputMode={["zahl", "geld", "prozent"].includes(f.typ) ? "decimal" : undefined}
                  defaultValue={f.typ === "datum" ? def.slice(0, 10) : def}
                  required={f.pflicht}
                  className={EINGABE}
                />
              )}
              {"hinweis" in f && f.hinweis && <span className="mt-0.5 block text-[11px] text-slate-500">{f.hinweis}</span>}
            </label>
          );
        })}
      </div>
      {status.fehler && <p className="mt-3 text-sm text-red-600">{status.fehler}</p>}
      <div className="mt-4 flex gap-2">
        <button type="submit" disabled={pending} className={KNOPF_PRIMAER}>
          {pending ? "Speichert …" : "Speichern"}
        </button>
        {!startOffen && (
          <button type="button" className={KNOPF_SEKUNDAER} onClick={() => setOffen(false)}>
            Abbrechen
          </button>
        )}
      </div>
    </form>
  );
}
