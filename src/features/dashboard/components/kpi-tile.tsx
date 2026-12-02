import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

type Props = {
  label: string;
  value: string;
  detail?: string;
  /** Perubahan vs periode sebelumnya, sudah dalam satuan yang ditampilkan */
  delta?: { value: number | null; unit: "%" | "poin"; goodWhen: "up" | "down" };
  previousLabel: string;
};

export function KpiTile({ label, value, detail, delta, previousLabel }: Props) {
  return (
    <div className="bg-surface px-6 py-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1.5 font-display text-[2.125rem] font-semibold leading-none tracking-tight">{value}</p>
      {detail && <p className="mt-1 text-sm text-muted">{detail}</p>}
      {delta && <Delta {...delta} previousLabel={previousLabel} />}
    </div>
  );
}

function Delta({
  value,
  unit,
  goodWhen,
  previousLabel,
}: NonNullable<Props["delta"]> & { previousLabel: string }) {
  if (value == null || !Number.isFinite(value)) {
    return <p className="mt-3 text-xs text-muted">Belum ada pembanding {previousLabel}</p>;
  }
  const flat = Math.abs(value) < 0.5;
  const up = value > 0;
  const good = flat ? null : (up && goodWhen === "up") || (!up && goodWhen === "down");
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  const color = good == null ? "text-muted" : good ? "text-good" : "text-bad";
  const text = `${up ? "+" : ""}${value.toLocaleString("id-ID", { maximumFractionDigits: 1 })}${unit === "%" ? "%" : " poin"}`;
  return (
    <p className={`mt-3 flex items-center gap-1 text-xs font-medium ${color}`}>
      <Icon className="size-3.5" aria-hidden />
      {flat ? "Sama" : text}
      <span className="font-normal text-muted">vs {previousLabel}</span>
    </p>
  );
}
