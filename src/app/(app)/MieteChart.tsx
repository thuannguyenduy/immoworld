"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { eur } from "@/lib/format";

export function MieteChart({ daten }: { daten: { name: string; miete: number; kapitaldienst: number; cashflow: number }[] }) {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={daten} margin={{ left: 10, right: 10 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
          <YAxis tickFormatter={(v) => `${Math.round(v / 1000)}k`} tick={{ fontSize: 12 }} />
          <Tooltip formatter={(v) => eur(Number(v))} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="miete" name="Kaltmiete" fill="#0f766e" radius={[3, 3, 0, 0]} />
          <Bar dataKey="kapitaldienst" name="Kapitaldienst" fill="#94a3b8" radius={[3, 3, 0, 0]} />
          <Bar dataKey="cashflow" name="Cashflow" fill="#f59e0b" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
