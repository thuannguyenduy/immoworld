import { Suspense } from "react";
import { Ladeanzeige, Seite } from "@/components/ui";
import { beispielInput, neueKalkulation } from "@/lib/calc/beispiel";
import { requireUser } from "@/lib/server/auth";
import { Rechner } from "../Rechner";

async function Neu({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser();
  const beispiel = (await searchParams).beispiel === "1";
  return (
    <Rechner
      id={null}
      name={beispiel ? "Beispiel-Wohnung" : ""}
      adresse={beispiel ? "Musterstraße 11, 12345 Musterstadt" : ""}
      status="offen"
      objektId={null}
      input={beispiel ? beispielInput : neueKalkulation()}
    />
  );
}

export default function Page(props: PageProps<"/kalkulationen/neu">) {
  return (
    <Seite titel="Neue Ankaufsprüfung">
      <Suspense fallback={<Ladeanzeige />}>
        <Neu searchParams={props.searchParams} />
      </Suspense>
    </Seite>
  );
}
