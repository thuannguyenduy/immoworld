import { Suspense } from "react";
import { abmelden } from "@/app/actions";
import { Nav } from "@/components/Nav";
import { requireUser } from "@/lib/server/auth";

async function Benutzer() {
  const u = await requireUser();
  return (
    <form action={abmelden} className="flex items-center justify-between gap-2 text-xs text-slate-400">
      <span className="truncate">{u.name}</span>
      <button className="rounded px-2 py-1 hover:bg-slate-800 hover:text-white">Abmelden</button>
    </form>
  );
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex shrink-0 flex-col gap-4 bg-slate-900 px-3 py-4 md:sticky md:top-0 md:h-screen md:w-56">
        <div className="px-3">
          <div className="text-lg font-bold tracking-tight text-white">IVIMU</div>
          <div className="text-xs text-slate-400">Immobilien-Cockpit</div>
        </div>
        <Suspense fallback={<div className="h-64" />}>
          <Nav />
        </Suspense>
        <div className="mt-auto hidden px-3 md:block">
          <Suspense fallback={null}>
            <Benutzer />
          </Suspense>
        </div>
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
