import { and, eq, gte, lt, type SQL } from "drizzle-orm";

import { bucketLabel, bucketStart, bucketsBetween, periodRange, type Period, type PeriodRange } from "@/lib/period";
import { getDb, schema as s } from "@/server/db";

import { averageScore, businessMinutesBetween, csat, mean, median, ratingResponseRate } from "./metrics";

export type Channel = (typeof s.channelEnum.enumValues)[number];

export type DashboardFilters = {
  period: Period;
  brandId?: string;
  channel?: Channel;
};

/** Satu baris percakapan yang dibutuhkan dashboard */
export type ConvRow = {
  id: string;
  channel: Channel;
  status: (typeof s.conversationStatusEnum.enumValues)[number];
  startedAt: Date;
  firstResponseAt: Date | null;
  brandId: string | null;
  brandName: string | null;
  principalName: string | null;
  staffId: string | null;
  staffName: string | null;
  labelName: string | null;
  score: number | null;
};

type Summary = {
  chats: number;
  closed: number;
  ratings: number;
  csat: number | null;
  avgStars: number | null;
  responseRate: number | null;
  frtAvg: number | null;
  frtMedian: number | null;
};

export type DashboardData = {
  range: PeriodRange;
  current: Summary;
  previous: Summary;
  byChannel: { channel: Channel; chats: number }[];
  volume: { label: string; whatsapp: number; email: number }[];
  ratingDist: { score: number; count: number }[];
  brands: (Summary & { id: string; name: string; principal: string; topTopic: string | null })[];
  agents: (Summary & { id: string; name: string })[];
  trending: { brand: string; topic: string; current: number; previous: number }[];
};

/** FRT (menit jam kerja) dari pesan pertama customer sampai balasan pertama agent */
function frtMinutes(r: ConvRow): number | null {
  return r.firstResponseAt ? businessMinutesBetween(r.startedAt, r.firstResponseAt) : null;
}

export function summarize(rows: ConvRow[]): Summary {
  const scores = rows.flatMap((r) => (r.score == null ? [] : [r.score]));
  const frts = rows.flatMap((r) => {
    const f = frtMinutes(r);
    return f == null ? [] : [f];
  });
  const closed = rows.filter((r) => r.status === "closed").length;
  return {
    chats: rows.length,
    closed,
    ratings: scores.length,
    csat: csat(scores),
    avgStars: averageScore(scores),
    responseRate: ratingResponseRate(scores.length, closed),
    frtAvg: mean(frts),
    frtMedian: median(frts),
  };
}

function groupBy<K, T>(rows: T[], key: (row: T) => K | null): Map<K, T[]> {
  const map = new Map<K, T[]>();
  for (const row of rows) {
    const k = key(row);
    if (k == null) continue;
    map.set(k, [...(map.get(k) ?? []), row]);
  }
  return map;
}

function topBy<T>(map: Map<string, T[]>): string | null {
  let best: string | null = null;
  let max = 0;
  for (const [k, v] of map) {
    if (v.length > max) {
      best = k;
      max = v.length;
    }
  }
  return best;
}

/** Hitung semua angka dashboard dari baris percakapan (fungsi murni, dites tanpa database) */
export function buildDashboard(rows: ConvRow[], range: PeriodRange): DashboardData {
  const inRange = (r: ConvRow, a: Date, b: Date) => r.startedAt >= a && r.startedAt < b;
  const cur = rows.filter((r) => inRange(r, range.start, range.end));
  const prev = rows.filter((r) => inRange(r, range.prevStart, range.prevEnd));

  const buckets = bucketsBetween(range.start, range.end, range.bucket);
  const counts = new Map(buckets.map((b) => [b.getTime(), { whatsapp: 0, email: 0 }]));
  for (const r of cur) {
    const slot = counts.get(bucketStart(r.startedAt, range.bucket).getTime());
    if (slot && (r.channel === "whatsapp" || r.channel === "email")) slot[r.channel] += 1;
  }

  const byBrand = groupBy(cur, (r) => r.brandId);
  const byAgent = groupBy(cur, (r) => r.staffId);

  // Trending: pasangan brand × topik dengan kenaikan terbesar dibanding periode sebelumnya
  const topicKey = (r: ConvRow) => (r.brandName && r.labelName ? `${r.brandName}|${r.labelName}` : null);
  const curTopics = groupBy(cur, topicKey);
  const prevTopics = groupBy(prev, topicKey);
  const trending = [...curTopics.entries()]
    .map(([k, v]) => {
      const [brand, topic] = k.split("|");
      return { brand, topic, current: v.length, previous: prevTopics.get(k)?.length ?? 0 };
    })
    .filter((t) => t.current >= 3 && t.current > t.previous)
    .sort((a, b) => b.current - b.previous - (a.current - a.previous) || b.current - a.current)
    .slice(0, 6);

  return {
    range,
    current: summarize(cur),
    previous: summarize(prev),
    byChannel: (["whatsapp", "email"] as const).map((channel) => ({
      channel,
      chats: cur.filter((r) => r.channel === channel).length,
    })),
    volume: buckets.map((b) => ({ label: bucketLabel(b, range.bucket), ...counts.get(b.getTime())! })),
    ratingDist: [1, 2, 3, 4, 5].map((score) => ({ score, count: cur.filter((r) => r.score === score).length })),
    brands: [...byBrand.entries()]
      .map(([id, list]) => ({
        id,
        name: list[0].brandName ?? "—",
        principal: list[0].principalName ?? "—",
        topTopic: topBy(groupBy(list, (r) => r.labelName)),
        ...summarize(list),
      }))
      .sort((a, b) => b.chats - a.chats),
    agents: [...byAgent.entries()]
      .map(([id, list]) => ({ id, name: list[0].staffName ?? "—", ...summarize(list) }))
      .sort((a, b) => b.chats - a.chats),
    trending,
  };
}

export async function loadDashboard(filters: DashboardFilters): Promise<DashboardData> {
  const db = getDb();
  const range = periodRange(filters.period);
  const where: SQL[] = [gte(s.conversations.startedAt, range.prevStart), lt(s.conversations.startedAt, range.end)];
  if (filters.brandId) where.push(eq(s.conversations.brandId, filters.brandId));
  if (filters.channel) where.push(eq(s.conversations.channel, filters.channel));

  const rows: ConvRow[] = await db
    .select({
      id: s.conversations.id,
      channel: s.conversations.channel,
      status: s.conversations.status,
      startedAt: s.conversations.startedAt,
      firstResponseAt: s.conversations.firstResponseAt,
      brandId: s.conversations.brandId,
      brandName: s.brands.name,
      principalName: s.principals.name,
      staffId: s.conversations.assignedStaffId,
      staffName: s.staff.name,
      labelName: s.topicLabels.name,
      score: s.ratings.score,
    })
    .from(s.conversations)
    .leftJoin(s.brands, eq(s.brands.id, s.conversations.brandId))
    .leftJoin(s.principals, eq(s.principals.id, s.brands.principalId))
    .leftJoin(s.staff, eq(s.staff.id, s.conversations.assignedStaffId))
    .leftJoin(s.topicLabels, eq(s.topicLabels.id, s.conversations.topicLabelId))
    .leftJoin(s.ratings, eq(s.ratings.conversationId, s.conversations.id))
    .where(and(...where));

  return buildDashboard(rows, range);
}

export async function loadBrandOptions() {
  const db = getDb();
  return db
    .select({ id: s.brands.id, name: s.brands.name })
    .from(s.brands)
    .where(eq(s.brands.isActive, true))
    .orderBy(s.brands.menuOrder);
}
