import { describe, expect, it } from "vitest";

import { bucketStart, bucketsBetween, periodRange } from "./period";

const wib = (iso: string) => new Date(`${iso}+07:00`);

describe("periode laporan WIB", () => {
  // Rabu 2 Des 2026, 14.30 WIB
  const now = wib("2026-12-02T14:30:00");

  it("F-13: hari ini mulai tengah malam WIB, dibanding kemarin jam yang sama", () => {
    const r = periodRange("day", now);
    expect(r.start).toEqual(wib("2026-12-02T00:00:00"));
    expect(r.prevStart).toEqual(wib("2026-12-01T00:00:00"));
    expect(r.prevEnd).toEqual(wib("2026-12-01T14:30:00"));
  });

  it("F-13: minggu mulai Senin", () => {
    expect(periodRange("week", now).start).toEqual(wib("2026-11-30T00:00:00"));
  });

  it("F-13: bulan, kuartal, tahun", () => {
    expect(periodRange("month", now).start).toEqual(wib("2026-12-01T00:00:00"));
    expect(periodRange("month", now).prevStart).toEqual(wib("2026-11-01T00:00:00"));
    expect(periodRange("quarter", now).start).toEqual(wib("2026-10-01T00:00:00"));
    expect(periodRange("quarter", now).prevStart).toEqual(wib("2026-07-01T00:00:00"));
    expect(periodRange("year", now).start).toEqual(wib("2026-01-01T00:00:00"));
  });

  it("bucket harian dan mingguan mengikuti WIB", () => {
    expect(bucketStart(wib("2026-12-02T23:59:00"), "day")).toEqual(wib("2026-12-02T00:00:00"));
    expect(bucketStart(wib("2026-12-06T10:00:00"), "week")).toEqual(wib("2026-11-30T00:00:00"));
    expect(bucketsBetween(wib("2026-12-01T00:00:00"), now, "day")).toHaveLength(2);
  });
});
