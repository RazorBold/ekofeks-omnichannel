# PRD — Ekofeks Omnichannel CS & Dashboard

2 Desember 2026 · v1.0 draft · Sumber: [dokumen PRD di Claude](https://claude.ai/artifact/SqcDj8qTuQNoLVRYoGPE7k)

Ekofeks membangun sistem CS omnichannel sendiri: satu inbox untuk semua channel, chat dibagi ke agent per brand, dan dashboard yang melaporkan kinerja per brand/principal secara real-time.

## Latar belakang & masalah

Ekofeks adalah distributor yang memegang banyak brand/principal. Customer menghubungi lewat WhatsApp, Instagram, email, website, dan TikTok. Alat yang dipakai sekarang tidak memenuhi kebutuhan bisnis:

- **Laporan tidak bisa per brand.** CRM Makari hanya bisa menampilkan satu produk, sementara Ekofeks perlu laporan terpisah untuk tiap vendor/principal.
- **Rating customer jarang terisi.** Penilaian dikirim sebagai link di WhatsApp, dan customer jarang mau membuka link untuk mengisinya.
- **Riwayat chat terputus.** Contoh: Intan dilayani Agent A, lalu bertanya lagi keesokan harinya. Tidak ada jaminan ia kembali ke Agent A atau agent baru bisa melihat riwayatnya.
- **Omnichannel vendor lain sudah dicoba**, tetapi ada pertimbangan yang membuat Ekofeks memilih membangun sendiri.
- **Belum ada data untuk mengelola tim CS**: berapa chat masuk, seberapa cepat dibalas, seberapa puas customer, dan apa yang paling sering dikeluhkan per brand.

Angka dasar (volume chat, waktu respons, CSAT saat ini) belum tercatat. Mengukurnya adalah salah satu hasil pertama sistem ini.

## Tujuan & metrik keberhasilan

Target angka di bawah masih usulan. Angkanya dikunci setelah sebulan pertama, waktu baseline sudah terukur.

| Tujuan | Metrik | Target awal (usulan) |
| --- | --- | --- |
| Semua chat tercatat di satu tempat | % chat dari WA + email yang masuk inbox | 100% |
| Laporan per brand/principal tersedia | Laporan bulanan per principal bisa diunduh | Semua brand aktif |
| Rating lebih banyak terisi | Response rate rating (rating masuk ÷ chat ditutup) | ≥ 30% |
| Customer puas | CSAT (% rating 4–5) | ≥ 85% |
| Respons cepat | Rata-rata first response time, jam kerja | ≤ 5 menit |
| Riwayat tidak terputus | % customer lama yang kembali ke agent sebelumnya saat agent online | ≥ 80% |

## Pengguna & peran

Semua chat dijawab oleh manusia; tidak ada AI agent yang membalas customer.

| Peran | Siapa | Yang bisa dilakukan |
| --- | --- | --- |
| Admin | Pengelola sistem di Ekofeks | Kelola brand, principal, channel, akun agent, dan penugasan agent ke brand |
| Supervisor | Orang yang memantau tiap hari | Lihat semua chat dan dashboard, pindahkan chat ke agent lain, terima peringatan chat yang belum diambil |
| Agent | Customer service | Balas chat dari brand yang ditugaskan, lihat riwayat customer, tutup chat |
| Customer | Konsumen brand | Chat lewat channel apa pun, memilih brand di awal, memberi rating 1–5 |
| Principal | Pemilik brand (penerima laporan) | Tidak masuk sistem; menerima laporan dari Ekofeks |

Satu agent bisa memegang beberapa brand, dan satu brand bisa dipegang beberapa agent.

## User journey

```mermaid
flowchart LR
    A[Customer kirim chat] --> B[Pilih brand di menu]
    B --> C[Masuk antrean brand]
    C --> D{Customer lama?}
    D -- ya, agent online --> E[Agent yang sama]
    D -- tidak --> F[Agent paling sepi]
    C -. belum diambil X menit .-> S[Peringatan supervisor]
    E --> G[Agent membalas]
    F --> G
    G --> H[Tutup + label topik]
    H --> I[Rating 1–5 di chat]
    I --> J[(Dashboard per brand)]
```

Contoh Intan: ia chat lagi keesokan harinya, memilih brand yang sama, lalu langsung diarahkan ke Agent A bila Agent A sedang online. Kalau Agent A offline, chat masuk ke agent lain yang memegang brand itu, dan riwayat lamanya tetap terlihat.

## Ruang lingkup

Fase 1 memakai WhatsApp + email dengan data brand dummy. Channel lain masuk di fase 2, dengan alur dan dashboard yang sama.

**In scope (fase 1)**

- Inbox gabungan untuk WhatsApp (Cloud API resmi Meta) dan email
- Manajemen brand, principal, agent, dan penugasan agent ke brand (dimulai dengan data dummy)
- Pemilihan brand oleh customer lewat menu di awal chat
- Routing ke agent per brand, termasuk customer lama ke agent sebelumnya
- Rating 1–5 langsung di dalam chat setelah chat ditutup
- Dashboard: volume chat, CSAT, trending, first response time, laporan per principal, filter periode
- Login dan hak akses per peran (admin, supervisor, agent)

**Fase 2**

- Instagram, web chat (widget di website), dan TikTok

**Out of scope**

- AI agent atau chatbot yang membalas customer
- Broadcast atau kampanye marketing
- Aplikasi mobile khusus agent (cukup web, bisa dibuka di HP)
- Akses langsung principal ke sistem (laporan dikirim oleh Ekofeks)
- Integrasi ke ERP, stok, atau order

## Fitur

Tiga belas fitur Must membentuk fase 1. ID F-xx akan diturunkan menjadi FR-xx di dokumen requirements.

| ID | Fitur | Penjelasan | Prioritas |
| --- | --- | --- | --- |
| F-01 | Login & peran | Akun untuk admin, supervisor, agent; tiap peran hanya melihat yang boleh dilihat | Must |
| F-02 | Manajemen brand & principal | Tambah/ubah brand, kaitkan ke principal, isi data dummy untuk uji coba | Must |
| F-03 | Manajemen agent | Tambah agent, atur brand yang dipegang, status online/offline | Must |
| F-04 | Channel WhatsApp | Terima dan balas chat WA lewat Cloud API resmi | Must |
| F-05 | Channel email | Terima dan balas email dari alamat CS dalam inbox yang sama | Must |
| F-06 | Menu pilih brand | Chat baru di WA dijawab otomatis dengan daftar brand; pilihan customer menandai chat | Must |
| F-07 | Inbox agent | Daftar chat milik agent, balas, lihat riwayat customer lintas channel, tutup chat | Must |
| F-08 | Routing per brand | Chat masuk ke antrean brand, dibagi ke agent online dengan chat aktif paling sedikit | Must |
| F-09 | Agent tetap untuk customer lama | Customer yang pernah chat diarahkan ke agent sebelumnya bila online dan memegang brand itu | Must |
| F-10 | Pemantauan supervisor | Lihat semua chat, pindahkan chat, peringatan bila chat belum diambil dalam X menit | Must |
| F-11 | Rating di dalam chat | Saat chat ditutup, customer menerima tombol bintang 1–5 di WA (email: tautan satu klik) | Must |
| F-12 | Dashboard monitoring | Volume chat, CSAT, first response time, per channel/brand/agent | Must |
| F-13 | Filter periode | Harian, mingguan, bulanan, kuartalan, tahunan, plus rentang tanggal bebas | Must |
| F-14 | Trending per brand | Topik, pertanyaan, dan keluhan terbanyak per brand dari label yang dipilih agent saat menutup chat | Should |
| F-15 | Laporan per principal | Unduh laporan (PDF/Excel) per principal per periode | Should |
| F-16 | Template balasan cepat | Kumpulan jawaban siap pakai per brand | Should |
| F-17 | Jam kerja & libur | Atur jam operasional; dipakai untuk balasan otomatis di luar jam dan hitungan response time | Should |
| F-18 | Komentar rating | Customer bisa menambah komentar setelah memberi bintang | Could |
| F-19 | Channel fase 2 | Instagram, web chat, TikTok | Could |
| F-20 | Analisis sentimen otomatis | Topik dan sentimen dibaca otomatis dari isi chat, bukan hanya dari label agent | Could |

## Definisi metrik dashboard

Setiap angka di dashboard dihitung dengan rumus di bawah. Semua metrik bisa dipecah per channel, brand, dan agent, lalu difilter per periode (F-13).

| Metrik | Rumus | Catatan |
| --- | --- | --- |
| Global chat | Jumlah chat baru yang masuk dalam periode | Satu chat = satu sesi percakapan, dari pesan pertama sampai ditutup |
| Chat per channel / brand / agent | Global chat dipecah menurut channel, brand pilihan customer, dan agent yang menutup chat | Chat yang dipindah dihitung untuk agent terakhir |
| CSAT | Rating 4–5 ÷ semua rating masuk × 100% | Rata-rata bintang ditampilkan di sebelahnya |
| Rating customer | Sebaran jumlah rating bintang 1–5 | Beserta komentar bila ada (F-18) |
| Response rate rating | Rating masuk ÷ chat ditutup × 100% | Mengukur apakah rating di dalam chat berhasil |
| First response time (FRT) | Waktu dari pesan pertama customer sampai balasan pertama agent manusia | Hanya jam kerja dihitung; balasan otomatis (menu brand, di luar jam) tidak dihitung |
| Rata-rata FRT global | Rata-rata FRT semua chat dalam periode | Median ditampilkan juga agar tidak tertarik oleh chat ekstrem |
| Trending per brand | Label topik terbanyak per brand dalam periode, plus perubahan dari periode sebelumnya | Daftar label dikelola admin, contoh: harga, stok, keluhan produk, pengiriman |

## Asumsi, batasan, risiko

**Asumsi**

- Skala awal ±10 agent, ±10 brand, ±300 chat per hari; sistem dirancang tetap lancar sampai 10× angka itu.
- Satu nomor WhatsApp untuk semua brand; brand ditentukan dari pilihan customer di menu awal.
- Jam kerja dan bahasa antarmuka: Bahasa Indonesia, WIB.

**Batasan**

- WhatsApp Cloud API berbayar per pesan di atas jatah gratis. Sejak 1 Oktober 2026 tiap nomor dapat 1.000 service message gratis per bulan, lalu dikenai biaya ([Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)). Dengan ±300 chat per hari, jatah ini habis dalam beberapa hari, jadi perlu anggaran bulanan.
- TikTok tidak mengizinkan bisnis mengirim pesan pertama dan tidak mendukung tombol interaktif, jadi rating di TikTok harus diketik.
- Rating di email memakai tautan satu klik, karena email tidak punya tombol di dalam pesan.

**Risiko & mitigasi**

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Verifikasi bisnis Meta lama | Channel WA tertunda | Mulai verifikasi di minggu pertama; pakai nomor tes Meta selama development |
| Customer melewati menu brand | Chat tanpa brand, laporan bolong | Agent wajib memilih brand sebelum menutup chat |
| Biaya WA melebihi perkiraan | Anggaran membengkak | Pantau jumlah pesan di dashboard admin; tetapkan batas anggaran di Meta |
| Label topik tidak diisi konsisten | Trending tidak akurat | Label wajib saat menutup chat, daftar label pendek dan jelas |
| Pindah dari sistem lama | Riwayat chat lama hilang | Putuskan apakah data lama perlu diimpor (lihat pertanyaan terbuka) |

## Timeline & milestone

Urutan ini masih usulan. Tanggal ditetapkan di dokumen plan, dan tiap tahap ditutup dengan demo.

1. **Persiapan.** Verifikasi bisnis Meta, nomor tes WhatsApp, alamat email CS, dan daftar brand dummy.
2. **Fondasi.** Login dan peran, manajemen brand/principal/agent (F-01 sampai F-03).
3. **Chat jalan.** WhatsApp dan email masuk inbox, menu brand, routing, agent tetap untuk customer lama, pemantauan supervisor (F-04 sampai F-10).
4. **Rating & dashboard.** Rating di dalam chat, dashboard, filter periode (F-11 sampai F-13).
5. **Pelengkap.** Trending, laporan principal, template balasan, jam kerja (F-14 sampai F-17).
6. **Uji coba & rilis.** Dua minggu uji coba dengan agent asli memakai nomor produksi, lalu rilis.
7. **Fase 2.** Instagram, web chat, TikTok.

## Pertanyaan terbuka

- [ ] Apa pertimbangan utama meninggalkan vendor omnichannel sebelumnya? (supaya kekurangannya tidak terulang)
- [ ] Berapa menit batas chat belum diambil sebelum supervisor diberi peringatan?
- [ ] Jam kerja CS: hari dan jam berapa saja?
- [ ] Pakai nomor WhatsApp Business yang sekarang (fitur coexistence) atau nomor baru?
- [ ] Riwayat chat dari sistem lama perlu diimpor atau mulai dari nol?
- [ ] Format laporan apa yang biasa diminta principal?

Sampai pertanyaan di atas dijawab, prototipe memakai asumsi dummy berikut:

| Pertanyaan | Asumsi prototipe |
| --- | --- |
| Alasan meninggalkan vendor lama | Belum dipakai; dibahas sebelum spec final |
| Batas peringatan supervisor | 5 menit |
| Jam kerja CS | Senin–Sabtu 08.00–17.00 WIB |
| Nomor WhatsApp | Nomor tes dari Meta selama prototipe |
| Riwayat chat lama | Mulai dari nol, diisi data dummy |
| Format laporan principal | Ringkasan bulanan per principal (unduh Excel/PDF) |

## Referensi

- [Whiteboard alur sistem](https://claude.ai/artifact/SxdhLPcwVSsrHgtoLb8JgL)
- [Harga WhatsApp Business Platform — Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)
- [TikTok Business Messaging — tipe pesan yang didukung (SleekFlow)](https://help.sleekflow.io/en_US/tiktok-business-messaging/tiktok-business-messaging-channel-overview)
