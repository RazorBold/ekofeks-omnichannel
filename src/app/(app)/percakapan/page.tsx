import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Badge, buttonClass, EmptyState, PageHeader, Panel } from "@/components/ui";
import { ConversationFilters } from "@/features/conversations/filters";
import { businessMinutesBetween } from "@/server/services/metrics";
import { CHANNEL_LABEL, fmtInt, fmtMinutes, fmtWhen, STATUS_LABEL } from "@/lib/format";
import { activeBrandOptions } from "@/server/services/catalog";
import { listConversations, PAGE_SIZE, type Channel, type ConversationStatus } from "@/server/services/conversations";
import { listStaff } from "@/server/services/staff";

export const metadata: Metadata = { title: "Percakapan · Synona" };

export default function ConversationsPage({ searchParams }: PageProps<"/percakapan">) {
  return (
    <div className="space-y-6">
      <PageHeader title="Percakapan" description="Semua chat dari semua channel, termasuk yang sudah selesai. Klik baris untuk melihat isi chat." />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl border border-border bg-surface" />}>
        <ConversationsView searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const uuidOrUndefined = (v: string | undefined) => (v && /^[0-9a-f-]{36}$/i.test(v) ? v : undefined);
const STATUSES: ConversationStatus[] = ["menu", "queued", "assigned", "closed"];
const CHANNELS: Channel[] = ["whatsapp", "email"];

async function ConversationsView({ searchParams }: { searchParams: PageProps<"/percakapan">["searchParams"] }) {
  const p = await searchParams;
  if (!process.env.DATABASE_URL) return <p className="text-sm text-muted">Database belum terhubung.</p>;
  const page = Math.max(1, Number(first(p.hal)) || 1);
  const status = STATUSES.find((x) => x === first(p.status));
  const channel = CHANNELS.find((x) => x === first(p.channel));
  const q = first(p.q)?.slice(0, 80) || undefined;

  const [brands, staff, { rows, total }] = await Promise.all([
    activeBrandOptions(),
    listStaff(),
    listConversations({ status, channel, brandId: uuidOrUndefined(first(p.brand)), staffId: uuidOrUndefined(first(p.agent)), q, page }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageHref = (n: number) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(p)) if (typeof v === "string" && k !== "hal") next.set(k, v);
    next.set("hal", String(n));
    return `/percakapan?${next.toString()}`;
  };

  return (
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <ConversationFilters
          brands={brands.map((b) => ({ value: b.id, label: b.name }))}
          agents={staff.filter((s) => s.role === "agent").map((s) => ({ value: s.id, label: s.name }))}
        />
        <p className="text-sm text-muted">{fmtInt(total)} percakapan</p>
      </div>
      {rows.length === 0 ? (
        <EmptyState title="Tidak ada percakapan yang cocok">Ubah filter atau kata kunci pencarian.</EmptyState>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-y border-border bg-surface-muted text-left text-xs text-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">Customer</th>
                <th className="px-4 py-2.5 font-medium">Brand</th>
                <th className="px-4 py-2.5 font-medium">Agent</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Topik</th>
                <th className="px-4 py-2.5 text-right font-medium">FRT</th>
                <th className="px-4 py-2.5 text-right font-medium">Rating</th>
                <th className="px-4 py-2.5 text-right font-medium">Masuk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-surface-muted">
                  <td className="px-4 py-2.5">
                    <Link href={`/percakapan/${r.id}`} className="font-medium hover:underline">
                      {r.customerName ?? r.customerPhone}
                    </Link>
                    <div className="mt-0.5">
                      <Badge tone={r.channel === "whatsapp" ? "wa" : "email"}>{CHANNEL_LABEL[r.channel]}</Badge>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5">{r.brandName ?? "—"}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-muted">{r.staffName ?? "—"}</td>
                  <td className="px-4 py-2.5">
                    <Badge tone={r.status === "closed" ? "neutral" : r.status === "queued" ? "warn" : "accent"}>{STATUS_LABEL[r.status]}</Badge>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-muted">{r.labelName ?? "—"}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">
                    {r.firstResponseAt ? fmtMinutes(businessMinutesBetween(r.startedAt, r.firstResponseAt)) : "—"}
                  </td>
                  <td className={`px-4 py-2.5 text-right tabular-nums ${r.score != null && r.score <= 2 ? "font-medium text-bad" : ""}`}>
                    {r.score != null ? `${r.score}★` : "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right text-muted">{fmtWhen(r.startedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex items-center justify-between gap-3 border-t border-border p-4 text-sm">
        <span className="text-muted">
          Halaman {page} dari {fmtInt(pages)}
        </span>
        <div className="flex gap-2">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className={buttonClass("secondary", "sm")}>
              Sebelumnya
            </Link>
          ) : (
            <span className={`${buttonClass("secondary", "sm")} opacity-50`}>Sebelumnya</span>
          )}
          {page < pages ? (
            <Link href={pageHref(page + 1)} className={buttonClass("secondary", "sm")}>
              Berikutnya
            </Link>
          ) : (
            <span className={`${buttonClass("secondary", "sm")} opacity-50`}>Berikutnya</span>
          )}
        </div>
      </div>
    </Panel>
  );
}
