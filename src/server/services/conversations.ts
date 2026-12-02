import { aliasedTable, and, asc, count, desc, eq, ilike, inArray, isNotNull, ne, or, type SQL } from "drizzle-orm";

import { getDb, schema as s } from "@/server/db";

import { chooseAgent } from "./routing";
import { getSettings, isWithinBusinessHours } from "./settings";
import { agentCandidates } from "./staff";

export type Channel = (typeof s.channelEnum.enumValues)[number];
export type ConversationStatus = (typeof s.conversationStatusEnum.enumValues)[number];

export type InboxTab = "saya" | "antrean" | "semua" | "selesai";

export type InboxItem = {
  id: string;
  status: ConversationStatus;
  channel: Channel;
  customerName: string;
  brandName: string | null;
  staffName: string | null;
  startedAt: Date;
  queuedAt: Date | null;
  lastMessage: string;
  lastMessageAt: Date;
  /** Pesan terakhir dari customer dan belum dibalas */
  awaitingReply: boolean;
};

const assignedStaff = aliasedTable(s.staff, "assigned_staff");

function baseConversationSelect() {
  return getDb()
    .select({
      id: s.conversations.id,
      status: s.conversations.status,
      channel: s.conversations.channel,
      customerName: s.customers.name,
      customerPhone: s.customers.phone,
      brandName: s.brands.name,
      staffName: assignedStaff.name,
      startedAt: s.conversations.startedAt,
      queuedAt: s.conversations.queuedAt,
      closedAt: s.conversations.closedAt,
    })
    .from(s.conversations)
    .innerJoin(s.customers, eq(s.customers.id, s.conversations.customerId))
    .leftJoin(s.brands, eq(s.brands.id, s.conversations.brandId))
    .leftJoin(assignedStaff, eq(assignedStaff.id, s.conversations.assignedStaffId));
}

async function lastMessages(ids: string[]) {
  const map = new Map<string, { body: string; sentAt: Date; senderType: string }>();
  if (!ids.length) return map;
  const rows = await getDb()
    .select({
      conversationId: s.messages.conversationId,
      body: s.messages.body,
      sentAt: s.messages.sentAt,
      senderType: s.messages.senderType,
    })
    .from(s.messages)
    .where(inArray(s.messages.conversationId, ids))
    .orderBy(desc(s.messages.sentAt));
  for (const r of rows) if (!map.has(r.conversationId)) map.set(r.conversationId, r);
  return map;
}

/** Daftar chat di inbox sesuai tab dan peran. F-07, F-10 */
export async function listInbox(opts: {
  tab: InboxTab;
  staffId: string;
  supervisor: boolean;
  brandIds: string[];
}): Promise<InboxItem[]> {
  const c = s.conversations;
  let where: SQL | undefined;
  if (opts.tab === "saya") where = and(eq(c.status, "assigned"), eq(c.assignedStaffId, opts.staffId));
  else if (opts.tab === "antrean")
    where = opts.supervisor
      ? eq(c.status, "queued")
      : opts.brandIds.length
        ? and(eq(c.status, "queued"), inArray(c.brandId, opts.brandIds))
        : eq(c.id, "00000000-0000-0000-0000-000000000000");
  else if (opts.tab === "semua") where = ne(c.status, "closed");
  else where = opts.supervisor ? eq(c.status, "closed") : and(eq(c.status, "closed"), eq(c.assignedStaffId, opts.staffId));

  const order = opts.tab === "selesai" ? [desc(c.closedAt)] : opts.tab === "antrean" ? [asc(c.queuedAt)] : [desc(c.startedAt)];
  const rows = await baseConversationSelect()
    .where(where)
    .orderBy(...order)
    .limit(opts.tab === "selesai" ? 40 : 200);

  const last = await lastMessages(rows.map((r) => r.id));
  return rows.map((r) => {
    const m = last.get(r.id);
    return {
      id: r.id,
      status: r.status,
      channel: r.channel,
      customerName: r.customerName ?? r.customerPhone ?? "Customer",
      brandName: r.brandName,
      staffName: r.staffName,
      startedAt: r.startedAt,
      queuedAt: r.queuedAt,
      lastMessage: m?.body ?? "",
      lastMessageAt: m?.sentAt ?? r.startedAt,
      awaitingReply: r.status !== "closed" && m?.senderType === "customer",
    };
  });
}

