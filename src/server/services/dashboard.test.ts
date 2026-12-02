import { describe, expect, it } from "vitest";

import { periodRange } from "@/lib/period";

import { buildDashboard, type ConvRow } from "./dashboard";

const wib = (iso: string) => new Date(`${iso}+07:00`);

function row(overrides: Partial<ConvRow>): ConvRow {
  return {
    id: crypto.randomUUID(),
    channel: "whatsapp",
    status: "closed",
    startedAt: wib("2026-12-02T09:00:00"),
    firstResponseAt: wib("2026-12-02T09:04:00"),
    brandId: "b1",
    brandName: "Kopi Pagi",
    principalName: "PT Sinar",
    staffId: "a1",
    staffName: "Intan",
    labelName: "Harga",
    score: null,
    ...overrides,
  };
}

describe("buildDashboard", () => {
  const range = periodRange("day", wib("2026-12-02T14:00:00"));

  it("F-12: memisahkan periode berjalan dan periode sebelumnya", () => {
    const data = buildDashboard(
      [row({}), row({ channel: "email" }), row({ startedAt: wib("2026-12-01T10:00:00") })],
      range,
    );
    expect(data.current.chats).toBe(2);
    expect(data.previous.chats).toBe(1);
    expect(data.byChannel).toEqual([
      { channel: "whatsapp", chats: 1 },
      { channel: "email", chats: 1 },
    ]);
  });

  it("F-12: CSAT dan FRT per agent", () => {
    const data = buildDashboard(
      [
        row({ score: 5 }),
        row({ score: 2, staffId: "a2", staffName: "Hendra", firstResponseAt: wib("2026-12-02T09:20:00") }),
      ],
      range,
    );
    const intan = data.agents.find((a) => a.name === "Intan")!;
    const hendra = data.agents.find((a) => a.name === "Hendra")!;
    expect(intan.csat).toBe(100);
    expect(intan.frtAvg).toBe(4);
    expect(hendra.csat).toBe(0);
    expect(hendra.frtAvg).toBe(20);
  });

  it("F-14: trending menampilkan topik yang naik", () => {
    const rows = [
      ...Array.from({ length: 5 }, () => row({ labelName: "Stok & ketersediaan" })),
      row({ labelName: "Stok & ketersediaan", startedAt: wib("2026-12-01T09:00:00") }),
    ];
    const data = buildDashboard(rows, range);
    expect(data.trending[0]).toMatchObject({ topic: "Stok & ketersediaan", current: 5, previous: 1 });
  });

  it("volume punya satu titik per jam, termasuk jam tanpa chat", () => {
    const data = buildDashboard([row({})], range);
    expect(data.volume).toHaveLength(14); // 00.00 s.d. 13.00 (sekarang tepat 14.00)
    expect(data.volume.find((v) => v.label === "09.00")?.whatsapp).toBe(1);
  });
});
