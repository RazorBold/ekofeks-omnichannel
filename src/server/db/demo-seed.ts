/**
 * Data dummy untuk prototipe: 4 principal, 10 brand fiktif, 12 staff, ±600 customer,
 * dan percakapan 200 hari terakhir lengkap dengan pesan, label topik, dan rating.
 *
 * Dipakai oleh `pnpm db:seed` (scripts/seed.ts) dan tombol "Isi data contoh" di dashboard.
 * Menghapus data demo lama dulu; data non-demo tidak disentuh. Semua baris diberi is_demo = true.
 */
import { fakerID_ID as faker } from "@faker-js/faker";
import { eq, inArray } from "drizzle-orm";

import { getDb, schema } from "./index";

type Channel = "whatsapp" | "email";

const DAYS = 200;
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const OPEN_HOUR = 8;
const CLOSE_HOUR = 17;
const MINUTE = 60_000;


const PRINCIPALS = [
  { key: "sinar", name: "PT Sinar Rasa Nusantara", contactEmail: "laporan@sinarrasa.example" },
  { key: "mitra", name: "PT Mitra Bersih Indonesia", contactEmail: "cs-report@mitrabersih.example" },
  { key: "cahaya", name: "PT Cahaya Sehat Abadi", contactEmail: "brand@cahayasehat.example" },
  { key: "dapur", name: "PT Dapur Prima Jaya", contactEmail: "marketing@dapurprima.example" },
] as const;

/** weight = porsi volume chat relatif */
const BRANDS = [
  { code: "kopi-pagi", name: "Kopi Pagi", principal: "sinar", weight: 14 },
  { code: "teh-embun", name: "Teh Embun", principal: "sinar", weight: 8 },
  { code: "sambal-juara", name: "Sambal Juara", principal: "dapur", weight: 11 },
  { code: "mie-sehati", name: "Mie Sehati", principal: "dapur", weight: 16 },
  { code: "biskuit-ceria", name: "Biskuit Ceria", principal: "dapur", weight: 7 },
  { code: "bersih-kilat", name: "Bersih Kilat", principal: "mitra", weight: 12 },
  { code: "wangi-lestari", name: "Wangi Lestari", principal: "mitra", weight: 6 },
  { code: "sabun-daun", name: "Sabun Daun", principal: "mitra", weight: 9 },
  { code: "vitajoss", name: "VitaJoss", principal: "cahaya", weight: 10 },
  { code: "susu-segar", name: "Susu Segar", principal: "cahaya", weight: 7 },
] as const;

const LABELS = [
  "Harga",
  "Stok & ketersediaan",
  "Keluhan produk",
  "Pengiriman",
  "Cara pakai",
  "Lokasi beli",
  "Kemitraan / reseller",
  "Lainnya",
] as const;
type Label = (typeof LABELS)[number];

/** Bobot topik dasar; beberapa brand punya pola sendiri supaya trending terlihat beda */
const BASE_LABEL_WEIGHTS: Record<Label, number> = {
  Harga: 18,
  "Stok & ketersediaan": 16,
  "Keluhan produk": 10,
  Pengiriman: 14,
  "Cara pakai": 9,
  "Lokasi beli": 15,
  "Kemitraan / reseller": 10,
  Lainnya: 8,
};
const BRAND_LABEL_BOOST: Partial<Record<string, Partial<Record<Label, number>>>> = {
  "bersih-kilat": { "Cara pakai": 20 },
  vitajoss: { "Cara pakai": 14, "Keluhan produk": 6 },
  "kopi-pagi": { "Kemitraan / reseller": 18 },
  "susu-segar": { "Keluhan produk": 12, Pengiriman: 10 },
};
/** Lonjakan 14 hari terakhir: Mie Sehati sering kosong di toko */
const RECENT_SPIKE = { brand: "mie-sehati", label: "Stok & ketersediaan" as Label, extraWeight: 45, days: 14 };