export async function inboxCounts(opts: { staffId: string; supervisor: boolean; brandIds: string[] }) {
  const c = s.conversations;
  const db = getDb();
  const queuedWhere = opts.supervisor
    ? eq(c.status, "queued")
    : opts.brandIds.length
      ? and(eq(c.status, "queued"), inArray(c.brandId, opts.brandIds))
      : eq(c.id, "00000000-0000-0000-0000-000000000000");
  const [[mine], [queued], [open]] = await Promise.all([
    db.select({ n: count() }).from(c).where(and(eq(c.status, "assigned"), eq(c.assignedStaffId, opts.staffId))),
    db.select({ n: count() }).from(c).where(queuedWhere),
    db.select({ n: count() }).from(c).where(ne(c.status, "closed")),
  ]);
  return { saya: Number(mine.n), antrean: Number(queued.n), semua: Number(open.n) };
}

/** Satu percakapan lengkap + riwayat customer. F-07 */
export async function getThread(id: string) {
  const db = getDb();
  const [conv] = await db
    .select({
      conversation: s.conversations,
      customer: s.customers,
      brandName: s.brands.name,
      staffName: assignedStaff.name,
      labelName: s.topicLabels.name,
    })
    .from(s.conversations)
    .innerJoin(s.customers, eq(s.customers.id, s.conversations.customerId))
    .leftJoin(s.brands, eq(s.brands.id, s.conversations.brandId))
    .leftJoin(assignedStaff, eq(assignedStaff.id, s.conversations.assignedStaffId))
    .leftJoin(s.topicLabels, eq(s.topicLabels.id, s.conversations.topicLabelId))
    .where(eq(s.conversations.id, id))
    .limit(1);
  if (!conv) return null;

  const [messages, [rating], history] = await Promise.all([
    db
      .select({
        id: s.messages.id,
        direction: s.messages.direction,
        senderType: s.messages.senderType,
        body: s.messages.body,
        sentAt: s.messages.sentAt,
        staffName: s.staff.name,
      })
      .from(s.messages)
      .leftJoin(s.staff, eq(s.staff.id, s.messages.staffId))
      .where(eq(s.messages.conversationId, id))
      .orderBy(asc(s.messages.sentAt)),
    db.select().from(s.ratings).where(eq(s.ratings.conversationId, id)).limit(1),
    db
      .select({
        id: s.conversations.id,
        startedAt: s.conversations.startedAt,
        status: s.conversations.status,
        channel: s.conversations.channel,
        brandName: s.brands.name,
        staffName: assignedStaff.name,
        labelName: s.topicLabels.name,
        score: s.ratings.score,
      })
      .from(s.conversations)
      .leftJoin(s.brands, eq(s.brands.id, s.conversations.brandId))
      .leftJoin(assignedStaff, eq(assignedStaff.id, s.conversations.assignedStaffId))
      .leftJoin(s.topicLabels, eq(s.topicLabels.id, s.conversations.topicLabelId))
      .leftJoin(s.ratings, eq(s.ratings.conversationId, s.conversations.id))
      .where(and(eq(s.conversations.customerId, conv.customer.id), ne(s.conversations.id, id)))
      .orderBy(desc(s.conversations.startedAt))
      .limit(8),
  ]);

  return { ...conv, messages, rating: rating ?? null, history };
}

async function findCustomer(input: { customerId?: string; name?: string; phone?: string; email?: string }) {
  const db = getDb();
  if (input.customerId) {
    const [row] = await db.select().from(s.customers).where(eq(s.customers.id, input.customerId)).limit(1);
    if (row) return row;
  }
  const conds: SQL[] = [];
  if (input.phone) conds.push(eq(s.customers.phone, input.phone));
  if (input.email) conds.push(eq(s.customers.email, input.email.toLowerCase()));
  if (conds.length) {
    const [row] = await db.select().from(s.customers).where(or(...conds)).limit(1);
    if (row) return row;
  }
  const [created] = await db
    .insert(s.customers)
    .values({ name: input.name || null, phone: input.phone || null, email: input.email?.toLowerCase() || null })
    .returning();
  return created;
}

/** Agent yang terakhir melayani customer ini untuk brand yang sama. F-09 */
async function previousAgentId(customerId: string, brandId: string, excludeId?: string) {
  const conds: SQL[] = [
    eq(s.conversations.customerId, customerId),
    eq(s.conversations.brandId, brandId),
    isNotNull(s.conversations.assignedStaffId),
  ];
  if (excludeId) conds.push(ne(s.conversations.id, excludeId));
  const [row] = await getDb()
    .select({ staffId: s.conversations.assignedStaffId })
    .from(s.conversations)
    .where(and(...conds))
    .orderBy(desc(s.conversations.startedAt))
    .limit(1);
  return row?.staffId ?? null;
}

