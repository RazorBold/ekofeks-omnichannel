import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

function createDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL belum diisi. Salin .env.example ke .env.local lalu isi connection string Neon.");
  }
  // Neon lewat driver HTTP serverless (cocok untuk Vercel); Postgres lokal lewat node-postgres.
  if (url.includes("neon.tech")) return drizzleNeon(neon(url), { schema });
  return drizzlePg(new Pool({ connectionString: url }), { schema });
}

type Db = ReturnType<typeof createDb>;
let instance: Db | undefined;

/** Koneksi dibuat saat pertama dipakai, bukan saat file di-import (supaya build tidak butuh DATABASE_URL). */
export function getDb(): Db {
  instance ??= createDb();
  return instance;
}

export { schema };