const OPENERS: Record<Label, string[]> = {
  Harga: ["Kak, harga {b} sekarang berapa ya?", "Ada promo {b} bulan ini?", "Harga grosir {b} per karton berapa kak?"],
  "Stok & ketersediaan": [
    "Kok {b} di minimarket dekat rumah kosong terus ya?",
    "{b} varian baru sudah ada stoknya belum?",
    "Mau tanya stok {b} masih ada?",
  ],
  "Keluhan produk": [
    "Saya beli {b} tapi kemasannya penyok dan bocor",
    "Rasa {b} yang saya beli kok beda dari biasanya",
    "{b} yang saya terima sudah dekat tanggal kedaluwarsa",
  ],
  Pengiriman: ["Pesanan {b} saya belum sampai, sudah 5 hari", "Bisa kirim {b} ke luar Jawa?", "Ongkir {b} ke Makassar berapa?"],
  "Cara pakai": ["Cara pakai {b} yang benar gimana kak?", "{b} aman untuk anak-anak?", "{b} disimpan di kulkas atau suhu ruang?"],
  "Lokasi beli": ["Di Bandung beli {b} di mana ya?", "{b} ada di marketplace resmi?", "Toko terdekat yang jual {b} di Surabaya?"],
  "Kemitraan / reseller": [
    "Saya mau jadi reseller {b}, syaratnya apa?",
    "Untuk warung, bisa ambil {b} langsung dari distributor?",
    "Minimal order {b} untuk agen berapa?",
  ],
  Lainnya: ["Halo kak, mau tanya soal {b}", "Apakah {b} sudah halal MUI?", "Kak, {b} ada lowongan kerja?"],
};
const AGENT_REPLIES = [
  "Halo kak, terima kasih sudah menghubungi {b}. Saya bantu cek dulu ya.",
  "Baik kak, untuk pertanyaan ini saya bantu jelaskan.",
  "Siap kak, mohon ditunggu sebentar ya, saya cek ke tim terkait.",
];
const FOLLOW_UPS = ["Oke kak, makasih infonya", "Baik, saya tunggu ya", "Siap, jelas kak", "Terima kasih banyak"];
const CLOSINGS = ["Sama-sama kak, kalau ada yang ditanyakan lagi silakan chat kami ya.", "Terima kasih kak, semoga membantu."];
const RATING_COMMENTS_GOOD = ["Pelayanannya cepat", "Ramah dan jelas", "Terima kasih, sangat membantu", "Mantap"];
const RATING_COMMENTS_BAD = ["Balasnya lama", "Masalah belum selesai", "Kurang jelas jawabannya"];

// ---------- util ----------

function weightedPick<T>(items: readonly T[], weight: (item: T) => number): T {
  const total = items.reduce((sum, item) => sum + weight(item), 0);
  let r = faker.number.float({ min: 0, max: total });
  for (const item of items) {
    r -= weight(item);
    if (r <= 0) return item;
  }
  return items[items.length - 1];
}

/** Bilangan acak berdistribusi log-normal (untuk waktu respons) */
function logNormal(median: number, spread: number): number {
  const u1 = faker.number.float({ min: 1e-9, max: 1 });
  const u2 = faker.number.float({ min: 0, max: 1 });
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return median * Math.exp(spread * z);
}

/** Tengah malam WIB untuk hari ke-n sebelum hari ini */
function wibDayStart(daysAgo: number): Date {
  const nowWib = new Date(Date.now() + WIB_OFFSET_MS);
  const utcMidnightOfWibDay = Date.UTC(nowWib.getUTCFullYear(), nowWib.getUTCMonth(), nowWib.getUTCDate() - daysAgo);
  return new Date(utcMidnightOfWibDay - WIB_OFFSET_MS);
}

function wibHour(d: Date): number {
  return new Date(d.getTime() + WIB_OFFSET_MS).getUTCHours();
}

