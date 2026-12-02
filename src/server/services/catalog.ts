import { asc, count, eq, gte } from "drizzle-orm";

import { getDb, schema as s } from "@/server/db";

/** Brand, principal, dan label topik. F-02, F-14 */

export async function listPrincipals() {
  return getDb().select().from(s.principals).orderBy(asc(s.principals.name));
}

export async function listBrands() {
  const db = getDb();
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [brands, chats, links] = await Promise.all([
    db
      .select({ brand: s.brands, principalName: s.principals.name })
      .from(s.brands)
      .innerJoin(s.principals, eq(s.principals.id, s.brands.principalId))
      .orderBy(asc(s.brands.menuOrder), asc(s.brands.name)),
    db
      .select({ brandId: s.conversations.brandId, n: count() })
      .from(s.conversations)
      .where(gte(s.conversations.startedAt, since))
      .groupBy(s.conversations.brandId),
    db
      .select({ brandId: s.staffBrands.brandId, name: s.staff.name, isOnline: s.staff.isOnline })
      .from(s.staffBrands)
      .innerJoin(s.staff, eq(s.staff.id, s.staffBrands.staffId)),
  ]);
  const chatsBy = new Map(chats.map((c) => [c.brandId, Number(c.n)]));
  return brands.map(({ brand, principalName }) => ({
    ...brand,
    principalName,
    chats30d: chatsBy.get(brand.id) ?? 0,
    agents: links.filter((l) => l.brandId === brand.id).map((l) => ({ name: l.name, isOnline: l.isOnline })),
  }));
}

export async function activeBrandOptions() {
  return getDb()
    .select({ id: s.brands.id, name: s.brands.name })
    .from(s.brands)
    .where(eq(s.brands.isActive, true))
    .orderBy(asc(s.brands.menuOrder), asc(s.brands.name));
}

export function slugify(name: string) {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

export async function createBrand(input: { name: string; principalId: string; menuOrder: number }) {
  const db = getDb();
  const base = slugify(input.name) || "brand";
  const existing = await db.select({ code: s.brands.code }).from(s.brands);
  let code = base;
  for (let i = 2; existing.some((e) => e.code === code); i++) code = `${base}-${i}`;
  await db.insert(s.brands).values({ ...input, code });
}

export async function updateBrand(id: string, input: { name: string; principalId: string; menuOrder: number; isActive: boolean }) {
  await getDb().update(s.brands).set(input).where(eq(s.brands.id, id));
}

export async function createPrincipal(input: { name: string; contactEmail: string | null }) {
  await getDb().insert(s.principals).values(input);
}

export async function updatePrincipal(id: string, input: { name: string; contactEmail: string | null }) {
  await getDb().update(s.principals).set(input).where(eq(s.principals.id, id));
}

export async function listLabels(onlyActive = false) {
  const db = getDb();
  const q = db.select().from(s.topicLabels);
  return (onlyActive ? q.where(eq(s.topicLabels.isActive, true)) : q).orderBy(asc(s.topicLabels.name));
}

export async function createLabel(name: string) {
  await getDb().insert(s.topicLabels).values({ name });
}

export async function setLabelActive(id: string, isActive: boolean) {
  await getDb().update(s.topicLabels).set({ isActive }).where(eq(s.topicLabels.id, id));
}
