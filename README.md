# imaginez — Web Photobooth

Photobooth berbasis web: pilih template, ambil foto, unduh strip. Foto solo tetap lokal kecuali saat memakai QR Share. Dalam LDR, kedua peserta menyetujui pertukaran gambar terenkripsi melalui WebRTC. Hanya strip akhir boleh dikirim ke POST /api/share. Akses berakhir setelah 5 menit dan penghapusan otomatis dijadwalkan saat itu.

## Fitur

- Pilih template photo strip dari template yang dipublish admin.
- Ambil foto lewat kamera, atau isi slot dari galeri tanpa menyalakan kamera.
- Preview live dengan rasio dan area crop yang identik dengan hasil akhir strip.
- Review, retake per slot, unduh PNG/JPG, dan bagikan lewat Web Share API.
- Dashboard admin: unggah template PNG, atur slot, publish, dan lihat analytics.

## Stack

- Next.js (App Router), TypeScript, Tailwind CSS, Zod
- Vitest (unit test), Playwright (e2e test)
- Backend: Supabase (Postgres, Storage, Auth), deploy via OpenNext ke Cloudflare Workers
- Fallback dev lokal: store filesystem `data/` dan seed `public/seed/` bila env backend belum diisi

## Menjalankan secara lokal

```bash
pnpm install
cp .env.example .env.local   # isi sesuai kebutuhan
pnpm dev
```

Tanpa env backend, aplikasi berjalan memakai data seed di `public/seed/`.

## Environment

Daftar lengkap ada di `.env.example`.

| Variabel | Keterangan |
|---|---|
| `SUPABASE_URL` | URL project backend |
| `SUPABASE_SECRET_KEY` | Kunci server-side untuk API internal |
| `SUPABASE_PUBLISHABLE_KEY` | Kunci publishable untuk autentikasi admin |
| `SUPABASE_STORAGE_BUCKET` | Bucket penyimpanan file template |
| `ADMIN_EMAIL` | Email yang boleh masuk ke dashboard admin (pisahkan dengan koma untuk beberapa email) |

Env kosong berarti semua login admin ditolak dan aplikasi memakai fallback lokal.

## Perintah

```bash
pnpm dev         # server pengembangan
pnpm build       # build produksi
pnpm lint        # ESLint
pnpm typecheck   # tsc --noEmit
pnpm test        # unit test (Vitest)
pnpm e2e         # e2e test (Playwright, kamera palsu)
pnpm preview     # preview build OpenNext secara lokal
pnpm deploy      # deploy ke Cloudflare Workers
```

## Struktur

```
src/
  app/          route App Router (halaman user, admin, API)
  components/   komponen UI bersama
  features/     logika per fitur (camera, sesi, compositor, template, admin)
  lib/          utilitas, copy UI, klien backend
  styles/       token warna, tipografi, dan utilitas
tests/
  unit/         unit test
  e2e/          end-to-end test
docs/           spesifikasi, arsitektur, desain, dan catatan review
```

## Privasi & keamanan

- Tanpa persetujuan QR tidak ada request jaringan yang membawa data foto user, dan tidak ada persistensi foto di browser.
- Foto dilepas dari memori saat sesi selesai, idle, `pagehide`, atau saat mulai ulang.
- Overlay template disajikan same-origin supaya canvas tidak ter-contaminasi (tainted).
- Admin memakai sesi login server-side; kredensial dan secret tidak disimpan di repo.

## Dokumentasi

- `docs/SPEC.md` — apa yang dibangun dan batasan cakupannya.
- `docs/ARCHITECTURE.md` — struktur sistem dan aturan privasi.
- `docs/DESIGN.md` — konsep visual dan token.
- `docs/AI-SLOP.md` — daftar pantangan UI dan ritual review.
- `docs/TASKS.md` — daftar pekerjaan dan statusnya.
- `docs/REVIEW-NOTES.md` — catatan review tiap perubahan UI.
- `AGENTS.md` — aturan kerja untuk contributor dan agent.

## QR Share

Tombol QR Share mengunggah strip akhir ke folder shares/ di bucket SUPABASE_STORAGE_BUCKET dan mencatatnya di photo_shares. Tautan berlaku lima menit. Pembersihan otomatis mengikuti konfigurasi Supabase yang sudah ada. Aplikasi juga mencoba menghapus foto saat tautan kedaluwarsa diakses.

## Foto berdua

Pilih Masuk lalu Foto berdua dari beranda. Pilih Side by Side atau Together dan strip. Setelah izin kamera, kirim tautan undangan ke satu orang tepercaya. Kedua peserta menekan Siap foto untuk setiap slot. Host menggabungkan gambar dan mengirim jepretan yang sama ke pasangan. Tiap browser membuat PNG sendiri. LDR tidak mengunggah strip ke QR Share.

- Side by Side menampilkan kamera asli sejak koneksi terbentuk. Latar dapat diganti masing-masing, termasuk buram. Gunakan tombol berbagi latar untuk menyamakan gambar.
- Together memakai segmentasi lokal, satu latar bersama dan dua posisi independen. Geser gambar atau gunakan slider. Koneksi langsung dapat memperlihatkan alamat IP kepada pasangan.
- Kelola gambar PNG publik hingga 8 MB melalui /admin/backgrounds. File tersimpan di folder ldr/ dalam bucket template Supabase. Tidak ada migrasi SQL tambahan.
- Deploy dari root dengan wrangler.toml dan entry worker.js. Binding LDR_ROOM membutuhkan Durable Objects SQLite. Jalankan pnpm dev untuk pengembangan lokal. Untuk uji Worker, jalankan pnpm build lalu LDR_WORKER=1 pnpm exec playwright test ldr. Next start sendiri tidak menyediakan binding.
- STUN bawaan memakai Cloudflare. Tambahkan CLOUDFLARE_TURN_KEY_ID dan CLOUDFLARE_TURN_TOKEN sebagai secret server untuk jaringan yang memerlukan relai. Tanpa TURN, sebagian pasangan di jaringan berbeda mungkin gagal terhubung. Gunakan HTTPS dan atur pembatasan permintaan untuk /api/ldr/ice di Cloudflare.
- MediaPipe Tasks Vision dipakai karena Canvas standar tidak memisahkan manusia dari latar. Build menyalin WASM dari paket ke origin aplikasi. Model selfie berasal dari https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite. Lihat LICENSE dan NOTICE di public/ldr-assets. CSP membatasi permintaan browser ke origin aplikasi.