function wibWeekday(d: Date): number {
  return new Date(d.getTime() + WIB_OFFSET_MS).getUTCDay();
}

function isWorkingTime(d: Date): boolean {
  const day = wibWeekday(d);
  const h = wibHour(d);
  return day !== 0 && h >= OPEN_HOUR && h < CLOSE_HOUR;
}

/** Jam buka berikutnya (Senin–Sabtu 08:00 WIB) setelah waktu d */
function nextOpening(d: Date): Date {
  let t = new Date(d.getTime());
  for (let i = 0; i < 8; i++) {
    const wib = new Date(t.getTime() + WIB_OFFSET_MS);
    const open = new Date(
      Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate(), OPEN_HOUR) - WIB_OFFSET_MS,
    );
    if (wibWeekday(open) !== 0 && open.getTime() >= d.getTime()) return open;
    t = new Date(open.getTime() + 24 * 60 * MINUTE);
  }
  return t;
}

function fill(template: string, brand: string): string {
  return template.replaceAll("{b}", brand);
}

function chunk<T>(rows: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < rows.length; i += size) out.push(rows.slice(i, i + size));
  return out;
}

// ---------- main ----------

export type SeedResult = { brands: number; staff: number; customers: number; conversations: number; messages: number; ratings: number };

export async function seedDemo(): Promise<SeedResult> {
  faker.seed(20261202);
  const db = getDb();
  const s = schema;

  const demoConvs = db.select({ id: s.conversations.id }).from(s.conversations).where(eq(s.conversations.isDemo, true));
  await db.delete(s.ratings).where(inArray(s.ratings.conversationId, demoConvs));
  await db.delete(s.messages).where(inArray(s.messages.conversationId, demoConvs));
  await db.delete(s.conversations).where(eq(s.conversations.isDemo, true));
  await db.delete(s.customers).where(eq(s.customers.isDemo, true));
  const demoStaff = db.select({ id: s.staff.id }).from(s.staff).where(eq(s.staff.isDemo, true));
  await db.delete(s.staffBrands).where(inArray(s.staffBrands.staffId, demoStaff));
  await db.delete(s.staff).where(eq(s.staff.isDemo, true));
  await db.delete(s.brands).where(eq(s.brands.isDemo, true));
  await db.delete(s.principals).where(eq(s.principals.isDemo, true));

  const principalRows = await db
    .insert(s.principals)
    .values(PRINCIPALS.map((p) => ({ name: p.name, contactEmail: p.contactEmail, isDemo: true })))
    .returning();
  const principalIdByKey = new Map(PRINCIPALS.map((p, i) => [p.key, principalRows[i].id]));

  const brandRows = await db
    .insert(s.brands)
    .values(
      BRANDS.map((b, i) => ({
        principalId: principalIdByKey.get(b.principal)!,
        name: b.name,
        code: b.code,
        menuOrder: i + 1,
        isDemo: true,
      })),
    )
    .returning();
  const brandByCode = new Map(brandRows.map((b) => [b.code, b]));

  const existingLabels = await db.select().from(s.topicLabels);
  const labelId = new Map(existingLabels.map((l) => [l.name, l.id]));
  const missing = LABELS.filter((l) => !labelId.has(l));
  if (missing.length) {
    const inserted = await db.insert(s.topicLabels).values(missing.map((name) => ({ name }))).returning();
    for (const l of inserted) labelId.set(l.name, l.id);
  }

  type AgentProfile = { name: string; medianFrtMin: number; quality: number; codes: string[] };
  const agentProfiles: AgentProfile[] = [
    { name: "Intan Permatasari", medianFrtMin: 2, quality: 0.95, codes: ["kopi-pagi", "teh-embun", "mie-sehati"] },
    { name: "Rizky Pratama", medianFrtMin: 3, quality: 0.9, codes: ["kopi-pagi", "sambal-juara"] },
    { name: "Dewi Lestari", medianFrtMin: 2.5, quality: 0.92, codes: ["mie-sehati", "biskuit-ceria", "sambal-juara"] },
    { name: "Bagus Setiawan", medianFrtMin: 7, quality: 0.75, codes: ["mie-sehati", "teh-embun"] },
    { name: "Ayu Wulandari", medianFrtMin: 3, quality: 0.88, codes: ["bersih-kilat", "wangi-lestari"] },
    { name: "Fajar Nugroho", medianFrtMin: 4, quality: 0.85, codes: ["bersih-kilat", "sabun-daun"] },
    { name: "Sari Anggraini", medianFrtMin: 2, quality: 0.93, codes: ["sabun-daun", "wangi-lestari", "biskuit-ceria"] },
    { name: "Hendra Wijaya", medianFrtMin: 9, quality: 0.7, codes: ["vitajoss", "susu-segar"] },
    { name: "Putri Rahayu", medianFrtMin: 3.5, quality: 0.87, codes: ["vitajoss", "susu-segar", "kopi-pagi"] },
    { name: "Yoga Saputra", medianFrtMin: 4.5, quality: 0.82, codes: ["sambal-juara", "bersih-kilat", "vitajoss"] },
  ];
  const emailOf = (name: string) => `${name.toLowerCase().split(" ")[0]}@ekofeks-demo.example`;

  const staffRows = await db
    .insert(s.staff)
    .values([
      { name: "Admin Demo", email: "admin@ekofeks-demo.example", role: "admin", isDemo: true },
      { name: "Siti Supervisor", email: "supervisor@ekofeks-demo.example", role: "supervisor", isOnline: true, isDemo: true },
      ...agentProfiles.map((a) => ({
        name: a.name,
        email: emailOf(a.name),
        role: "agent" as const,
        isOnline: faker.datatype.boolean({ probability: 0.7 }),
        isDemo: true,
      })),
    ])
    .returning();
  const agents = agentProfiles.map((profile) => ({
    profile,
    row: staffRows.find((r) => r.email === emailOf(profile.name))!,
  }));

  await db.insert(s.staffBrands).values(
    agents.flatMap((a) => a.profile.codes.map((code) => ({ staffId: a.row.id, brandId: brandByCode.get(code)!.id }))),
  );
  const agentsByBrand = new Map<string, typeof agents>();
  for (const a of agents) {
    for (const code of a.profile.codes) agentsByBrand.set(code, [...(agentsByBrand.get(code) ?? []), a]);
  }

  const customerValues = Array.from({ length: 600 }, (_, i) => {
    const first = faker.person.firstName();
    const last = faker.person.lastName();
    return {
      name: `${first} ${last}`,
      phone: `628${faker.string.numeric(8)}${i.toString().padStart(3, "0")}`,
      email: faker.datatype.boolean({ probability: 0.35 })
        ? `${first}.${last}.${i}@mail-demo.example`.toLowerCase().replace(/[^a-z0-9.@-]/g, "")
        : null,
      isDemo: true,
    };
  });
  const customerRows = (
    await Promise.all(chunk(customerValues, 300).map((rows) => db.insert(s.customers).values(rows).returning()))
  ).flat();

  type ConvRow = typeof s.conversations.$inferInsert;
  type MsgRow = typeof s.messages.$inferInsert;
  type RatingRow = typeof s.ratings.$inferInsert;
  const convs: ConvRow[] = [];
  const msgs: MsgRow[] = [];
  const ratingRows: RatingRow[] = [];
  /** customerId+brandCode -> agent terakhir (untuk aturan F-09) */
  const lastAgent = new Map<string, (typeof agents)[number]>();
  const now = new Date();

  for (let daysAgo = DAYS - 1; daysAgo >= 0; daysAgo--) {
    const dayStart = wibDayStart(daysAgo);
    const weekday = wibWeekday(new Date(dayStart.getTime() + 12 * 60 * MINUTE));
    const growth = 1 + (DAYS - daysAgo) / DAYS / 3; // volume naik pelan
    const base = weekday === 0 ? 18 : weekday === 6 ? 45 : 75;
    const count = Math.round(base * growth * faker.number.float({ min: 0.8, max: 1.2 }));

    for (let n = 0; n < count; n++) {
      // Jam masuk: 85% di jam kerja, sisanya malam/pagi
      const hour = faker.datatype.boolean({ probability: 0.85 })
        ? faker.number.float({ min: OPEN_HOUR, max: CLOSE_HOUR })
        : faker.helpers.arrayElement([faker.number.float({ min: 17, max: 23 }), faker.number.float({ min: 5, max: 8 })]);
      const startedAt = new Date(dayStart.getTime() + hour * 60 * MINUTE);
      if (startedAt > now) continue;

      const brandDef = weightedPick(BRANDS, (b) => b.weight);
      const brand = brandByCode.get(brandDef.code)!;
      const channel: Channel = faker.datatype.boolean({ probability: 0.8 }) ? "whatsapp" : "email";
      const customer = faker.helpers.arrayElement(customerRows);

      const labelWeights = { ...BASE_LABEL_WEIGHTS };
      for (const [label, extra] of Object.entries(BRAND_LABEL_BOOST[brandDef.code] ?? {})) {
        labelWeights[label as Label] += extra ?? 0;
      }
      if (brandDef.code === RECENT_SPIKE.brand && daysAgo < RECENT_SPIKE.days) {
        labelWeights[RECENT_SPIKE.label] += RECENT_SPIKE.extraWeight;
      }
      const label = weightedPick(LABELS, (l) => labelWeights[l]);

      // Routing: customer lama ke agent sebelumnya bila online-ish (80%), selain itu agent brand
      const key = `${customer.id}:${brandDef.code}`;
      const brandAgents = agentsByBrand.get(brandDef.code)!;
      const previous = lastAgent.get(key);
      const agent = previous && faker.datatype.boolean({ probability: 0.8 }) ? previous : faker.helpers.arrayElement(brandAgents);
      lastAgent.set(key, agent);

      const convId = faker.string.uuid();
      const queuedAt = new Date(startedAt.getTime() + (channel === "whatsapp" ? faker.number.int({ min: 10, max: 90 }) * 1000 : 0));
      const workStart = isWorkingTime(queuedAt) ? queuedAt : nextOpening(queuedAt);
      const frtMin = Math.min(Math.max(logNormal(agent.profile.medianFrtMin, 0.7), 0.3), 90);
      const firstResponseAt = new Date(workStart.getTime() + frtMin * MINUTE);
      const assignedAt = new Date(workStart.getTime() + Math.min(frtMin * 0.4, 3) * MINUTE);
      const exchanges = faker.number.int({ min: 1, max: 4 });
      const closedAt = new Date(firstResponseAt.getTime() + exchanges * faker.number.int({ min: 2, max: 12 }) * MINUTE);

      // Chat paling baru dibiarkan terbuka supaya inbox demo ada isinya
      const ageMin = (now.getTime() - startedAt.getTime()) / MINUTE;
      let status: ConvRow["status"] = "closed";
      if (daysAgo === 0 && ageMin < 25) status = faker.helpers.arrayElement(["queued", "assigned", "assigned"]);
      else if (daysAgo === 0 && ageMin < 60) status = "assigned";
      const isOpen = status !== "closed";
      const hasResponse = status === "assigned" && firstResponseAt <= now;

      convs.push({
        id: convId,
        customerId: customer.id,
        channel,
        brandId: brand.id,
        status,
        assignedStaffId: status === "queued" ? null : agent.row.id,
        topicLabelId: isOpen ? null : labelId.get(label)!,
        startedAt,
        queuedAt,
        assignedAt: status === "queued" ? null : assignedAt,
        firstResponseAt: isOpen && !hasResponse ? null : firstResponseAt,
        closedAt: isOpen ? null : closedAt,
        isDemo: true,
      });

      const opener = fill(faker.helpers.arrayElement(OPENERS[label]), brand.name);
      msgs.push({ conversationId: convId, direction: "inbound", senderType: "customer", body: opener, sentAt: startedAt });
      if (channel === "whatsapp") {
        msgs.push({
          conversationId: convId,
          direction: "outbound",
          senderType: "system",
          body: "Halo! Silakan pilih brand yang ingin ditanyakan.",
          sentAt: new Date(startedAt.getTime() + 2000),
        });
        msgs.push({ conversationId: convId, direction: "inbound", senderType: "customer", body: brand.name, sentAt: queuedAt });
      }
      if (isOpen && !hasResponse) continue;

      msgs.push({
        conversationId: convId,
        direction: "outbound",
        senderType: "agent",
        staffId: agent.row.id,
        body: fill(faker.helpers.arrayElement(AGENT_REPLIES), brand.name),
        sentAt: firstResponseAt,
      });
      if (isOpen) continue;

      const step = (closedAt.getTime() - firstResponseAt.getTime()) / (exchanges * 2 + 1);
      for (let e = 0; e < exchanges; e++) {
        msgs.push({
          conversationId: convId,
          direction: "inbound",
          senderType: "customer",
          body: faker.helpers.arrayElement(FOLLOW_UPS),
          sentAt: new Date(firstResponseAt.getTime() + step * (e * 2 + 1)),
        });
        msgs.push({
          conversationId: convId,
          direction: "outbound",
          senderType: "agent",
          staffId: agent.row.id,
          body: e === exchanges - 1 ? faker.helpers.arrayElement(CLOSINGS) : "Baik kak, sudah saya catat.",
          sentAt: new Date(firstResponseAt.getTime() + step * (e * 2 + 2)),
        });
      }
      msgs.push({
        conversationId: convId,
        direction: "outbound",
        senderType: "system",
        body: "Bagaimana pelayanan kami hari ini? Pilih bintang 1–5.",
        sentAt: closedAt,
      });

      // Rating: ±45% customer menjawab; skor dipengaruhi kualitas agent dan lamanya respons
      if (faker.datatype.boolean({ probability: channel === "whatsapp" ? 0.5 : 0.25 })) {
        const slowPenalty = Math.min(frtMin / 30, 0.4);
        const good = agent.profile.quality - slowPenalty + (label === "Keluhan produk" ? -0.1 : 0);
        const r = faker.number.float({ min: 0, max: 1 });
        const score = r < good * 0.7 ? 5 : r < good ? 4 : r < good + (1 - good) * 0.5 ? 3 : r < 0.97 ? 2 : 1;
        const ratedAt = new Date(closedAt.getTime() + faker.number.int({ min: 1, max: 40 }) * MINUTE);
        if (ratedAt <= now) {
          const wantsComment = faker.datatype.boolean({ probability: 0.3 });
          ratingRows.push({
            conversationId: convId,
            score,
            comment: wantsComment
              ? faker.helpers.arrayElement(score >= 4 ? RATING_COMMENTS_GOOD : RATING_COMMENTS_BAD)
              : null,
            ratedAt,
          });
        }
      }
    }
  }

  for (const rows of chunk(convs, 1000)) await db.insert(s.conversations).values(rows);
  for (const rows of chunk(msgs, 2000)) await db.insert(s.messages).values(rows);
  for (const rows of chunk(ratingRows, 1000)) await db.insert(s.ratings).values(rows);

  return {
    brands: brandRows.length,
    staff: staffRows.length,
    customers: customerRows.length,
    conversations: convs.length,
    messages: msgs.length,
    ratings: ratingRows.length,
  };
}

/** True bila belum ada brand sama sekali (database baru) */
export async function isDatabaseEmpty(): Promise<boolean> {
  const rows = await getDb().select({ id: schema.brands.id }).from(schema.brands).limit(1);
  return rows.length === 0;
}
