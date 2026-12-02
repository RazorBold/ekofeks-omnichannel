import { inArray } from "drizzle-orm";
import { z } from "zod";

import { getDb, schema as s } from "@/server/db";

import { DEFAULT_BUSINESS_HOURS, type BusinessHours } from "./metrics";

export const settingsSchema = z.object({
  businessHours: z.object({
    workDays: z.array(z.number().int().min(0).max(6)),
    openHour: z.number().int().min(0).max(23),
    closeHour: z.number().int().min(1).max(24),
  }),
  /** Chat di antrean lebih lama dari ini ditandai untuk supervisor. F-10 */
  alertMinutes: z.number().int().min(1).max(240),
  /** Pesan otomatis saat customer baru chat di WhatsApp. F-06 */
  menuText: z.string().min(1).max(1024),
  /** Pesan otomatis saat chat ditutup. F-11 */
  ratingText: z.string().min(1).max(1024),
  /** Pesan otomatis di luar jam kerja. F-17 */
  offHoursText: z.string().min(1).max(1024),
});

export type AppSettings = z.infer<typeof settingsSchema>;

export const DEFAULT_SETTINGS: AppSettings = {
  businessHours: DEFAULT_BUSINESS_HOURS,
  alertMinutes: 5,
  menuText: "Halo! Terima kasih sudah menghubungi kami. Silakan pilih brand yang ingin ditanyakan.",
  ratingText: "Bagaimana pelayanan kami hari ini? Pilih bintang 1–5.",
  offHoursText: "Terima kasih, pesan Anda sudah kami terima. Tim kami akan membalas di jam kerja.",
};

const KEYS = Object.keys(DEFAULT_SETTINGS) as (keyof AppSettings)[];

export async function getSettings(): Promise<AppSettings> {
  const rows = await getDb().select().from(s.settings).where(inArray(s.settings.key, KEYS));
  const merged: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const r of rows) merged[r.key] = r.value;
  const parsed = settingsSchema.safeParse(merged);
  return parsed.success ? parsed.data : DEFAULT_SETTINGS;
}

export async function saveSettings(next: AppSettings): Promise<void> {
  const valid = settingsSchema.parse(next);
  const db = getDb();
  for (const key of KEYS) {
    await db
      .insert(s.settings)
      .values({ key, value: valid[key] })
      .onConflictDoUpdate({ target: s.settings.key, set: { value: valid[key], updatedAt: new Date() } });
  }
}

export function isWithinBusinessHours(at: Date, hours: BusinessHours): boolean {
  const wib = new Date(at.getTime() + 7 * 3_600_000);
  return hours.workDays.includes(wib.getUTCDay()) && wib.getUTCHours() >= hours.openHour && wib.getUTCHours() < hours.closeHour;
}
