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