/** Jalankan aturan routing untuk chat yang sudah punya brand. F-08, F-09 */
async function routeConversation(conversationId: string, customerId: string, brandId: string, at: Date) {
  const db = getDb();
  const decision = chooseAgent({
    brandId,
    previousAgentId: await previousAgentId(customerId, brandId, conversationId),
    agents: await agentCandidates(),
  });
  if (decision.kind === "assigned") {
    await db
      .update(s.conversations)
      .set({ status: "assigned", assignedStaffId: decision.agentId, assignedAt: at, queuedAt: at, brandId })
      .where(eq(s.conversations.id, conversationId));
  } else {
    await db
      .update(s.conversations)
      .set({ status: "queued", queuedAt: at, brandId })
      .where(eq(s.conversations.id, conversationId));
  }
  return decision;
}

/**
 * Simulasi chat masuk (pengganti webhook selama prototipe).
 * WhatsApp: pesan pertama → menu brand otomatis → customer memilih brand → routing.
 * Email: brand dipilih dari alamat tujuan, langsung routing.
 */
export async function simulateInbound(input: {
  customerId?: string;
  name?: string;
  phone?: string;
  email?: string;
  channel: Channel;
  brandId: string;
  text: string;
}) {
  const db = getDb();
  const settings = await getSettings();
  const customer = await findCustomer(input);
  const now = new Date();
  const [brand] = await db.select().from(s.brands).where(eq(s.brands.id, input.brandId)).limit(1);
  if (!brand) throw new Error("Brand tidak ditemukan");

  const [conv] = await db
    .insert(s.conversations)
    .values({ customerId: customer.id, channel: input.channel, status: "menu", startedAt: now })
    .returning();

  const t = (ms: number) => new Date(now.getTime() + ms);
  const msgs: (typeof s.messages.$inferInsert)[] = [
    { conversationId: conv.id, direction: "inbound", senderType: "customer", body: input.text, sentAt: now },
  ];
  if (input.channel === "whatsapp") {
    msgs.push(
      { conversationId: conv.id, direction: "outbound", senderType: "system", body: settings.menuText, sentAt: t(1000) },
      { conversationId: conv.id, direction: "inbound", senderType: "customer", body: brand.name, sentAt: t(2000) },
    );
  }
  if (!isWithinBusinessHours(now, settings.businessHours)) {
    msgs.push({ conversationId: conv.id, direction: "outbound", senderType: "system", body: settings.offHoursText, sentAt: t(3000) });
  }
  await db.insert(s.messages).values(msgs);
  const decision = await routeConversation(conv.id, customer.id, brand.id, t(2000));
  return { conversationId: conv.id, decision };
}

async function getConversation(id: string) {
  const [row] = await getDb().select().from(s.conversations).where(eq(s.conversations.id, id)).limit(1);
  if (!row) throw new Error("Percakapan tidak ditemukan");
  return row;
}

/** Balasan customer (simulasi) di chat yang masih terbuka */
export async function addCustomerMessage(conversationId: string, text: string) {
  const conv = await getConversation(conversationId);
  if (conv.status === "closed") throw new Error("Chat sudah ditutup");
  await getDb()
    .insert(s.messages)
    .values({ conversationId, direction: "inbound", senderType: "customer", body: text, sentAt: new Date() });
}

/** Ambil chat dari antrean. F-07 */
export async function takeConversation(conversationId: string, staffId: string) {
  const conv = await getConversation(conversationId);
  if (conv.status !== "queued") throw new Error("Chat ini sudah diambil agent lain");
  await getDb()
    .update(s.conversations)
    .set({ status: "assigned", assignedStaffId: staffId, assignedAt: new Date() })
    .where(and(eq(s.conversations.id, conversationId), eq(s.conversations.status, "queued")));
}

/** Balasan agent. Balasan pertama mengisi first_response_at (dasar FRT). F-07, F-12 */
export async function replyAsAgent(conversationId: string, staffId: string, text: string) {
  const db = getDb();
  const conv = await getConversation(conversationId);
  if (conv.status === "closed") throw new Error("Chat sudah ditutup");
  const now = new Date();
  await db.insert(s.messages).values({
    conversationId,
    direction: "outbound",
    senderType: "agent",
    staffId,
    body: text,
    sentAt: now,
  });
  await db
    .update(s.conversations)
    .set({
      firstResponseAt: conv.firstResponseAt ?? now,
      ...(conv.status !== "assigned" ? { status: "assigned" as const, assignedStaffId: staffId, assignedAt: now } : {}),
    })
    .where(eq(s.conversations.id, conversationId));
}

