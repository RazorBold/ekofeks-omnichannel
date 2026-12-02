"use client";

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const axisTick = { fill: "var(--muted)", fontSize: 12 };

type TooltipEntry = { name?: string | number; value?: number | string; color?: string; dataKey?: string | number };

function ChartTooltip({
  active,
  payload,
  label,
  suffix,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string | number;
  suffix?: string;
}) {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((sum, p) => sum + Number(p.value ?? 0), 0);
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-sm">
      <p className="mb-1 font-medium text-foreground">{label}</p>
      {payload.map((p) => (
        <p key={String(p.dataKey)} className="flex items-center gap-2 text-muted">
          <span className="size-2 rounded-sm" style={{ background: p.color }} aria-hidden />
          {p.name}
          <span className="ml-auto pl-4 font-medium text-foreground">
            {Number(p.value).toLocaleString("id-ID")}
            {suffix}
          </span>
        </p>
      ))}
      {payload.length > 1 && (
        <p className="mt-1 flex border-t border-border pt-1 text-muted">
          Total <span className="ml-auto font-medium text-foreground">{total.toLocaleString("id-ID")}</span>
        </p>
      )}
    </div>
  );
}

/** Volume chat per jam/hari/minggu, ditumpuk per channel (WA + email = total). F-12 */
export function VolumeChart({ data }: { data: { label: string; whatsapp: number; email: number }[] }) {
  return (
    <div>
      <div className="mb-3 flex items-center gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-series-1" aria-hidden /> WhatsApp
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-series-2" aria-hidden /> Email
        </span>
      </div>
      <div className="h-64 w-full min-w-0 overflow-hidden">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -16 }} barCategoryGap="20%">
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} minTickGap={16} />
            <YAxis tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip cursor={{ fill: "var(--surface-muted)" }} content={<ChartTooltip />} />
            <Bar isAnimationActive={false} dataKey="whatsapp" name="WhatsApp" stackId="v" fill="var(--series-1)" stroke="var(--surface)" strokeWidth={1} />
            <Bar
              isAnimationActive={false}
              dataKey="email"
              name="Email"
              stackId="v"
              fill="var(--series-2)"
              stroke="var(--surface)"
              strokeWidth={1}
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** Sebaran rating bintang 1–5. Bintang 1–2 diberi warna merah lembut supaya keluhan terlihat. F-12 */
export function RatingChart({ data }: { data: { score: number; count: number }[] }) {
  const rows = [...data].reverse().map((d) => ({ ...d, label: `${d.score} ★` }));
  return (
    <div className="h-56 w-full min-w-0 overflow-hidden">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: -8 }} barCategoryGap="22%">
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis type="category" dataKey="label" tick={axisTick} tickLine={false} axisLine={false} width={44} />
          <Tooltip cursor={{ fill: "var(--surface-muted)" }} content={<ChartTooltip suffix=" rating" />} />
          <Bar isAnimationActive={false} dataKey="count" name="Jumlah" radius={[0, 4, 4, 0]}>
            {rows.map((r) => (
              <Cell key={r.score} fill={r.score <= 2 ? "var(--bad)" : "var(--series-1)"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
