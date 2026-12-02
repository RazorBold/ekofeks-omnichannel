import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { ActionForm } from "@/components/action-form";
import { Badge, Button, EmptyState, Field, inputClass, PageHeader, Panel } from "@/components/ui";
import {
  createBrandAction,
  createPrincipalAction,
  updateBrandAction,
  updatePrincipalAction,
} from "@/features/admin/actions";
import { fmtInt } from "@/lib/format";
import { listBrands, listPrincipals } from "@/server/services/catalog";

export const metadata: Metadata = { title: "Brand & principal · Synona" };

export default function BrandPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Brand & principal"
        description="Brand muncul di menu WhatsApp sesuai urutan. Setiap brand milik satu principal, dan laporan per principal mengikuti pembagian ini."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl border border-border bg-surface" />}>
        <BrandView />
      </Suspense>
    </div>
  );
}

async function BrandView() {
  await connection();
  if (!process.env.DATABASE_URL) return <p className="text-sm text-muted">Database belum terhubung.</p>;
  const [brands, principals] = await Promise.all([listBrands(), listPrincipals()]);

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
      <Panel title="Brand" subtitle={`${brands.length} brand · chat 30 hari terakhir`}>
        {brands.length === 0 ? (
          <EmptyState title="Belum ada brand">Tambahkan principal dulu, lalu brand-nya.</EmptyState>
        ) : (
          <ul className="divide-y divide-border border-t border-border">
            {brands.map((b) => (
              <li key={b.id}>
                <details className="group">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 hover:bg-surface-muted">
                    <span className="w-6 text-right text-xs tabular-nums text-muted">{b.menuOrder}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">
                        {b.name} {!b.isActive && <Badge tone="warn">Nonaktif</Badge>}
                      </p>
                      <p className="text-xs text-muted">{b.principalName}</p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {b.agents.length === 0 ? (
                        <Badge tone="bad">Belum ada agent</Badge>
                      ) : (
                        b.agents.map((a) => (
                          <span key={a.name} className="inline-flex items-center gap-1 rounded-md bg-surface-muted px-1.5 py-0.5 text-[11px]">
                            <span className={`size-1.5 rounded-full ${a.isOnline ? "bg-good" : "bg-border"}`} aria-label={a.isOnline ? "online" : "offline"} />
                            {a.name.split(" ")[0]}
                          </span>
                        ))
                      )}
                    </div>
                    <span className="w-20 text-right text-sm tabular-nums">{fmtInt(b.chats30d)} chat</span>
                    <span className="text-xs text-accent group-open:hidden">Ubah</span>
                  </summary>
                  <ActionForm action={updateBrandAction} successText="Tersimpan" className="grid gap-3 bg-surface-muted px-5 py-4 sm:grid-cols-[1fr_1fr_100px_auto] sm:items-end">
                    <input type="hidden" name="id" value={b.id} />
                    <Field label="Nama brand">
                      <input name="name" defaultValue={b.name} required className={inputClass} />
                    </Field>
                    <Field label="Principal">
                      <select name="principalId" defaultValue={b.principalId} className={inputClass}>
                        {principals.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Urutan menu">
                      <input name="menuOrder" type="number" min={0} defaultValue={b.menuOrder} className={inputClass} />
                    </Field>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" name="isActive" defaultChecked={b.isActive} className="size-4 accent-[var(--accent)]" /> Aktif
                      </label>
                      <Button size="sm">Simpan</Button>
                    </div>
                  </ActionForm>
                </details>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <div className="space-y-4">
        <Panel title="Tambah brand">
          <ActionForm action={createBrandAction} resetOnSuccess successText="Brand ditambahkan" className="space-y-3 px-5 pb-5">
            <Field label="Nama brand">
              <input name="name" required className={inputClass} placeholder="Contoh: Kopi Senja" />
            </Field>
            <Field label="Principal">
              <select name="principalId" required className={inputClass}>
                {principals.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Urutan di menu WhatsApp">
              <input name="menuOrder" type="number" min={0} defaultValue={brands.length + 1} className={inputClass} />
            </Field>
            <Button disabled={principals.length === 0}>Tambah brand</Button>
          </ActionForm>
        </Panel>

        <Panel title="Principal" subtitle="Pemilik brand, penerima laporan">
          <ul className="divide-y divide-border border-t border-border">
            {principals.map((p) => (
              <li key={p.id}>
                <details>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-2.5 text-sm hover:bg-surface-muted">
                    <span>
                      <span className="font-medium">{p.name}</span>
                      <span className="block text-xs text-muted">{p.contactEmail ?? "Email laporan belum diisi"}</span>
                    </span>
                    <span className="text-xs text-accent">Ubah</span>
                  </summary>
                  <ActionForm action={updatePrincipalAction} successText="Tersimpan" className="space-y-2 bg-surface-muted px-5 py-3">
                    <input type="hidden" name="id" value={p.id} />
                    <input name="name" defaultValue={p.name} required className={inputClass} aria-label="Nama principal" />
                    <input name="contactEmail" type="email" defaultValue={p.contactEmail ?? ""} className={inputClass} placeholder="Email penerima laporan" aria-label="Email laporan" />
                    <Button size="sm">Simpan</Button>
                  </ActionForm>
                </details>
              </li>
            ))}
          </ul>
          <ActionForm action={createPrincipalAction} resetOnSuccess successText="Principal ditambahkan" className="space-y-2 border-t border-border px-5 py-4">
            <p className="text-sm font-medium">Tambah principal</p>
            <input name="name" required className={inputClass} placeholder="Nama perusahaan" aria-label="Nama principal baru" />
            <input name="contactEmail" type="email" className={inputClass} placeholder="Email laporan (opsional)" aria-label="Email laporan principal baru" />
            <Button size="sm" variant="secondary">
              Tambah principal
            </Button>
          </ActionForm>
        </Panel>
      </div>
    </div>
  );
}
