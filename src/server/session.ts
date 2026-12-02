import { asc, eq } from "drizzle-orm";
import { cookies } from "next/headers";

import { getDb, schema as s } from "@/server/db";

export const STAFF_COOKIE = "synona_staff";

export type CurrentStaff = typeof s.staff.$inferSelect;

/**
 * Staff yang sedang "masuk". Prototipe belum punya login (F-01 menyusul):
 * pilihan disimpan di cookie lewat menu "Masuk sebagai" di sidebar. Bawaan: supervisor pertama.
 */
export async function getCurrentStaff(): Promise<CurrentStaff | null> {
  const db = getDb();
  const id = (await cookies()).get(STAFF_COOKIE)?.value;
  if (id && /^[0-9a-f-]{36}$/i.test(id)) {
    const [row] = await db.select().from(s.staff).where(eq(s.staff.id, id)).limit(1);
    if (row?.isActive) return row;
  }
  const [supervisor] = await db
    .select()
    .from(s.staff)
    .where(eq(s.staff.role, "supervisor"))
    .orderBy(asc(s.staff.name))
    .limit(1);
  if (supervisor) return supervisor;
  const [anyone] = await db.select().from(s.staff).orderBy(asc(s.staff.name)).limit(1);
  return anyone ?? null;
}

export const canSupervise = (st: CurrentStaff | null) => st?.role === "admin" || st?.role === "supervisor";
export const canAdminister = (st: CurrentStaff | null) => st?.role === "admin" || st?.role === "supervisor";
