"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Tombol untuk database baru: isi data contoh lalu muat ulang dashboard */
export function SeedButton() {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "running" | "error">("idle");
  const [message, setMessage] = useState("");

  async function run() {
    setState("running");
    try {
      const res = await fetch("/api/demo/seed", { method: "POST" });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        throw new Error(body?.error?.message ?? `Server menjawab ${res.status}`);
      }
      router.refresh();
    } catch (err) {
      setState("error");
      setMessage(err instanceof Error ? err.message : "Gagal mengisi data.");
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={run}
        disabled={state === "running"}
        className="rounded-lg bg-rail px-4 py-2.5 text-sm font-medium text-rail-text hover:bg-rail-raised disabled:cursor-wait disabled:opacity-70"
      >
        {state === "running" ? "Mengisi data contoh…" : "Isi data contoh"}
      </button>
      {state === "running" && (
        <p className="text-sm text-muted">Membuat ±14.000 chat 200 hari terakhir. Biasanya selesai dalam 30–60 detik.</p>
      )}
      {state === "error" && <p className="text-sm text-bad">{message} Coba lagi.</p>}
    </div>
  );
}
