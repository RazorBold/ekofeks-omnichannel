import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Badge, buttonClass, Panel } from "@/components/ui";
import { ThreadMessages } from "@/features/conversations/thread";
import { CHANNEL_LABEL, fmtMinutes, fmtWhen, STATUS_LABEL } from "@/lib/format";
import { getThread } from "@/server/services/conversations";
import { businessMinutesBetween } from "@/server/services/metrics";

export const metadata: Metadata = { title: "Detail percakapan · Synona" };

export default function ConversationDetailPage({ params }: PageProps<"/percakapan/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl border border-border bg-surface" />}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: PageProps<"/percakapan/[id]">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const t = await getThread(id);
  if (!t) notFound();
  const c = t.conversation;
  const frt = c.firstResponseAt ? businessMinutesBetween(c.startedAt, c.firstResponseAt) : null;

  const facts: [string, string][] = [
    ["Channel", CHANNEL_LABEL[c.channel]],
    ["Brand", t.brandName ?? "—"],
    ["Agent", t.staffName ?? "—"],
    ["Status", STATUS_LABEL[c.status]],
    ["Topik", t.labelName ?? "—"],
    ["Masuk", fmtWhen(c.startedAt)],
    ["First response", fmtMinutes(frt)],
    ["Ditutup", fmtWhen(c.closedAt)],
    ["Rating", t.rating ? `${t.rating.score} dari 5${t.rating.comment ? ` · “${t.rating.comment}”` : ""}` : "—"],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/percakapan" className={buttonClass("ghost", "sm")}>
          <ArrowLeft className="size-4" aria-hidden /> Semua percakapan
        </Link>
        {c.status !== "closed" && (
          <Link href={`/inbox?tab=semua&c=${c.id}`} className={buttonClass("secondary", "sm")}>
            Buka di Inbox
          </Link>
        )}
      </div>
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">{t.customer.name ?? t.customer.phone}</h1>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
          <Badge tone={c.channel === "whatsapp" ? "wa" : "email"}>{CHANNEL_LABEL[c.channel]}</Badge>
          {t.customer.phone ?? ""} {t.customer.email ? `· ${t.customer.email}` : ""}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Panel title="Isi chat">
          <div className="px-5 pb-5">
            <ThreadMessages messages={t.messages} customerName={t.customer.name ?? "Customer"} />
          </div>
        </Panel>
        <div className="space-y-4">
          <Panel title="Ringkasan">
            <dl className="divide-y divide-border border-t border-border text-sm">
              {facts.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-5 py-2.5">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right">{v}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          <Panel title="Chat lain dari customer ini">
            {t.history.length === 0 ? (
              <p className="px-5 pb-5 text-sm text-muted">Belum ada.</p>
            ) : (
              <ul className="divide-y divide-border border-t border-border">
                {t.history.map((h) => (
                  <li key={h.id}>
                    <Link href={`/percakapan/${h.id}`} className="block px-5 py-2.5 text-sm hover:bg-surface-muted">
                      <p className="font-medium">
                        {h.brandName ?? "—"} · {h.labelName ?? STATUS_LABEL[h.status]}
                      </p>
                      <p className="text-xs text-muted">
                        {fmtWhen(h.startedAt)} · {h.staffName ?? "—"}
                        {h.score ? ` · ${h.score}★` : ""}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
