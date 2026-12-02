import { and, asc, count, eq, inArray } from "drizzle-orm";

import { getDb, schema as s } from "@/server/db";

import type { AgentCandidate } from "./routing";

export type Role = (typeof s.roleEnum.enumValues)[number];

export type StaffRow = {
  id: string;
  name: string;
  email: string;
  role: Role;
  isOnline: boolean;
  isActive: boolean;
  maxActiveChats: number;
  brandIds: string[];
  activeChats: number;
};

/** Semua staff + brand yang dipegang + jumlah chat aktif. F-03 */
export async function listStaff(): Promise<StaffRow[]> {
  const db = getDb();
  const [staff, links, loads] = await Promise.all([
    db.select().from(s.staff).orderBy(asc(s.staff.role), asc(s.staff.name)),
    db.select().from(s.staffBrands),
    db
      .select({ staffId: s.conversations.assignedStaffId, n: count() })
      .from(s.conversations)
      .where(eq(s.conversations.status, "assigned"))
      .groupBy(s.conversations.assignedStaffId),
  ]);
  const loadById = new Map(loads.map((l) => [l.staffId, Number(l.n)]));
  return staff.map((st) => ({
    id: st.id,
    name: st.name,
    email: st.email,
    role: st.role,
    isOnline: st.isOnline,
    isActive: st.isActive,
    maxActiveChats: st.maxActiveChats,
    brandIds: links.filter((l) => l.staffId === st.id).map((l) => l.brandId),
    activeChats: loadById.get(st.id) ?? 0,
  }));
}

export async function agentCandidates(): Promise<AgentCandidate[]> {
  const all = await listStaff();
  return all.filter((a) => a.role === "agent");
}

export async function getStaff(id: string) {
  const rows = await getDb().select().from(s.staff).where(eq(s.staff.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function createStaff(input: { name: string; email: string; role: Role; maxActiveChats: number; brandIds: string[] }) {
  const db = getDb();
  const [row] = await db
    .insert(s.staff)
    .values({ name: input.name, email: input.email.toLowerCase(), role: input.role, maxActiveChats: input.maxActiveChats })
    .returning();
  await setStaffBrands(row.id, input.brandIds);
  return row;
}

export async function updateStaff(
  id: string,
  input: { name: string; email: string; role: Role; maxActiveChats: number; isActive: boolean; brandIds: string[] },
) {
  await getDb()
    .update(s.staff)
    .set({
      name: input.name,
      email: input.email.toLowerCase(),
      role: input.role,
      maxActiveChats: input.maxActiveChats,
      isActive: input.isActive,
      isOnline: input.isActive ? undefined : false,
    })
    .where(eq(s.staff.id, id));
  await setStaffBrands(id, input.brandIds);
}

export async function setStaffBrands(staffId: string, brandIds: string[]) {
  const db = getDb();
  await db.delete(s.staffBrands).where(eq(s.staffBrands.staffId, staffId));
  if (brandIds.length) await db.insert(s.staffBrands).values(brandIds.map((brandId) => ({ staffId, brandId })));
}

export async function setOnline(staffId: string, isOnline: boolean) {
  await getDb().update(s.staff).set({ isOnline }).where(and(eq(s.staff.id, staffId), eq(s.staff.isActive, true)));
}

export async function brandIdsOf(staffId: string): Promise<string[]> {
  const rows = await getDb().select().from(s.staffBrands).where(eq(s.staffBrands.staffId, staffId));
  return rows.map((r) => r.brandId);
}

export async function staffNames(ids: string[]) {
  if (!ids.length) return new Map<string, string>();
  const rows = await getDb().select({ id: s.staff.id, name: s.staff.name }).from(s.staff).where(inArray(s.staff.id, ids));
  return new Map(rows.map((r) => [r.id, r.name]));
}
