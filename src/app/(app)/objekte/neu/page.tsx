import { Suspense } from "react";
import { EntityForm } from "@/components/EntityForm";
import { Seite } from "@/components/ui";
import { requireUser } from "@/lib/server/auth";

async function Formular() {
  await requireUser();
  return <EntityForm entitaet="objekt" offen werte={{ typ: "MFH", status: "bestand", gebaeudeanteil: 0.75, afaSatz: 0.02 }} />;
}

export default function Page() {
  return (
    <Seite titel="Neues Objekt" unter="Einheiten, Mietverträge, Darlehen und Kosten ergänzt du im nächsten Schritt.">
      <Suspense fallback={null}>
        <Formular />
      </Suspense>
    </Seite>
  );
}
