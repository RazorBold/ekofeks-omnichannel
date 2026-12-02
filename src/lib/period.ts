/**
 * Periode laporan dalam WIB (UTC+7, tanpa DST). F-13
 * Periode berjalan dibandingkan dengan periode sebelumnya sepanjang durasi yang sama
 * (contoh: 2 hari pertama bulan ini vs 2 hari pertama bulan lalu), supaya perbandingannya adil.
 */

export const PERIODS = ["day", "week", "month", "quarter", "year"] as const;
export type Period = (typeof PERIODS)[number];

export const PERIOD_LABEL: Record<Period, string> = {
  day: "Hari ini",
  week: "Minggu ini",
  month: "Bulan ini",
  quarter: "Kuartal ini",
  year: "Tahun ini",
};

export const PREVIOUS_LABEL: Record<Period, string> = {
  day: "kemarin",
  week: "minggu lalu",
  month: "bulan lalu",
  quarter: "kuartal lalu",
  year: "tahun lalu",
};

export type Bucket = "hour" | "day" | "week";

export type PeriodRange = {
  period: Period;
  start: Date;
  end: Date;
  prevStart: Date;
  prevEnd: Date;
  bucket: Bucket;
};

const WIB = 7 * 3_600_000;
const DAY = 86_400_000;

export function parsePeriod(value: string | string[] | undefined): Period {
  const v = Array.isArray(value) ? value[0] : value;
  return (PERIODS as readonly string[]).includes(v ?? "") ? (v as Period) : "quarter";
}

/** Tanggal kalender WIB dari sebuah instant */
function wibParts(d: Date) {
  const w = new Date(d.getTime() + WIB);
  return { y: w.getUTCFullYear(), m: w.getUTCMonth(), d: w.getUTCDate(), dow: w.getUTCDay() };
}

/** Instant UTC untuk tengah malam WIB pada tanggal y-m-d */
function wibMidnight(y: number, m: number, d: number): Date {
  return new Date(Date.UTC(y, m, d) - WIB);
}

function startOf(period: Period, now: Date): { start: Date; prevStart: Date } {
  const { y, m, d, dow } = wibParts(now);
  switch (period) {
    case "day":
      return { start: wibMidnight(y, m, d), prevStart: wibMidnight(y, m, d - 1) };
    case "week": {
      const sinceMonday = (dow + 6) % 7;
      return { start: wibMidnight(y, m, d - sinceMonday), prevStart: wibMidnight(y, m, d - sinceMonday - 7) };
    }
    case "month":
      return { start: wibMidnight(y, m, 1), prevStart: wibMidnight(y, m - 1, 1) };
    case "quarter": {
      const q = Math.floor(m / 3) * 3;
      return { start: wibMidnight(y, q, 1), prevStart: wibMidnight(y, q - 3, 1) };
    }
    case "year":
      return { start: wibMidnight(y, 0, 1), prevStart: wibMidnight(y - 1, 0, 1) };
  }
}

export function periodRange(period: Period, now: Date = new Date()): PeriodRange {
  const { start, prevStart } = startOf(period, now);
  const elapsed = now.getTime() - start.getTime();
  const bucket: Bucket = period === "day" ? "hour" : period === "year" ? "week" : "day";
  return {
    period,
    start,
    end: now,
    prevStart,
    prevEnd: new Date(Math.min(prevStart.getTime() + elapsed, start.getTime())),
    bucket,
  };
}

/** Awal bucket (jam / hari / minggu Senin) WIB tempat sebuah instant jatuh */
export function bucketStart(d: Date, bucket: Bucket): Date {
  if (bucket === "hour") return new Date(Math.floor((d.getTime() + WIB) / 3_600_000) * 3_600_000 - WIB);
  const { y, m, d: day, dow } = wibParts(d);
  if (bucket === "day") return wibMidnight(y, m, day);
  return wibMidnight(y, m, day - ((dow + 6) % 7));
}

/** Semua awal bucket dari start sampai end, supaya hari tanpa chat tetap tampil sebagai 0 */
export function bucketsBetween(start: Date, end: Date, bucket: Bucket): Date[] {
  const out: Date[] = [];
  let t = bucketStart(start, bucket).getTime();
  const step = bucket === "hour" ? 3_600_000 : bucket === "day" ? DAY : 7 * DAY;
  while (t < end.getTime()) {
    out.push(new Date(t));
    t += step;
  }
  return out;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export function bucketLabel(d: Date, bucket: Bucket): string {
  const w = new Date(d.getTime() + WIB);
  if (bucket === "hour") return `${String(w.getUTCHours()).padStart(2, "0")}.00`;
  return `${w.getUTCDate()} ${MONTHS[w.getUTCMonth()]}`;
}

export function formatRange(start: Date, end: Date): string {
  const a = new Date(start.getTime() + WIB);
  const b = new Date(end.getTime() + WIB);
  const fmt = (w: Date) => `${w.getUTCDate()} ${MONTHS[w.getUTCMonth()]} ${w.getUTCFullYear()}`;
  return a.toDateString() === b.toDateString() ? fmt(a) : `${fmt(a)} – ${fmt(b)}`;
}
