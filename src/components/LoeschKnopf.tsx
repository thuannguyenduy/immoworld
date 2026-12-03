"use client";

import { loeschen } from "@/app/actions";
import type { EntitaetName } from "@/lib/entities";

export function LoeschKnopf({ entitaet, id, zurueck, label = "Löschen" }: { entitaet: EntitaetName; id: number; zurueck?: string; label?: string }) {
  return (
    <button
      type="button"
      className="text-xs font-medium text-red-600 hover:underline"
      onClick={async () => {
        if (confirm("Wirklich löschen? Zugehörige Daten werden ebenfalls entfernt.")) await loeschen(entitaet, id, zurueck);
      }}
    >
      {label}
    </button>
  );
}
