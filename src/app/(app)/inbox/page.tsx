import { AlertTriangle, ArrowLeft, Clock, Inbox as InboxIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AutoRefresh } from "@/components/auto-refresh";
import { Badge, buttonClass, EmptyState, inlineInputClass, inputClass, PageHeader } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { ThreadMessages } from "@/features/conversations/thread";
import { closeAction, reassignAction, takeAction } from "@/features/inbox/actions";
import { CustomerReplyBox, RatingSimulator, ReplyBox } from "@/features/inbox/components/forms";
import { SimulatorDialog } from "@/features/inbox/components/simulator";
import { CHANNEL_LABEL, fmtAgo, fmtWhen, minutesSince, STATUS_LABEL } from "@/lib/format";
import { activeBrandOptions, listLabels } from "@/server/services/catalog";
import {
  getThread,
  inboxCounts,
  listInbox,
  recentCustomers,
  type InboxItem,
  type InboxTab,
} from "@/server/services/conversations";
import { getSettings } from "@/server/services/settings";
import { brandIdsOf, listStaff } from "@/server/services/staff";
import { canSupervise, getCurrentStaff } from "@/server/session";

export const metadata: Metadata = { title: "Inbox · Synona" };

export default function InboxPage({ searchParams }: PageProps<"/inbox">) {
  return (
    <Suspense fallback={<div className="h-[70vh] animate-pulse rounded-2xl border border-border bg-surface" />}>
      <InboxView searchParams={searchParams} />
    </Suspense>
  );
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const TABS: { key: InboxTab; label: string; supervisorOnly?: boolean }[] = [
  { key: "saya", label: "Milik saya" },
  { key: "antrean", label: "Antrean" },
  { key: "semua", label: "Terbuka", supervisorOnly: true },
  { key: "selesai", label: "Selesai" },
];

async function InboxView({ searchParams }: { searchParams: PageProps<"/inbox">["searchParams"] }) {
  const params = await searchParams;
  if (!process.env.DATABASE_URL) return <p className="text-sm text-muted">Database belum terhubung.</p>;
  const me = await getCurrentStaff();
  if (!me) {
    return (
      <EmptyState title="Belum ada staff">
        Buka <Link href="/dashboard" className="underline">Dashboard</Link> untuk mengisi data contoh.
      </EmptyState>
    );
  }
  const supervisor = canSupervise(me);
  const tabParam = first(params.tab) as InboxTab | undefined;
  const tab: InboxTab = TABS.some((t) => t.key === tabParam && (!t.supervisorOnly || supervisor))
    ? tabParam!
    : supervisor
      ? "semua"
      : "saya";
  const selectedId = first(params.c);

  const myBrands = await brandIdsOf(me.id);
  const [items, counts, settings, brands, customers, labels, staff, thread] = await Promise.all([
    listInbox({ tab, staffId: me.id, supervisor, brandIds: myBrands }),
    inboxCounts({ staffId: me.id, supervisor, brandIds: myBrands }),
    getSettings(),
    activeBrandOptions(),
    recentCustomers(),
    listLabels(true),
    supervisor ? listStaff() : Promise.resolve([]),
    selectedId && /^[0-9a-f-]{36}$/i.test(selectedId) ? getThread(selectedId) : Promise.resolve(null),
  ]);
  const tabHref = (t: InboxTab) => `/inbox?tab=${t}`;
  const itemHref = (id: string) => `/inbox?tab=${tab}&c=${id}`;

  return (
    <div className="space-y-5">
      <AutoRefresh intervalMs={5000} />
      <PageHeader
        title="Inbox"
        description={
          supervisor
            ? "Semua chat WhatsApp dan email. Sebagai supervisor kamu bisa membalas, mengambil, dan memindahkan chat."
            : `Chat untuk brand yang kamu pegang. Status kamu: ${me.isOnline ? "online, chat baru bisa masuk otomatis" : "offline, chat baru masuk ke antrean"}.`
        }
        actions={<SimulatorDialog brands={brands} customers={customers} />}
      />

      <div className="grid min-h-[70vh] grid-cols-1 overflow-hidden rounded-2xl border border-border bg-surface lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)_280px]">
        {/* Daftar chat */}
        <div className={`min-w-0 border-border lg:border-r ${thread ? "hidden lg:block" : ""}`}>
          <nav className="flex gap-1 overflow-x-auto border-b border-border p-2" aria-label="Tab inbox">
            {TABS.filter((t) => !t.supervisorOnly || supervisor).map((t) => {
              const n = t.key === "selesai" ? null : counts[t.key];
              return (
                <Link
                  key={t.key}
                  href={tabHref(t.key)}
                  aria-current={t.key === tab ? "page" : undefined}
                  className={`flex shrink-0 items-center gap-1 rounded-md px-2 py-1.5 text-[13px] ${
                    t.key === tab ? "bg-rail font-medium text-rail-text" : "text-muted hover:text-foreground"
                  }`}
                >
                  {t.label}
                  {n != null && <span className="text-xs tabular-nums opacity-80">{n}</span>}
                </Link>
              );
            })}
          </nav>
          {items.length === 0 ? (
            <EmptyState title={tab === "antrean" ? "Antrean kosong" : "Belum ada chat"}>
              {tab === "saya" ? "Ambil chat dari tab Antrean, atau buat chat lewat Simulasi chat masuk." : "Chat baru akan muncul di sini."}
            </EmptyState>
          ) : (
            <ul className="max-h-[70vh] divide-y divide-border overflow-y-auto">
              {items.map((it) => (
                <ConversationRow key={it.id} item={it} href={itemHref(it.id)} active={it.id === selectedId} alertMinutes={settings.alertMinutes} />
              ))}
            </ul>
          )}
        </div>

        {/* Isi chat */}
        <div className={`flex min-h-[70vh] min-w-0 flex-col bg-background/40 ${thread ? "" : "hidden lg:flex"}`}>
          {thread ? (
            <>
              <header className="flex flex-wrap items-center gap-3 border-b border-border bg-surface px-4 py-3">
                <Link href={tabHref(tab)} className="rounded-md p-1 text-muted hover:bg-surface-muted lg:hidden" aria-label="Kembali ke daftar">
                  <ArrowLeft className="size-4" />
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{thread.customer.name ?? thread.customer.phone}</p>
                  <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                    <Badge tone={thread.conversation.channel === "whatsapp" ? "wa" : "email"}>
                      {CHANNEL_LABEL[thread.conversation.channel]}
                    </Badge>
                    {thread.brandName ?? "Brand belum dipilih"} · {STATUS_LABEL[thread.conversation.status]}
                    {thread.staffName && ` · ${thread.staffName}`}
                  </p>
                </div>
                {thread.conversation.status === "queued" && (
                  <ActionForm action={takeAction}>
                    <input type="hidden" name="conversationId" value={thread.conversation.id} />
                    <button className={buttonClass("primary", "sm")}>Ambil chat</button>
                  </ActionForm>
                )}
              </header>

              <div className="flex-1 overflow-y-auto px-4 py-5">
                <ThreadMessages messages={thread.messages} customerName={thread.customer.name ?? "Customer"} />
              </div>

              {thread.conversation.status !== "closed" ? (
                <>
                  <div className="space-y-2 border-t border-dashed border-border bg-surface-muted/60 px-4 py-2">
                    <CustomerReplyBox conversationId={thread.conversation.id} />
                  </div>
                  <ReplyBox conversationId={thread.conversation.id} />
                  <ActionForm action={closeAction} className="flex flex-wrap items-center gap-2 border-t border-border bg-surface px-3 py-2.5">
                    <input type="hidden" name="conversationId" value={thread.conversation.id} />
                    <span className="text-xs text-muted">Tutup chat:</span>
                    {!thread.conversation.brandId && (
                      <select name="brandId" required className={`${inlineInputClass} h-8 text-xs`} defaultValue="">
                        <option value="" disabled>
                          Pilih brand
                        </option>
                        {brands.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    )}
                    <select name="labelId" required className={`${inlineInputClass} h-8 text-xs`} defaultValue="">
                      <option value="" disabled>
                        Label topik
                      </option>
                      {labels.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                    <button className={buttonClass("secondary", "sm")}>Tutup & minta rating</button>
                  </ActionForm>
                </>
              ) : (
                <div className="space-y-2 border-t border-border bg-surface px-4 py-3 text-sm">
                  <p className="text-muted">
                    Ditutup {fmtWhen(thread.conversation.closedAt)} · Topik: {thread.labelName ?? "—"}
                    {thread.rating ? ` · Rating ${thread.rating.score}/5` : " · Belum ada rating"}
                  </p>
                  {!thread.rating && <RatingSimulator conversationId={thread.conversation.id} />}
                </div>
              )}
            </>
          ) : (
            <div className="m-auto max-w-sm px-6 text-center text-sm text-muted">
              <InboxIcon className="mx-auto mb-3 size-8 opacity-50" aria-hidden />
              Pilih chat di sebelah kiri. Untuk mencoba alurnya, klik <strong>Simulasi chat masuk</strong>, lalu balas,
              tutup dengan label, dan beri rating. Angkanya langsung masuk ke Dashboard.
            </div>
          )}
        </div>

        {/* Info customer */}
        {thread && (
          <aside className="hidden min-w-0 border-l border-border p-4 xl:block">
            <h2 className="font-display font-semibold">Customer</h2>
            <dl className="mt-2 space-y-1 text-sm">
              <div>
                <dt className="text-xs text-muted">Nama</dt>
                <dd>{thread.customer.name ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">WhatsApp</dt>
                <dd className="tabular-nums">{thread.customer.phone ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Email</dt>
                <dd className="break-all">{thread.customer.email ?? "—"}</dd>
              </div>
            </dl>

            {supervisor && thread.conversation.status !== "closed" && (
              <ActionForm action={reassignAction} className="mt-5 space-y-2">
                <input type="hidden" name="conversationId" value={thread.conversation.id} />
                <label htmlFor="reassign" className="text-xs font-medium">
                  Pindahkan ke agent
                </label>
                <select id="reassign" name="staffId" className={`${inputClass} h-8 text-xs`} defaultValue={thread.conversation.assignedStaffId ?? ""}>
                  <option value="" disabled>
                    Pilih agent
                  </option>
                  {staff
                    .filter((st) => st.role === "agent" && st.isActive)
                    .map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name} ({st.activeChats} aktif{st.isOnline ? "" : ", offline"})
                      </option>
                    ))}
                </select>
                <button className={buttonClass("secondary", "sm")}>Pindahkan</button>
              </ActionForm>
            )}

            <h2 className="mt-6 font-display font-semibold">Riwayat chat</h2>
            {thread.history.length === 0 ? (
              <p className="mt-1 text-sm text-muted">Chat pertama customer ini.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {thread.history.map((h) => (
                  <li key={h.id}>
                    <Link href={`/percakapan/${h.id}`} className="block rounded-lg border border-border p-2.5 text-xs hover:bg-surface-muted">
                      <p className="font-medium text-foreground">
                        {h.brandName ?? "—"} · {h.labelName ?? STATUS_LABEL[h.status]}
                      </p>
                      <p className="mt-0.5 text-muted">
                        {fmtWhen(h.startedAt)} · {h.staffName ?? "belum ada agent"}
                        {h.score ? ` · ${h.score}★` : ""}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

function ConversationRow({ item, href, active, alertMinutes }: { item: InboxItem; href: string; active: boolean; alertMinutes: number }) {
  const waitingMin = item.status === "queued" ? minutesSince(item.queuedAt) : 0;
  const overdue = waitingMin >= alertMinutes;
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? "true" : undefined}
        className={`block px-4 py-3 hover:bg-surface-muted ${active ? "bg-accent-soft" : ""}`}
      >
        <div className="flex items-center gap-2">
          <p className={`min-w-0 flex-1 truncate text-sm ${item.awaitingReply ? "font-semibold" : "font-medium"}`}>{item.customerName}</p>
          <span className="shrink-0 text-[11px] text-muted">{fmtWhen(item.lastMessageAt)}</span>
        </div>
        <p className="mt-0.5 truncate text-xs text-muted">{item.lastMessage}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <Badge tone={item.channel === "whatsapp" ? "wa" : "email"}>{CHANNEL_LABEL[item.channel]}</Badge>
          {item.brandName && <Badge>{item.brandName}</Badge>}
          {item.status === "queued" &&
            (overdue ? (
              <Badge tone="bad">
                <AlertTriangle className="size-3" aria-hidden /> Antre {Math.floor(waitingMin)} mnt
              </Badge>
            ) : (
              <Badge tone="warn">
                <Clock className="size-3" aria-hidden /> Antre {fmtAgo(item.queuedAt).replace(" lalu", "")}
              </Badge>
            ))}
          {item.awaitingReply && item.status === "assigned" && <Badge tone="accent">Perlu dibalas</Badge>}
          {item.staffName && item.status !== "queued" && <span className="text-[11px] text-muted">{item.staffName}</span>}
        </div>
      </Link>
    </li>
  );
}
