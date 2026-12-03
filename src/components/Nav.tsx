"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Übersicht" },
  { href: "/objekte", label: "Objekte" },
  { href: "/mieten", label: "Mieteingänge" },
  { href: "/finanzierung", label: "Finanzierung" },
  { href: "/sanierung", label: "Sanierung" },
  { href: "/kalkulationen", label: "Ankaufsprüfung" },
];

export function Nav() {
  const p = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col">
      {LINKS.map((l) => {
        const aktiv = l.href === "/" ? p === "/" : p.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${
              aktiv ? "bg-teal-700 text-white" : "text-slate-300 hover:bg-slate-800 hover:text-white"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
