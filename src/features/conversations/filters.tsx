"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

import { inlineInputClass } from "@/components/ui";

type Option = { value: string; label: string };

/** Filter daftar percakapan. Semua nilai disimpan di URL. */
export function ConversationFilters({
  brands,
  agents,
}: {
  brands: Option[];
  agents: Option[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("hal");
    start(() => router.push(`${pathname}?${next.toString()}`, { scroll: false }));
  };

  const select = (key: string, label: string, options: Option[]) => (
    <select
      aria-label={label}
      className={inlineInputClass}
      value={params.get(key) ?? ""}
      onChange={(e) => set(key, e.target.value)}
    >
      <option value="">{label}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );

  return (
    <div className="flex flex-wrap items-center gap-2" aria-busy={pending}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          set("q", String(new FormData(e.currentTarget).get("q") ?? "").trim());
        }}
      >
        <input
          name="q"
          type="search"
          defaultValue={params.get("q") ?? ""}
          placeholder="Cari nama, nomor, email…"
          className={`${inlineInputClass} w-64`}
        />
      </form>
      {select("status", "Semua status", [
        { value: "queued", label: "Antrean" },
        { value: "assigned", label: "Ditangani" },
        { value: "closed", label: "Selesai" },
      ])}
      {select("brand", "Semua brand", brands)}
      {select("channel", "Semua channel", [
        { value: "whatsapp", label: "WhatsApp" },
        { value: "email", label: "Email" },
      ])}
      {select("agent", "Semua agent", agents)}
      {pending && <span className="text-xs text-muted">Memuat…</span>}
    </div>
  );
}
