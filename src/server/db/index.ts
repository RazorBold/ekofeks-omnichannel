import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL belum diisi. Salin .env.example ke .env.local lalu isi connection string Neon.");
}

/**
 * Neon dipakai lewat driver HTTP serverless (cocok untuk Vercel).
 * Postgres lokal (untuk test/dev tanpa internet) dipakai lewat node-postgres.
 */
const isNeon = url.includes("neon.tech");

export const db = isNeon
  ? drizzleNeon(neon(url), { schema })
  : drizzlePg(new Pool({ connectionString: url }), { schema });

export { schema };
