"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { PERIOD_LABEL, PERIODS, type Period } from "@/lib/period";

type Props = {
  period: Period;
  brandId?: string;
  channel?: string;
  brands: { id: string; name: string }[];
};

function buildHref(next: { period: Period; brandId?: string; channel?: string }) {
  const params = new URLSearchParams();
  params.set("periode", next.period);
  if (next.brandId) params.set("brand", next.brandId);
  if (next.channel) params.set("channel", next.channel);
  return `/dashboard?${params.toString()}`;
}

/** Filter periode, brand, dan channel. Semua tersimpan di URL supaya tampilan bisa dibagikan. F-13 */
export function DashboardFilters({ period, brandId, channel, brands }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const go = (href: string) => startTransition(() => router.push(href, { scroll: false }));

  const selectClass =
    "h-9 rounded-md border border-border bg-surface px-3 text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent";

  return (
    <div className="flex min-w-0 max-w-full flex-wrap items-center gap-3" aria-busy={pending}>
      <div className="flex w-full rounded-lg border border-border bg-surface p-0.5 sm:w-auto" role="tablist" aria-label="Periode">
        {PERIODS.map((p) => (
          <Link
            key={p}
            href={buildHref({ period: p, brandId, channel })}
            scroll={false}
            role="tab"
            aria-selected={p === period}
            className={`flex-1 whitespace-nowrap rounded-md px-2 py-1.5 text-center text-sm transition-colors sm:flex-none sm:px-3 ${
              p === period ? "bg-rail font-medium text-rail-text" : "text-muted hover:text-foreground"
            }`}
          >
            <span className="sm:hidden">{PERIOD_LABEL[p].replace(" ini", "")}</span>
            <span className="hidden sm:inline">{PERIOD_LABEL[p]}</span>
          </Link>
        ))}
      </div>

      <label className="sr-only" htmlFor="filter-brand">
        Brand
      </label>
      <select
        id="filter-brand"
        className={selectClass}
        value={brandId ?? ""}
        onChange={(e) => go(buildHref({ period, brandId: e.target.value || undefined, channel }))}
      >
        <option value="">Semua brand</option>
        {brands.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name}
          </option>
        ))}
      </select>

      <label className="sr-only" htmlFor="filter-channel">
        Channel
      </label>
      <select
        id="filter-channel"
        className={selectClass}
        value={channel ?? ""}
        onChange={(e) => go(buildHref({ period, brandId, channel: e.target.value || undefined }))}
      >
        <option value="">Semua channel</option>
        <option value="whatsapp">WhatsApp</option>
        <option value="email">Email</option>
      </select>

      {pending && <span className="text-xs text-muted">Memuat…</span>}
    </div>
  );
}
