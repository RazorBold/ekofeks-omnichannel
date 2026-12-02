import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { ActionForm } from "@/components/action-form";
import { Button, Field, inputClass, PageHeader, Panel, textareaClass } from "@/components/ui";
import { createLabelAction, saveSettingsAction, toggleLabelAction } from "@/features/admin/actions";
import { listLabels } from "@/server/services/catalog";
import { getSettings } from "@/server/services/settings";

export const metadata: Metadata = { title: "Pengaturan · Synona" };

const DAYS = [
  { value: 1, label: "Sen" },
  { value: 2, label: "Sel" },
  { value: 3, label: "Rab" },
  { value: 4, label: "Kam" },
  { value: 5, label: "Jum" },
  { value: 6, label: "Sab" },
  { value: 0, label: "Min" },
];

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Pengaturan" description="Jam kerja dipakai untuk menghitung first response time dan balasan otomatis di luar jam kerja." />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl border border-border bg-surface" />}>
        <SettingsView />
      </Suspense>
    </div>
  );
}

async function SettingsView() {
  await connection();
  if (!process.env.DATABASE_URL) return <p className="text-sm text-muted">Database belum terhubung.</p>;
  const [settings, labels] = await Promise.all([getSettings(), listLabels()]);
  const hours = Array.from({ length: 25 }, (_, h) => h);

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <Panel title="Operasional & pesan otomatis">
        <ActionForm action={saveSettingsAction} successText="Pengaturan tersimpan" className="space-y-5 px-5 pb-5">
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Hari kerja</legend>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((d) => (
                <label key={d.value} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm has-[:checked]:border-accent has-[:checked]:bg-accent-soft">
                  <input
                    type="checkbox"
                    name="workDays"
                    value={d.value}
                    defaultChecked={settings.businessHours.workDays.includes(d.value)}
                    className="size-3.5 accent-[var(--accent)]"
                  />
                  {d.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Jam buka (WIB)">
              <select name="openHour" defaultValue={settings.businessHours.openHour} className={inputClass}>
                {hours.slice(0, 24).map((h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, "0")}.00
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Jam tutup (WIB)">
              <select name="closeHour" defaultValue={settings.businessHours.closeHour} className={inputClass}>
                {hours.slice(1).map((h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, "0")}.00
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Peringatan antrean" hint="Chat di antrean lebih lama dari ini ditandai merah">
              <div className="flex items-center gap-2">
                <input name="alertMinutes" type="number" min={1} max={240} defaultValue={settings.alertMinutes} className={inputClass} />
                <span className="text-sm text-muted">menit</span>
              </div>
            </Field>
          </div>
          <Field label="Pesan menu brand (WhatsApp)" hint="Dikirim otomatis saat customer pertama kali chat, diikuti daftar brand">
            <textarea name="menuText" rows={2} defaultValue={settings.menuText} className={textareaClass} />
          </Field>
          <Field label="Pesan permintaan rating" hint="Dikirim saat chat ditutup, dengan tombol bintang 1–5">
            <textarea name="ratingText" rows={2} defaultValue={settings.ratingText} className={textareaClass} />
          </Field>
          <Field label="Pesan di luar jam kerja">
            <textarea name="offHoursText" rows={2} defaultValue={settings.offHoursText} className={textareaClass} />
          </Field>
          <Button>Simpan pengaturan</Button>
        </ActionForm>
      </Panel>

      <Panel title="Label topik" subtitle="Dipilih agent saat menutup chat. Dasar menu Trending di dashboard.">
        <ul className="divide-y divide-border border-t border-border">
          {labels.map((l) => (
            <li key={l.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
              <span className={l.isActive ? "" : "text-muted line-through"}>{l.name}</span>
              <ActionForm action={toggleLabelAction}>
                <input type="hidden" name="id" value={l.id} />
                <input type="hidden" name="active" value={l.isActive ? "0" : "1"} />
                <button className="text-xs text-accent hover:underline">{l.isActive ? "Nonaktifkan" : "Aktifkan"}</button>
              </ActionForm>
            </li>
          ))}
        </ul>
        <ActionForm action={createLabelAction} resetOnSuccess className="flex gap-2 border-t border-border px-5 py-4">
          <input name="name" required placeholder="Label baru, misal: Promo" className={inputClass} aria-label="Nama label baru" />
          <Button size="sm" variant="secondary">
            Tambah
          </Button>
        </ActionForm>
      </Panel>
    </div>
  );
}
