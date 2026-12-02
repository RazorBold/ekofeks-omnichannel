import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const roleEnum = pgEnum("role", ["admin", "supervisor", "agent"]);
export const channelEnum = pgEnum("channel", ["whatsapp", "email", "instagram", "webchat", "tiktok"]);
/** menu: menunggu customer pilih brand · queued: di antrean brand · assigned: dipegang agent · closed: selesai */
export const conversationStatusEnum = pgEnum("conversation_status", ["menu", "queued", "assigned", "closed"]);
export const directionEnum = pgEnum("direction", ["inbound", "outbound"]);
export const senderTypeEnum = pgEnum("sender_type", ["customer", "agent", "system"]);

/** Pemilik brand (penerima laporan). F-02 */
export const principals = pgTable("principals", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  contactEmail: text("contact_email"),
  isDemo: boolean("is_demo").notNull().default(false),
  ...timestamps,
});

/** Brand yang dipilih customer di menu awal. F-02 */
export const brands = pgTable(
  "brands",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    principalId: uuid("principal_id")
      .notNull()
      .references(() => principals.id),
    name: text("name").notNull(),
    code: text("code").notNull(),
    menuOrder: integer("menu_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    isDemo: boolean("is_demo").notNull().default(false),
    ...timestamps,
  },
  (t) => [uniqueIndex("brands_code_idx").on(t.code), index("brands_principal_idx").on(t.principalId)],
);

/** Admin, supervisor, dan agent. Nanti ditautkan ke akun login (Better Auth) lewat auth_user_id. F-03 */
export const staff = pgTable(
  "staff",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    authUserId: text("auth_user_id"),
    name: text("name").notNull(),
    email: text("email").notNull(),
    role: roleEnum("role").notNull().default("agent"),
    isOnline: boolean("is_online").notNull().default(false),
    maxActiveChats: integer("max_active_chats").notNull().default(8),
    isActive: boolean("is_active").notNull().default(true),
    isDemo: boolean("is_demo").notNull().default(false),
    ...timestamps,
  },
  (t) => [uniqueIndex("staff_email_idx").on(t.email)],
);

/** Brand yang dipegang tiap agent (banyak ke banyak). F-03, F-08 */
export const staffBrands = pgTable(
  "staff_brands",
  {
    staffId: uuid("staff_id")
      .notNull()
      .references(() => staff.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.staffId, t.brandId] }), index("staff_brands_brand_idx").on(t.brandId)],
);

/** Customer lintas channel. Nomor WA dan email dipakai untuk mengenali customer lama. F-09 */
export const customers = pgTable(
  "customers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name"),
    phone: text("phone"),
    email: text("email"),
    isDemo: boolean("is_demo").notNull().default(false),
    ...timestamps,
  },
  (t) => [uniqueIndex("customers_phone_idx").on(t.phone), uniqueIndex("customers_email_idx").on(t.email)],
);

/** Label topik yang dipilih agent saat menutup chat. Dasar trending per brand. F-14 */
export const topicLabels = pgTable("topic_labels", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  ...timestamps,
});

/** Satu sesi percakapan, dari pesan pertama sampai ditutup. Unit hitung "Global chat". */
export const conversations = pgTable(
  "conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id),
    channel: channelEnum("channel").notNull(),
    brandId: uuid("brand_id").references(() => brands.id),
    status: conversationStatusEnum("status").notNull().default("menu"),
    assignedStaffId: uuid("assigned_staff_id").references(() => staff.id),
    topicLabelId: uuid("topic_label_id").references(() => topicLabels.id),
    /** Pesan pertama customer masuk */
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    /** Customer selesai memilih brand dan chat masuk antrean */
    queuedAt: timestamp("queued_at", { withTimezone: true }),
    assignedAt: timestamp("assigned_at", { withTimezone: true }),
    /** Balasan pertama agent manusia. Dasar FRT. */
    firstResponseAt: timestamp("first_response_at", { withTimezone: true }),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    isDemo: boolean("is_demo").notNull().default(false),
    ...timestamps,
  },
  (t) => [
    index("conversations_started_idx").on(t.startedAt),
    index("conversations_brand_idx").on(t.brandId, t.startedAt),
    index("conversations_staff_idx").on(t.assignedStaffId, t.startedAt),
    index("conversations_customer_idx").on(t.customerId, t.startedAt),
    index("conversations_status_idx").on(t.status),
  ],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    direction: directionEnum("direction").notNull(),
    senderType: senderTypeEnum("sender_type").notNull(),
    staffId: uuid("staff_id").references(() => staff.id),
    body: text("body").notNull(),
    /** ID pesan dari WhatsApp/email, untuk mencegah pesan diproses dua kali */
    externalId: text("external_id"),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("messages_conversation_idx").on(t.conversationId, t.sentAt),
    uniqueIndex("messages_external_idx").on(t.externalId),
  ],
);

/** Rating 1–5 setelah chat ditutup. Satu rating per percakapan. F-11 */
export const ratings = pgTable(
  "ratings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    score: smallint("score").notNull(),
    comment: text("comment"),
    ratedAt: timestamp("rated_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("ratings_conversation_idx").on(t.conversationId),
    check("ratings_score_range", sql`${t.score} between 1 and 5`),
  ],
);

/** Pengaturan aplikasi (jam kerja, batas peringatan, teks menu). Satu baris per kunci. */
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});
