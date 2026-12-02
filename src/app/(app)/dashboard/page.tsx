import type { Metadata } from "next";
import { Suspense } from "react";

import { AgentTable, BrandTable, TrendingList } from "@/features/dashboard/components/tables";
import { RatingChart, VolumeChart } from "@/features/dashboard/components/charts";
import { DashboardFilters } from "@/features/dashboard/components/filters";
import { KpiTile } from "@/features/dashboard/components/kpi-tile";
import { SeedButton } from "@/features/dashboard/components/seed-button";
import { fmtInt, fmtMinutes, fmtPct, fmtStars, pctChange } from "@/lib/format";
import { formatRange, parsePeriod, PERIOD_LABEL, PREVIOUS_LABEL } from "@/lib/period";
import { isDatabaseEmpty } from "@/server/db/demo-seed";
import { loadBrandOptions, loadDashboard, type Channel } from "@/server/services/dashboard";

export const metadata: Metadata = { title: "Dashboard · Synona" };

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <div className="min-w-0 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-sm text-muted">Kinerja customer service semua channel, per brand dan per agent.</p>
      </div>
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const CHANNELS: Channel[] = ["whatsapp", "email"];
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function DashboardContent({ searchParams }: { searchParams: PageProps<"/dashboard">["searchParams"] }) {
  const params = await searchParams;

  if (!process.env.DATABASE_URL) return <SetupNotice />;
  if (await isDatabaseEmpty()) return <EmptyDatabase />;

  const period = parsePeriod(params.periode);
  const brandOptions = await loadBrandOptions();
  const brandParam = first(params.brand);
  const brandId = brandOptions.some((b) => b.id === brandParam) ? brandParam : undefined;
  const channelParam = first(params.channel);
  const channel = CHANNELS.find((c) => c === channelParam);

  const data = await loadDashboard({ period, brandId, channel });
  const { current: cur, previous: prev, range } = data;
  const prevLabel = PREVIOUS_LABEL[period];
  const csatDelta = cur.csat != null && prev.csat != null ? cur.csat - prev.csat : null;

  return (
    <>
      <div className="flex min-w-0 flex-wrap items-end justify-between gap-4">
        <DashboardFilters period={period} brandId={brandId} channel={channel} brands={brandOptions} />
        <p className="text-sm text-muted">
          {PERIOD_LABEL[period]}: {formatRange(range.start, range.end)}
        </p>
      </div>

      <section
        className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4"
        aria-label="Ringkasan"
      >
        <KpiTile
          label="Total chat"
          value={fmtInt(cur.chats)}
          detail={data.byChannel.map((c) => `${c.channel === "whatsapp" ? "WA" : "Email"} ${fmtInt(c.chats)}`).join(" · ")}
          delta={{ value: pctChange(cur.chats, prev.chats), unit: "%", goodWhen: "up" }}
          previousLabel={prevLabel}
        />
        <KpiTile
          label="CSAT"
          value={fmtPct(cur.csat)}
          detail={`Rata-rata ${fmtStars(cur.avgStars)} bintang dari ${fmtInt(cur.ratings)} rating`}
          delta={{ value: csatDelta, unit: "poin", goodWhen: "up" }}
          previousLabel={prevLabel}
        />
        <KpiTile
          label="First response time"
          value={fmtMinutes(cur.frtAvg)}
          detail={`Median ${fmtMinutes(cur.frtMedian)} · jam kerja`}
          delta={{ value: pctChange(cur.frtAvg, prev.frtAvg), unit: "%", goodWhen: "down" }}
          previousLabel={prevLabel}
        />
        <KpiTile
          label="Rating terisi"
          value={fmtPct(cur.responseRate)}
          detail={`${fmtInt(cur.ratings)} dari ${fmtInt(cur.closed)} chat ditutup`}
          delta={{
            value: cur.responseRate != null && prev.responseRate != null ? cur.responseRate - prev.responseRate : null,
            unit: "poin",
            goodWhen: "up",
          }}
          previousLabel={prevLabel}
        />
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card title="Volume chat" subtitle={`Per ${range.bucket === "hour" ? "jam" : range.bucket === "day" ? "hari" : "minggu"}`} className="xl:col-span-2">
          <div className="px-5 pb-5">
            <VolumeChart data={data.volume} />
          </div>
        </Card>
        <Card title="Trending" subtitle={`Topik yang naik dibanding ${prevLabel}`}>
          <TrendingList items={data.trending} previousLabel={prevLabel} />
        </Card>
      </section>

      <Card title="Per brand" subtitle="Urut dari chat terbanyak">
        <BrandTable brands={data.brands} />
      </Card>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card title="Per agent" subtitle="FRT dalam jam kerja, dari pesan pertama customer sampai balasan pertama agent" className="xl:col-span-2">
          <AgentTable agents={data.agents} />
        </Card>
        <Card title="Rating customer" subtitle={`${fmtInt(cur.ratings)} rating, skala 1–5`}>
          <div className="px-5 pb-5">
            <RatingChart data={data.ratingDist} />
          </div>
        </Card>
      </section>
    </>
  );
}

function Card({
  title,
  subtitle,
  className = "",
  children,
}: {
  title: string;
  subtitle?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`min-w-0 rounded-2xl border border-border bg-surface ${className}`}>
      <header className="px-5 pb-3 pt-4">
        <h2 className="font-display text-lg font-semibold tracking-tight">{title}</h2>
        {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
      </header>
      {children}
    </section>
  );
}

function SetupNotice() {
  return (
    <div className="max-w-2xl rounded-2xl border border-border bg-surface p-6">
      <h2 className="font-display text-lg font-semibold">Database belum terhubung</h2>
      <p className="mt-2 text-sm text-muted">
        Isi environment variable <code className="rounded bg-surface-muted px-1">DATABASE_URL</code> dengan connection
        string Neon, lalu deploy ulang. Di Vercel: Project → Settings → Environment Variables, atau tambahkan Neon lewat
        tab Storage.
      </p>
    </div>
  );
}

function EmptyDatabase() {
  return (
    <div className="max-w-2xl rounded-2xl border border-border bg-surface p-6">
      <h2 className="font-display text-lg font-semibold">Database masih kosong</h2>
      <p className="mt-2 mb-5 text-sm text-muted">
        Isi dengan data contoh supaya dashboard bisa dicoba: 10 brand fiktif dari 4 principal, 12 staff, dan chat
        WhatsApp dan email selama 200 hari terakhir. Data contoh ditandai dan bisa dihapus nanti.
      </p>
      <SeedButton />
    </div>
  );
}

function DashboardSkeleton() {
  const block = "animate-pulse rounded-2xl border border-border bg-surface";
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat dashboard">
      <div className="h-10 w-full max-w-xl animate-pulse rounded-lg bg-surface-muted" />
      <div className={`${block} h-36`} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className={`${block} h-80 lg:col-span-2`} />
        <div className={`${block} h-80`} />
      </div>
    </div>
  );
}
