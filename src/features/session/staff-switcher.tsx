import { initials } from "@/components/ui";
import { ROLE_LABEL } from "@/lib/format";
import { listStaff } from "@/server/services/staff";
import { getCurrentStaff } from "@/server/session";

import { toggleMyOnline } from "./actions";
import { StaffSelect } from "./staff-select";

/** Bagian bawah sidebar: siapa yang sedang masuk + status online. Pengganti login selama prototipe. */
export async function StaffSwitcher() {
  if (!process.env.DATABASE_URL) return null;
  const [me, staff] = await Promise.all([getCurrentStaff(), listStaff().catch(() => [])]);
  if (!me || staff.length === 0) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <span className="relative grid size-9 shrink-0 place-items-center rounded-full bg-rail-raised text-sm font-semibold">
          {initials(me.name)}
          <span
            className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-rail ${me.isOnline ? "bg-mark" : "bg-rail-muted"}`}
            aria-hidden
          />
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-sm font-medium">{me.name}</p>
          <p className="text-xs text-rail-muted">
            {ROLE_LABEL[me.role]} · {me.isOnline ? "Online" : "Offline"}
          </p>
        </div>
        <form action={toggleMyOnline}>
          <button
            type="submit"
            className="rounded-md bg-rail-raised px-2 py-1 text-[11px] text-rail-text hover:bg-rail-muted/30"
            title={me.isOnline ? "Set offline" : "Set online"}
          >
            {me.isOnline ? "Set offline" : "Set online"}
          </button>
        </form>
      </div>
      <StaffSelect
        currentId={me.id}
        options={staff.filter((s) => s.isActive).map((s) => ({ id: s.id, label: `${s.name} — ${ROLE_LABEL[s.role]}` }))}
      />
    </div>
  );
}
