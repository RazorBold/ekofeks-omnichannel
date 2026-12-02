/**
 * Rumus metrik dashboard. Sumber kebenaran: PRD, bagian "Definisi metrik dashboard".
 * Fungsi di sini murni (tanpa database) supaya mudah dites.
 */

export const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export type BusinessHours = {
  /** 0 = Minggu … 6 = Sabtu */
  workDays: number[];
  openHour: number;
  closeHour: number;
};

/** Asumsi sementara sampai jam kerja CS dikonfirmasi (lihat pertanyaan terbuka PRD) */
export const DEFAULT_BUSINESS_HOURS: BusinessHours = {
  workDays: [1, 2, 3, 4, 5, 6],
  openHour: 8,
  closeHour: 17,
};

/** CSAT = rating 4–5 ÷ semua rating × 100. Null bila belum ada rating. */
export function csat(scores: number[]): number | null {
  if (scores.length === 0) return null;
  const satisfied = scores.filter((s) => s >= 4).length;
  return (satisfied / scores.length) * 100;
}

export function averageScore(scores: number[]): number | null {
  if (scores.length === 0) return null;
  return scores.reduce((a, b) => a + b, 0) / scores.length;
}

/** Response rate rating = rating masuk ÷ chat ditutup × 100 */
export function ratingResponseRate(ratingCount: number, closedCount: number): number | null {
  if (closedCount === 0) return null;
  return (ratingCount / closedCount) * 100;
}

/**
 * Lama waktu (menit) antara dua titik, hanya menghitung jam kerja WIB.
 * Dipakai untuk first response time: chat yang masuk malam hari tidak dihitung lambat.
 */
export function businessMinutesBetween(
  start: Date,
  end: Date,
  hours: BusinessHours = DEFAULT_BUSINESS_HOURS,
): number {
  if (end <= start) return 0;
  let total = 0;
  const startWib = new Date(start.getTime() + WIB_OFFSET_MS);
  let dayUtc = Date.UTC(startWib.getUTCFullYear(), startWib.getUTCMonth(), startWib.getUTCDate());

  while (dayUtc - WIB_OFFSET_MS < end.getTime()) {
    const weekday = new Date(dayUtc).getUTCDay();
    if (hours.workDays.includes(weekday)) {
      const open = dayUtc - WIB_OFFSET_MS + hours.openHour * 3_600_000;
      const close = dayUtc - WIB_OFFSET_MS + hours.closeHour * 3_600_000;
      const from = Math.max(open, start.getTime());
      const to = Math.min(close, end.getTime());
      if (to > from) total += to - from;
    }
    dayUtc += 86_400_000;
  }
  return total / 60_000;
}

export function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
