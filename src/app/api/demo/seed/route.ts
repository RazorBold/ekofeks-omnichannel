import { NextResponse } from "next/server";

import { isDatabaseEmpty, seedDemo } from "@/server/db/demo-seed";

/** Mengisi ±14.000 chat butuh waktu; beri ruang sampai 5 menit di Vercel */
export const maxDuration = 300;

/**
 * Isi data contoh. Tanpa token hanya jalan bila database masih kosong.
 * Untuk mengulang (hapus data demo lalu isi lagi), kirim header `x-demo-token` = env DEMO_RESEED_TOKEN.
 */
export async function POST(request: Request) {
  const empty = await isDatabaseEmpty();
  const token = process.env.DEMO_RESEED_TOKEN;
  const allowed = empty || (token != null && token.length > 0 && request.headers.get("x-demo-token") === token);
  if (!allowed) {
    return NextResponse.json(
      { error: { code: "already_seeded", message: "Database sudah berisi data. Isi ulang butuh token." } },
      { status: 409 },
    );
  }
  const result = await seedDemo();
  return NextResponse.json({ ok: true, result }, { status: 201 });
}