/** Tutup chat: label topik wajib, brand wajib bila belum ada, lalu kirim permintaan rating. F-11, F-14 */
export async function closeConversation(conversationId: string, input: { labelId: string; brandId?: string }) {
  const db = getDb();
  const conv = await getConversation(conversationId);
  if (conv.status === "closed") return;
  const brandId = conv.brandId ?? input.brandId;
  if (!brandId) throw new Error("Pilih brand dulu sebelum menutup chat");
  const settings = await getSettings();
  const now = new Date();
  await db
    .update(s.conversations)
    .set({ status: "closed", closedAt: now, topicLabelId: input.labelId, brandId })
    .where(eq(s.conversations.id, conversationId));
  await db
    .insert(s.messages)
    .values({ conversationId, direction: "outbound", senderType: "system", body: settings.ratingText, sentAt: now });
}

/** Rating dari customer (simulasi tombol bintang di WhatsApp). F-11 */
export async function submitRating(conversationId: string, score: number, comment?: string) {
  if (!Number.isInteger(score) || score < 1 || score > 5) throw new Error("Rating harus 1–5");
  const conv = await getConversation(conversationId);
  if (conv.status !== "closed") throw new Error("Rating hanya untuk chat yang sudah ditutup");
  const db = getDb();
  await db
    .insert(s.ratings)
    .values({ conversationId, score, comment: comment || null, ratedAt: new Date() })
    .onConflictDoNothing();
  await db.insert(s.messages).values({
    conversationId,
    direction: "inbound",
    senderType: "customer",
    body: `${"★".repeat(score)}${comment ? ` — ${comment}` : ""}`,
    sentAt: new Date(),
  });
}

/** Pindahkan chat ke agent lain (supervisor). F-10 */
export async function reassignConversation(conversationId: string, staffId: string) {
  const conv = await getConversation(conversationId);
  if (conv.status === "closed") throw new Error("Chat sudah ditutup");
  await getDb()
    .update(s.conversations)
    .set({ status: "assigned", assignedStaffId: staffId, assignedAt: new Date() })
    .where(eq(s.conversations.id, conversationId));
}

export async function recentCustomers(limit = 40) {
  return getDb()
    .select({ id: s.customers.id, name: s.customers.name, phone: s.customers.phone, email: s.customers.email })
    .from(s.customers)
    .orderBy(desc(s.customers.createdAt), asc(s.customers.name))
    .limit(limit);
}

// ---------- Daftar semua percakapan (menu Percakapan) ----------

export type ConversationFilters = {
  status?: ConversationStatus;
  brandId?: string;
  channel?: Channel;
  staffId?: string;
  q?: string;
  page: number;
};

export const PAGE_SIZE = 30;

export async function listConversations(f: ConversationFilters) {
  const c = s.conversations;
  const conds: SQL[] = [];
  if (f.status) conds.push(eq(c.status, f.status));
  if (f.brandId) conds.push(eq(c.brandId, f.brandId));
  if (f.channel) conds.push(eq(c.channel, f.channel));
  if (f.staffId) conds.push(eq(c.assignedStaffId, f.staffId));
  if (f.q) {
    const like = `%${f.q.replace(/[%_]/g, "")}%`;
    conds.push(or(ilike(s.customers.name, like), ilike(s.customers.phone, like), ilike(s.customers.email, like))!);
  }
  const where = conds.length ? and(...conds) : undefined;
  const db = getDb();
  const [rows, [{ n }]] = await Promise.all([
    db
      .select({
        id: c.id,
        status: c.status,
        channel: c.channel,
        startedAt: c.startedAt,
        firstResponseAt: c.firstResponseAt,
        closedAt: c.closedAt,
        customerName: s.customers.name,
        customerPhone: s.customers.phone,
        brandName: s.brands.name,
        staffName: assignedStaff.name,
        labelName: s.topicLabels.name,
        score: s.ratings.score,
      })
      .from(c)
      .innerJoin(s.customers, eq(s.customers.id, c.customerId))
      .leftJoin(s.brands, eq(s.brands.id, c.brandId))
      .leftJoin(assignedStaff, eq(assignedStaff.id, c.assignedStaffId))
      .leftJoin(s.topicLabels, eq(s.topicLabels.id, c.topicLabelId))
      .leftJoin(s.ratings, eq(s.ratings.conversationId, c.id))
      .where(where)
      .orderBy(desc(c.startedAt))
      .limit(PAGE_SIZE)
      .offset((f.page - 1) * PAGE_SIZE),
    db.select({ n: count() }).from(c).innerJoin(s.customers, eq(s.customers.id, c.customerId)).where(where),
  ]);
  return { rows, total: Number(n) };
}
