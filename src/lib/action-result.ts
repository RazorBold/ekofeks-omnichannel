import { z } from "zod";

/** Hasil server action. Error dikembalikan sebagai data karena Next menyembunyikan pesan error di production. */
export type ActionResult = { ok: true } | { ok: false; error: string };

function readable(e: unknown): string {
  if (e instanceof z.ZodError) return e.issues[0]?.message ?? "Data tidak valid";
  if (e instanceof Error) return e.message;
  return "Terjadi kesalahan";
}

/** Bungkus isi action: error biasa jadi { ok:false }, redirect/notFound dari Next tetap dilempar. */
export async function safe(fn: () => Promise<void>): Promise<ActionResult> {
  try {
    await fn();
    return { ok: true };
  } catch (e) {
    const digest = (e as { digest?: unknown })?.digest;
    if (typeof digest === "string" && digest.startsWith("NEXT_")) throw e;
    return { ok: false, error: readable(e) };
  }
}
