"use client";

import { useActionState } from "react";
import { anmelden, type FormStatus } from "@/app/actions";
import { EINGABE, KNOPF_PRIMAER } from "@/components/ui";

export default function LoginPage() {
  const [status, action, pending] = useActionState<FormStatus, FormData>(anmelden, {});
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4">
      <form action={action} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-8 shadow-xl">
        <div>
          <div className="text-2xl font-bold tracking-tight">IVIMU</div>
          <div className="text-sm text-slate-500">Immobilien-Cockpit · Anmeldung</div>
        </div>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">E-Mail</span>
          <input name="email" type="email" autoComplete="username" required defaultValue={status.eingabe?.email ?? ""} className={EINGABE} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">Passwort</span>
          <input name="passwort" type="password" autoComplete="current-password" required className={EINGABE} />
        </label>
        {status.fehler && <p className="text-sm text-red-600">{status.fehler}</p>}
        <button disabled={pending} className={`${KNOPF_PRIMAER} w-full justify-center`}>
          {pending ? "Anmelden …" : "Anmelden"}
        </button>
      </form>
    </div>
  );
}
