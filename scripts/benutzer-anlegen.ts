/**
 * Benutzer anlegen oder Passwort setzen:
 *   npm run benutzer -- "Vorname Name" email@beispiel.de "Passwort"
 */
import fs from "node:fs";
import path from "node:path";
import { randomBytes, scryptSync } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import { migrate as migratePostgres } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import * as schema from "../src/db/schema";

async function main() {
  const [name, email, passwort] = process.argv.slice(2);
  if (!name || !email || !passwort || passwort.length < 10) {
    console.error('Aufruf: npm run benutzer -- "Name" email@beispiel.de "Passwort (mind. 10 Zeichen)"');
    process.exit(1);
  }
  const migrationsFolder = path.join(process.cwd(), "drizzle");
  let db;
  let close: () => Promise<void>;
  if (process.env.DATABASE_URL) {
    const client = postgres(process.env.DATABASE_URL, { max: 1 });
    db = drizzlePostgres(client, { schema });
    await migratePostgres(db, { migrationsFolder });
    close = () => client.end();
  } else {
    const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite");
    fs.mkdirSync(dir, { recursive: true });
    const client = new PGlite(dir);
    db = drizzlePglite(client, { schema });
    await migratePglite(db, { migrationsFolder });
    close = () => client.close();
  }
  const salt = randomBytes(16);
  const hash = `scrypt:${salt.toString("hex")}:${scryptSync(passwort, salt, 64).toString("hex")}`;
  await db
    .insert(schema.benutzer)
    .values({ name, email: email.toLowerCase(), passwortHash: hash })
    .onConflictDoUpdate({ target: schema.benutzer.email, set: { name, passwortHash: hash } });
  console.log(`Benutzer ${email} gespeichert.`);
  await close();
}

main();
