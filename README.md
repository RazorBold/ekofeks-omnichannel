# Synona — Omnichannel CS untuk Ekofeks

Sistem customer service omnichannel untuk distributor Ekofeks: satu inbox untuk WhatsApp dan email (fase 1), lalu Instagram, web chat, dan TikTok (fase 2). Chat dibagi ke agent per brand, rating diisi langsung di dalam chat, dan ada dashboard monitoring per brand, principal, dan agent.

## Status

Prototipe dengan data dummy. Semua menu sudah bisa dipakai:

| Menu | Isi |
| --- | --- |
| Dashboard | KPI, volume chat, CSAT, FRT, trending, tabel per brand dan per agent, filter periode |
| Inbox | Antrean, chat milik saya, balas, ambil, tutup dengan label topik, rating, pindahkan chat (supervisor), **Simulasi chat masuk** |
| Percakapan | Semua chat dengan pencarian dan filter, halaman detail |
| Brand & principal | Tambah/ubah brand, urutan menu WhatsApp, principal dan email laporan |
| Agent | Tambah/ubah staff, peran, brand yang dipegang, batas chat aktif, status online |
| Pengaturan | Jam kerja, batas peringatan antrean, teks pesan otomatis, label topik |

Belum ada login: pilih identitas lewat **Masuk sebagai** di bawah sidebar. WhatsApp asli belum disambungkan; chat masuk lewat simulator.

## Deploy ke Vercel + Neon

1. Vercel → **Add New → Project** → import repo ini. Framework otomatis terdeteksi (Next.js). Klik **Deploy**.
2. Di project Vercel → tab **Storage** → **Create Database** → pilih **Neon** → region Singapore → hubungkan ke project. `DATABASE_URL` terisi otomatis.
3. Tab **Deployments** → titik tiga di deploy terakhir → **Redeploy**. Saat build, tabel dibuat otomatis (`scripts/migrate-if-db.mjs`).
4. Buka `/dashboard` → klik **Isi data contoh**.

Opsional: isi `DEMO_RESEED_TOKEN` untuk bisa mengisi ulang data contoh lewat `POST /api/demo/seed` dengan header `x-demo-token`.

## Menjalankan di laptop

Butuh Node 22+ dan pnpm 10.

```bash
pnpm install
cp .env.example .env.local   # isi DATABASE_URL dengan connection string Neon
pnpm db:migrate              # buat tabel
pnpm db:seed                 # isi data dummy (10 brand, 12 staff, ±14.000 chat 200 hari)
pnpm dev                     # buka http://localhost:3000
```

| Perintah | Fungsi |
| --- | --- |
| `pnpm db:generate` | Buat file migration setelah `schema.ts` diubah |
| `pnpm db:studio` | Lihat isi database di browser |
| `pnpm test` | Unit test (rumus CSAT, FRT, dll.) |
| `pnpm typecheck` / `pnpm lint` | Cek tipe dan gaya kode |

Data dummy diberi tanda `is_demo = true`. Menjalankan `pnpm db:seed` lagi akan menghapus data demo lama lalu mengisinya ulang, tanpa menyentuh data asli.

## Dokumen

Alur dokumen: PRD → requirements → constitution → spec → plan → tasks → aplikasi.

| Tahap | File | Status |
| --- | --- | --- |
| 1. PRD | [docs/PRD.md](docs/PRD.md) | Draft v1.0 |
| 2. Requirements | `docs/requirements.md` | Belum |
| 3. Constitution | [docs/constitution.md](docs/constitution.md) | v1.0 |
| 4. Spec | `docs/spec.md` | Belum |
| 5. Plan | `docs/plan.md` | Belum |
| 6. Tasks | `docs/tasks.md` | Belum |

Setiap fitur punya ID (`F-xx` di PRD, `FR-xx` di requirements) yang dilacak sampai task, test, dan commit.
