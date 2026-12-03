import "server-only";
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { and, eq, gt } from "drizzle-orm";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, schema } from "@/db";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export const SESSION_COOKIE = "immo_session";
const SESSION_TAGE = 30;

export async function hashPasswort(passwort: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(passwort, salt, 64);
  return `scrypt:${salt.toString("hex")}:${hash.toString("hex")}`;
}

export async function pruefePasswort(passwort: string, gespeichert: string): Promise<boolean> {
  const [, saltHex, hashHex] = gespeichert.split(":");
  if (!saltHex || !hashHex) return false;
  const hash = await scrypt(passwort, Buffer.from(saltHex, "hex"), 64);
  const soll = Buffer.from(hashHex, "hex");
  return soll.length === hash.length && timingSafeEqual(soll, hash);
}

export async function erstelleSitzung(benutzerId: number) {
  const db = await getDb();
  const token = randomBytes(32).toString("base64url");
  const ablauf = new Date(Date.now() + SESSION_TAGE * 24 * 3600 * 1000);
  await db.insert(schema.sitzungen).values({ token, benutzerId, ablauf });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: ablauf,
  });
}

export async function beendeSitzung() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.delete(schema.sitzungen).where(eq(schema.sitzungen.token, token));
  }
  store.delete(SESSION_COOKIE);
}

export async function aktuellerBenutzer() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  // Alles danach (DB-Zugriff, aktuelles Datum) läuft pro Anfrage, nie im Prerender.
  await io();
  if (!token) return null;
  const db = await getDb();
  const rows = await db
    .select({ id: schema.benutzer.id, name: schema.benutzer.name, email: schema.benutzer.email })
    .from(schema.sitzungen)
    .innerJoin(schema.benutzer, eq(schema.benutzer.id, schema.sitzungen.benutzerId))
    .where(and(eq(schema.sitzungen.token, token), gt(schema.sitzungen.ablauf, new Date())))
    .limit(1);
  return rows[0] ?? null;
}

/** In jeder Seite und jeder Server Action aufrufen. */
export async function requireUser() {
  const user = await aktuellerBenutzer();
  if (!user) redirect("/login");
  return user;
}
