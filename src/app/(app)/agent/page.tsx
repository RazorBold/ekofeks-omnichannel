import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { ActionForm } from "@/components/action-form";
import { Badge, Button, EmptyState, Field, initials, inputClass, PageHeader, Panel } from "@/components/ui";
import { createStaffAction, setStaffOnlineAction, updateStaffAction } from "@/features/admin/actions";
import { ROLE_LABEL } from "@/lib/format";
import { activeBrandOptions } from "@/server/services/catalog";
import { listStaff, type StaffRow } from "@/server/services/staff";

export const metadata: Metadata = { title: "Agent · Synona" };

export default function AgentPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Agent"
        description="Atur siapa memegang brand apa. Chat baru hanya dibagi ke agent yang online, memegang brand tersebut, dan belum mencapai batas chat aktif."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl border border-border bg-surface" />}>
        <AgentView />
      </Suspense>
    </div>
  );
}

async function AgentView() {
  await connection();
  if (!process.env.DATABASE_URL) return <p className="text-sm text-muted">Database belum terhubung.</p>;
  const [staff, brands] = await Promise.all([listStaff(), activeBrandOptions()]);
  const brandName = new Map(brands.map((b) => [b.id, b.name]));
  const online = staff.filter((s) => s.role === "agent" && s.isOnline && s.isActive).length;
  const agents = staff.filter((s) => s.role === "agent").length;

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
      <Panel title="Tim" subtitle={`${online} dari ${agents} agent online`}>
        {staff.length === 0 ? (
          <EmptyState title="Belum ada staff" />
        ) : (
          <ul className="divide-y divide-border border-t border-border">
            {staff.map((st) => (
              <li key={st.id}>
                <details className="group">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 hover:bg-surface-muted">
                    <span className="relative grid size-9 shrink-0 place-items-center rounded-full bg-surface-muted text-xs font-semibold">
                      {initials(st.name)}
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-surface ${st.isOnline ? "bg-good" : "bg-border"}`}
                        aria-hidden
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">
                        {st.name} {!st.isActive && <Badge tone="warn">Nonaktif</Badge>}
                      </p>
                      <p className="text-xs text-muted">
                        {ROLE_LABEL[st.role]} · {st.email}
                      </p>
                    </div>
                    <div className="flex max-w-xs flex-wrap gap-1">
                      {st.role === "agent" &&
                        (st.brandIds.length ? (
                          st.brandIds.map((id) => <Badge key={id}>{brandName.get(id) ?? "?"}</Badge>)
                        ) : (
                          <Badge tone="bad">Belum pegang brand</Badge>
                        ))}
                    </div>
                    {st.role === "agent" && (
                      <span className="w-24 text-right text-sm tabular-nums">
                        {st.activeChats}/{st.maxActiveChats} aktif
                      </span>
                    )}
                    <OnlineToggle staff={st} />
                    <span className="text-xs text-accent group-open:hidden">Ubah</span>
                  </summary>
                  <StaffForm staff={st} brands={brands} />
                </details>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Tambah staff">
        <StaffForm brands={brands} />
      </Panel>
    </div>
  );
}

function OnlineToggle({ staff }: { staff: StaffRow }) {
  if (!staff.isActive) return null;
  return (
    <ActionForm action={setStaffOnlineAction}>
      <input type="hidden" name="id" value={staff.id} />
      <input type="hidden" name="online" value={staff.isOnline ? "0" : "1"} />
      <button
        className={`w-20 rounded-md px-2 py-1 text-xs font-medium ${staff.isOnline ? "bg-accent-soft text-good" : "bg-surface-muted text-muted"}`}
        title="Ubah status"
      >
        {staff.isOnline ? "Online" : "Offline"}
      </button>
    </ActionForm>
  );
}

function StaffForm({ staff, brands }: { staff?: StaffRow; brands: { id: string; name: string }[] }) {
  return (
    <ActionForm
      action={staff ? updateStaffAction : createStaffAction}
      resetOnSuccess={!staff}
      successText={staff ? "Tersimpan" : "Staff ditambahkan"}
      className={`space-y-3 ${staff ? "bg-surface-muted px-5 py-4" : "px-5 pb-5"}`}
    >
      {staff && <input type="hidden" name="id" value={staff.id} />}
      <div className={`grid gap-3 ${staff ? "sm:grid-cols-4" : ""}`}>
        <Field label="Nama">
          <input name="name" required defaultValue={staff?.name} className={inputClass} />
        </Field>
        <Field label="Email">
          <input name="email" type="email" required defaultValue={staff?.email} className={inputClass} />
        </Field>
        <Field label="Peran">
          <select name="role" defaultValue={staff?.role ?? "agent"} className={inputClass}>
            <option value="agent">Agent</option>
            <option value="supervisor">Supervisor</option>
            <option value="admin">Admin</option>
          </select>
        </Field>
        <Field label="Batas chat aktif">
          <input name="maxActiveChats" type="number" min={1} max={50} defaultValue={staff?.maxActiveChats ?? 8} className={inputClass} />
        </Field>
      </div>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Brand yang dipegang</legend>
        <div className="flex flex-wrap gap-2">
          {brands.map((b) => (
            <label key={b.id} className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs has-[:checked]:border-accent has-[:checked]:bg-accent-soft">
              <input type="checkbox" name="brandIds" value={b.id} defaultChecked={staff?.brandIds.includes(b.id)} className="size-3.5 accent-[var(--accent)]" />
              {b.name}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex items-center gap-4">
        {staff && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="isActive" defaultChecked={staff.isActive} className="size-4 accent-[var(--accent)]" /> Akun aktif
          </label>
        )}
        <Button size="sm">{staff ? "Simpan" : "Tambah staff"}</Button>
      </div>
    </ActionForm>
  );
}
