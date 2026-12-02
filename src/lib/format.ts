const intFmt = new Intl.NumberFormat("id-ID");
const oneDecimal = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const fmtInt = (n: number) => intFmt.format(n);

export const fmtPct = (n: number | null) => (n == null ? "—" : `${oneDecimal.format(n)}%`);

export const fmtStars = (n: number | null) => (n == null ? "—" : oneDecimal.format(n));

/** Menit ke teks singkat: "45 dtk", "4,2 mnt", "1 j 12 mnt" */
export function fmtMinutes(n: number | null): string {
  if (n == null) return "—";
  if (n < 1) return `${Math.round(n * 60)} dtk`;
  if (n < 60) return `${oneDecimal.format(n)} mnt`;
  const h = Math.floor(n / 60);
  return `${h} j ${Math.round(n - h * 60)} mnt`;
}

/** Perubahan relatif dalam persen; null bila pembanding nol */
export function pctChange(current: number | null, previous: number | null): number | null {
  if (current == null || previous == null || previous === 0) return null;
  return ((current - previous) / previous) * 100;
}

const WIB_MS = 7 * 3_600_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const pad = (n: number) => String(n).padStart(2, "0");

/** "14.05" bila hari ini, "2 Des 14.05" bila bukan (WIB) */
export function fmtWhen(d: Date | null, now: Date = new Date()): string {
  if (!d) return "—";
  const w = new Date(d.getTime() + WIB_MS);
  const n = new Date(now.getTime() + WIB_MS);
  const time = `${pad(w.getUTCHours())}.${pad(w.getUTCMinutes())}`;
  const sameDay = w.toISOString().slice(0, 10) === n.toISOString().slice(0, 10);
  if (sameDay) return time;
  const year = w.getUTCFullYear() === n.getUTCFullYear() ? "" : ` ${w.getUTCFullYear()}`;
  return `${w.getUTCDate()} ${MONTHS[w.getUTCMonth()]}${year} ${time}`;
}

/** "baru saja", "4 mnt lalu", "2 j lalu", "3 hr lalu" */
export function fmtAgo(d: Date | null, now: Date = new Date()): string {
  if (!d) return "—";
  const min = Math.max(0, (now.getTime() - d.getTime()) / 60_000);
  if (min < 1) return "baru saja";
  if (min < 60) return `${Math.floor(min)} mnt lalu`;
  if (min < 60 * 24) return `${Math.floor(min / 60)} j lalu`;
  return `${Math.floor(min / 60 / 24)} hr lalu`;
}

export const CHANNEL_LABEL: Record<string, string> = {
  whatsapp: "WhatsApp",
  email: "Email",
  instagram: "Instagram",
  webchat: "Web chat",
  tiktok: "TikTok",
};

export const STATUS_LABEL: Record<string, string> = {
  menu: "Pilih brand",
  queued: "Antrean",
  assigned: "Ditangani",
  closed: "Selesai",
};

export const ROLE_LABEL: Record<string, string> = {
  admin: "Admin",
  supervisor: "Supervisor",
  agent: "Agent",
};

/** Menit sejak waktu tertentu (untuk lama antre) */
export function minutesSince(d: Date | null, now: Date = new Date()): number {
  return d ? Math.max(0, (now.getTime() - d.getTime()) / 60_000) : 0;
}
