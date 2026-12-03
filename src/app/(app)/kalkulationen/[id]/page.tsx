import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Ladeanzeige, Seite } from "@/components/ui";
import { requireUser } from "@/lib/server/auth";
import { ladeKalkulation } from "@/lib/server/daten";
import { Rechner } from "../Rechner";

async function Bearbeiten({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const id = Number((await params).id);
  const k = Number.isFinite(id) ? await ladeKalkulation(id) : null;
  if (!k) notFound();
  return <Rechner key={k.id} id={k.id} name={k.name} adresse={k.adresse ?? ""} status={k.status} objektId={k.objektId} input={k.input} />;
}

export default function Page(props: PageProps<"/kalkulationen/[id]">) {
  return (
    <Seite titel="Ankaufsprüfung">
      <Suspense fallback={<Ladeanzeige />}>
        <Bearbeiten params={props.params} />
      </Suspense>
    </Seite>
  );
}
