import { AlertTriangle, TrendingUp } from "lucide-react";

import { fmtInt, fmtMinutes, fmtPct, fmtStars } from "@/lib/format";
import type { DashboardData } from "@/server/services/dashboard";

/** CSAT di bawah batas ini diberi tanda peringatan (ikon + teks, bukan warna saja) */
const CSAT_WARN = 70;

function CsatCell({ value, ratings }: { value: number | null; ratings: number }) {
  if (value == null || ratings === 0) return <span className="text-muted">—</span>;
  const low = value < CSAT_WARN;
  return (
    <span className={`inline-flex items-center gap-1 ${low ? "font-medium text-bad" : ""}`}>
      {low && <AlertTriangle className="size-3.5" aria-label="CSAT rendah" />}
      {fmtPct(value)}
    </span>
  );
}

function ShareBar({ value, max }: { value: number; max: number }) {
  return (
    <div className="mt-1 h-1 w-full rounded-full bg-surface-muted" aria-hidden>
      <div className="h-1 rounded-full bg-series-1" style={{ width: `${max ? (value / max) * 100 : 0}%` }} />
    </div>
  );
}

const th = "whitespace-nowrap px-4 py-2.5 text-left text-xs font-medium text-muted";
const thNum = `${th} text-right`;
const td = "px-4 py-3 align-top";
const tdNum = `${td} text-right tabular-nums`;

export function BrandTable({ brands }: { brands: DashboardData["brands"] }) {
  const max = Math.max(...brands.map((b) => b.chats), 0);
  if (brands.length === 0) return <EmptyRow text="Belum ada chat di periode ini." />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-y border-border bg-surface-muted">
          <tr>
            <th className={th}>Brand</th>
            <th className={thNum}>Chat</th>
            <th className={thNum}>CSAT</th>
            <th className={thNum}>Bintang</th>
            <th className={thNum}>FRT median</th>
            <th className={th}>Topik terbanyak</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {brands.map((b) => (
            <tr key={b.id}>
              <td className={td}>
                <p className="font-medium">{b.name}</p>
                <p className="whitespace-nowrap text-xs text-muted">{b.principal}</p>
              </td>
              <td className={`${tdNum} w-32`}>
                {fmtInt(b.chats)}
                <ShareBar value={b.chats} max={max} />
              </td>
              <td className={tdNum}>
                <CsatCell value={b.csat} ratings={b.ratings} />
              </td>
              <td className={tdNum}>{fmtStars(b.avgStars)}</td>
              <td className={tdNum}>{fmtMinutes(b.frtMedian)}</td>
              <td className={`${td} whitespace-nowrap text-muted`}>{b.topTopic ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AgentTable({ agents }: { agents: DashboardData["agents"] }) {
  if (agents.length === 0) return <EmptyRow text="Belum ada chat yang ditangani di periode ini." />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-y border-border bg-surface-muted">
          <tr>
            <th className={th}>Agent</th>
            <th className={thNum}>Chat</th>
            <th className={thNum}>FRT rata-rata</th>
            <th className={thNum}>FRT median</th>
            <th className={thNum}>CSAT</th>
            <th className={thNum}>Rating masuk</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {agents.map((a) => (
            <tr key={a.id}>
              <td className={`${td} whitespace-nowrap font-medium`}>{a.name}</td>
              <td className={tdNum}>{fmtInt(a.chats)}</td>
              <td className={tdNum}>{fmtMinutes(a.frtAvg)}</td>
              <td className={tdNum}>{fmtMinutes(a.frtMedian)}</td>
              <td className={tdNum}>
                <CsatCell value={a.csat} ratings={a.ratings} />
              </td>
              <td className={`${tdNum} text-muted`}>
                {fmtInt(a.ratings)} <span className="text-xs">({fmtPct(a.responseRate)})</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TrendingList({ items, previousLabel }: { items: DashboardData["trending"]; previousLabel: string }) {
  if (items.length === 0) {
    return <p className="px-5 pb-5 text-sm text-muted">Tidak ada topik yang naik dibanding {previousLabel}.</p>;
  }
  return (
    <ul className="divide-y divide-border">
      {items.map((t) => (
        <li key={`${t.brand}-${t.topic}`} className="flex items-start gap-3 px-5 py-3">
          <TrendingUp className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{t.topic}</p>
            <p className="text-xs text-muted">{t.brand}</p>
          </div>
          <div className="text-right text-sm tabular-nums">
            <p className="font-medium">{fmtInt(t.current)} chat</p>
            <p className="text-xs text-muted">
              {t.previous === 0 ? "baru muncul" : `dari ${fmtInt(t.previous)} ${previousLabel}`}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function EmptyRow({ text }: { text: string }) {
  return <p className="px-5 py-8 text-center text-sm text-muted">{text}</p>;
}
