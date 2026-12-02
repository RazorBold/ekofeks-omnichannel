"use client";

import { MessageSquarePlus, X } from "lucide-react";
import { useRef, useState, useTransition } from "react";

import { Button, Field, inputClass, textareaClass } from "@/components/ui";

import { simulateInboundAction } from "../actions";

const EXAMPLES = [
  "Kak, stoknya di minimarket dekat rumah kosong terus. Kapan ada lagi?",
  "Saya mau jadi reseller, syaratnya apa ya?",
  "Pesanan saya belum sampai, sudah 5 hari.",
  "Kemasan yang saya terima penyok dan bocor.",
];

/** Dialog untuk memasukkan chat palsu, seolah datang dari WhatsApp atau email. */
export function SimulatorDialog({
  brands,
  customers,
}: {
  brands: { id: string; name: string }[];
  customers: { id: string; name: string | null; phone: string | null }[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [customerId, setCustomerId] = useState("baru");
  const [message, setMessage] = useState(EXAMPLES[0]);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <Button type="button" onClick={() => dialog.current?.showModal()}>
        <MessageSquarePlus className="size-4" aria-hidden />
        Simulasi chat masuk
      </Button>
      <dialog
        ref={dialog}
        className="m-auto w-[min(560px,calc(100vw-2rem))] rounded-2xl border border-border bg-surface p-0 text-foreground backdrop:bg-black/40"
      >
        <form
          action={(fd) =>
            start(async () => {
              setError(null);
              // Berhasil: server action mengarahkan ke chat baru. Gagal: tampilkan pesannya.
              const res = await simulateInboundAction(fd);
              if (!res.ok) setError(res.error);
            })
          }
          className="space-y-4 p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold">Simulasi chat masuk</h2>
              <p className="mt-1 text-sm text-muted">
                Pengganti WhatsApp asli selama prototipe. Chat langsung melewati menu brand dan aturan pembagian ke
                agent.
              </p>
            </div>
            <button type="button" onClick={() => dialog.current?.close()} className="rounded-md p-1 text-muted hover:bg-surface-muted" aria-label="Tutup">
              <X className="size-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Customer">
              <select name="customerId" value={customerId} onChange={(e) => setCustomerId(e.target.value)} className={inputClass}>
                <option value="baru">Customer baru</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name ?? c.phone}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Channel">
              <select name="channel" className={inputClass} defaultValue="whatsapp">
                <option value="whatsapp">WhatsApp</option>
                <option value="email">Email</option>
              </select>
            </Field>
          </div>

          {customerId === "baru" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nama">
                <input name="name" className={inputClass} placeholder="Contoh: Intan" />
              </Field>
              <Field label="Nomor WhatsApp" hint="Kosongkan untuk nomor acak">
                <input name="phone" className={inputClass} placeholder="62812…" inputMode="tel" />
              </Field>
            </div>
          )}

          <Field label="Brand yang dipilih customer di menu">
            <select name="brandId" className={inputClass} required>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Pesan pertama">
            <textarea name="text" rows={3} required value={message} onChange={(e) => setMessage(e.target.value)} className={textareaClass} />
          </Field>
          <div className="flex flex-wrap gap-1.5">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setMessage(ex)}
                className="rounded-full border border-border px-2.5 py-1 text-xs text-muted hover:text-foreground"
              >
                {ex.slice(0, 32)}…
              </button>
            ))}
          </div>

          {error && <p className="text-sm text-bad">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => dialog.current?.close()}>
              Batal
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Mengirim…" : "Kirim chat"}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
