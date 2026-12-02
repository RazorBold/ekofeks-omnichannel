# Constitution — Ekofeks Omnichannel CS

Aturan main proyek. Keputusan di sini hanya diubah lewat ADR di `docs/adr/`. Prompt untuk agent cukup: "ikuti constitution.md".

## Prinsip produk

1. **Semua chat dijawab manusia.** Tidak ada bot yang membalas isi pertanyaan customer. Balasan otomatis hanya untuk menu pilih brand, pesan di luar jam kerja, dan permintaan rating.
2. **Setiap angka di dashboard bisa ditelusuri.** Rumusnya mengikuti bagian "Definisi metrik dashboard" di PRD, dan dihitung dari data mentah, bukan dari angka yang disimpan terpisah.
3. **Brand adalah dimensi utama.** Setiap chat wajib punya brand sebelum ditutup.
4. **Prototipe dulu, tapi jujur.** Data dummy diberi tanda (`is_demo`) dan bisa dihapus dengan satu perintah.

## Stack terkunci (prototipe)

| Lapisan | Pilihan | Versi minimum |
| --- | --- | --- |
| Bahasa | TypeScript (strict) | 5.x |
| Framework | Next.js App Router | 16.x |
| Styling | Tailwind CSS + shadcn/ui | Tailwind 4.x |
| Grafik | Recharts (shadcn charts) | — |
| Database | Neon Postgres | Postgres 16 |
| ORM & migration | Drizzle ORM + drizzle-kit | 0.45.x |
| Auth | Better Auth (adapter Drizzle) | 1.x |
| Server state | TanStack Query (polling 3–5 detik untuk inbox) | 5.x |
| Validasi & form | Zod + React Hook Form | — |
| Test | Vitest (unit), Playwright (E2E) | — |
| Paket | pnpm | 10.x |
| Deploy | Vercel | — |

Keputusan terkait:
- Next.js dipilih, bukan Vite + Hono, karena target deploy Vercel. Halaman, API, dan webhook jadi satu deploy tanpa CORS.
- Prototipe tidak memakai WebSocket. Fungsi Vercel tidak cocok untuk koneksi terbuka lama, jadi inbox memakai polling.
- Peringatan chat yang belum diambil dihitung saat halaman dibuka, tanpa cron.

## Arsitektur & struktur folder

```
src/
  app/                  # halaman (App Router) dan route API
    (app)/              # halaman setelah login: inbox, dashboard, admin
    api/                # route handler: webhooks, simulator
  components/ui/        # komponen shadcn
  features/<fitur>/     # komponen + hooks per fitur (inbox, dashboard, brands, ...)
  server/
    db/                 # schema Drizzle, koneksi, seed
    services/           # logika bisnis murni: routing, metrik, rating (wajib unit test)
    integrations/       # wrapper WhatsApp, email
  lib/                  # util umum
drizzle/                # file migration hasil drizzle-kit
docs/                   # PRD, requirements, constitution, spec, plan, tasks, adr
```

Alur di server: route (tipis) → validasi Zod → service → Drizzle. Route tidak boleh berisi logika bisnis.

## Konvensi

- Nama file kebab-case, komponen React PascalCase, tabel database snake_case jamak.
- Setiap tabel punya `id` (uuid), `created_at`, `updated_at` (timestamptz).
- Waktu disimpan UTC dan ditampilkan dalam WIB.
- Antarmuka berbahasa Indonesia.
- Commit memakai Conventional Commits dan menyebut ID task, misalnya `feat: routing per brand [T-012]`.
- ESLint + Prettier wajib bersih sebelum commit.

## Kualitas

- Logika di `server/services/` wajib punya unit test. Nama test menyebut requirement, misalnya `it('FR-11: CSAT = rating 4–5 ÷ semua rating')`.
- Setiap layar punya state loading, kosong, dan error.
- CI (lint, typecheck, test, build) wajib lulus sebelum merge ke `main`.

## Keamanan

- Secret hanya di `.env.local` (tidak di-commit) dan Environment Variables Vercel. Contoh variabel ada di `.env.example`.
- Peran (admin, supervisor, agent) dicek di server di setiap route dan server action, bukan hanya disembunyikan di UI.
- Webhook WhatsApp memverifikasi signature `X-Hub-Signature-256` dan idempotent (pesan dengan ID yang sama tidak diproses dua kali).
- Log tidak boleh berisi isi pesan customer atau nomor telepon lengkap.

## Desain

- Token warna dan font di CSS variables (`globals.css`), bukan hardcode.
- Nama produk: **Synona**, logo huruf S di kotak hijau muda. Sidebar pine gelap (`--rail`), kanvas abu kehijauan.
- Font: Bricolage Grotesque untuk judul dan angka besar (`font-display`), Geist untuk teks dan tabel. Keduanya dari paket npm (`@fontsource-variable/bricolage-grotesque`, `geist`), bukan Google Fonts saat build.
- Warna grafik: slot 1 biru = WhatsApp, slot 2 oranye = Email (palet tervalidasi). Merah hanya untuk kondisi buruk (rating 1–2, CSAT rendah) dan selalu disertai ikon atau teks.
- Tampilan kerja yang padat dan tenang: inbox dan dashboard dibuka seharian, jadi hindari gradien, animasi berlebihan, dan emoji sebagai ikon.

## Dilarang

- Menambah library baru di luar tabel stack tanpa ADR.
- Tipe `any` di TypeScript.
- Logika bisnis di komponen React atau route handler.
- Mengubah schema database tanpa file migration.
- Menyimpan uang atau waktu sebagai float.
- Bot atau AI yang membalas customer (lihat prinsip 1).
