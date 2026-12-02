import { describe, expect, it } from "vitest";

import { averageScore, businessMinutesBetween, csat, median, ratingResponseRate } from "./metrics";

/** Buat Date dari jam WIB */
const wib = (iso: string) => new Date(`${iso}+07:00`);

describe("CSAT", () => {
  it("F-12: CSAT = rating 4–5 ÷ semua rating × 100", () => {
    expect(csat([5, 4, 3, 1])).toBe(50);
    expect(csat([5, 5, 4])).toBe(100);
  });

  it("F-12: CSAT kosong bila belum ada rating", () => {
    expect(csat([])).toBeNull();
  });

  it("F-12: rata-rata bintang", () => {
    expect(averageScore([5, 4, 3])).toBe(4);
  });

  it("F-11: response rate rating = rating ÷ chat ditutup", () => {
    expect(ratingResponseRate(30, 100)).toBe(30);
    expect(ratingResponseRate(0, 0)).toBeNull();
  });
});

describe("First response time (jam kerja WIB, Senin–Sabtu 08–17)", () => {
  it("F-12: chat di jam kerja dihitung apa adanya", () => {
    // Rabu 2 Des 2026
    expect(businessMinutesBetween(wib("2026-12-02T10:00:00"), wib("2026-12-02T10:04:30"))).toBe(4.5);
  });

  it("F-12: chat malam hari dihitung mulai jam buka", () => {
    expect(businessMinutesBetween(wib("2026-12-02T21:00:00"), wib("2026-12-03T08:05:00"))).toBe(5);
  });

  it("F-12: hari Minggu tidak dihitung", () => {
    // Sabtu 5 Des 16:50 → Senin 7 Des 08:10 = 10 menit Sabtu + 10 menit Senin
    expect(businessMinutesBetween(wib("2026-12-05T16:50:00"), wib("2026-12-07T08:10:00"))).toBe(20);
  });

  it("median tidak tertarik nilai ekstrem", () => {
    expect(median([1, 2, 3, 100])).toBe(2.5);
  });
});
