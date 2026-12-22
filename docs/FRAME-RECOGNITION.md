# Automatic Frame Recognition

## Cara memakai

1. Buka Admin → Frame dan unggah PNG hingga 8 MB, lebar 4000 piksel, tinggi 6000 piksel, maksimal 24 juta piksel.
2. Periksa bentuk, jumlah, status, kotak dan nomor di editor. Jika area foto kosong, tambahkan dengan tombol +. Untuk PNG tanpa transparansi, posisi awal foto berada di depan frame.
3. Jika ornamen terpilih, naikkan luas minimum atau hapus kotaknya. Sesuaikan ambang alpha untuk lubang yang agak tembus pandang. Klik Deteksi ulang untuk menerapkan ambang baru. Reset deteksi memulihkan konfigurasi terakhir yang disimpan dan ambang bawaan.
4. Geser kotak, tarik sudut untuk menyesuaikan ukuran, atau gunakan kolom angka. Naik dan Turun mengubah urutan pengambilan. Konfirmasikan area bertanda setelah pemeriksaan. Centang Publish dan pilih Simpan.
5. Di pemilihan frame solo atau berdua, pilih Jumlah foto dan Bentuk frame. Opsi beserta hitungannya mengikuti filter lain. Reset filter mengembalikan semua pilihan.

## Sistem dan data

Sebelumnya formulir memakai ukuran dan satu slot contoh. Editor sudah menyediakan operasi manual, sementara deteksi lama berjalan atas permintaan pada mask yang diperkecil. Kamera solo dan berdua memakai urutan array slots untuk jepretan. Kompositor menggunakan indeks yang sama, koordinat piksel, rotasi dan radius. Jalur pengambilan, render, unduhan dan QR tetap sama.

Kategori memakai selisih relatif |w × b − h × a| / (h × a) untuk rasio a/b. Kandidat terdekat hingga 3% dipilih. Lainnya Custom dengan rasio disederhanakan. Pengolahan PNG berlangsung lokal saat upload atau deteksi ulang. Web Worker membaca alpha per 128 baris pada resolusi asli. Jika Worker tidak tersedia, browser menggunakan jalur utama. Bitmap dan canvas sementara dilepas setelah analisis.

Ambang awal alpha 16 dari 255. Flood fill empat arah berbasis rentang horizontal menghasilkan area dan kotak pembatas. Luas minimum bawaan 0,5% kanvas. Kerapatan, ketipisan dan dimensi menyaring ornamen. Komponen di tepi atau tidak beraturan ditandai untuk review. Urutan baris mengikuti selisih sisi atas hingga 35% tinggi kotak yang lebih pendek, kemudian koordinat x.

Supabase dan penyimpanan lokal tetap menggunakan slots_json berbentuk array. Setiap slot memiliki id, order mulai dari 1, x, y, w, h, rotate dan radius. Slot pertama menyimpan satu objek recognition untuk frameType, aspectRatio, photoCount dan detectionMode. API menghitung ulang jumlah dari slot valid. Draf tanpa lubang memakai array kosong dan bentuk dari dimensi. Tidak ada migrasi. Data lama memakai dimensi dan urutan yang tersedia tanpa memindai PNG saat galeri dibuka. Slot rusak disaring saat dibaca. Frame tanpa slot valid tidak ditampilkan di galeri. Pembaruan status tanpa perubahan geometri tidak mengganti slots_json.

## Pengujian aktual

- Lint, TypeScript dan build Cloudflare berhasil. Vitest 198 lulus dari 26 berkas. Termasuk 1–6 serta 8 lubang, grid, ukuran berbeda, sudut membulat, rasio standar dan custom, ornamen, area tepi, gambar opak, data lama dan publikasi lokal.
- Playwright Chromium di server pengembangan 16 lulus. Cakupan mencakup kamera virtual, galeri solo dan berdua, filter serta hasil unduhan. Dua foto merah dan biru mengikuti urutan yang dibalik pada uji PNG 300 × 200.
- Worker Cloudflare lokal 11 lulus, 1 dilewati karena kredensial login admin tidak tersedia. Sebagian tes juga dijalankan pada server pengembangan. Pemeriksaan lebar 360, 390, 768 dan 1280 piksel.
- Uji Chromium terpisah dengan komponen admin dan API simulasi mendeteksi Portrait 1200 × 1800 dengan 6 slot melalui Worker. Tambah, reset, deteksi ulang, pindah urutan, duplikasi, hapus dan ubah kategori menjadi Custom berhasil menghasilkan payload manual.

## Keterbatasan

Ornamen besar yang mirip lubang bisa ikut terpilih. Lubang yang tersambung dapat menyatu. Foto sangat kecil bisa memerlukan penurunan ambang atau penyesuaian manual. Perangkat tanpa Worker bisa terasa lambat untuk PNG besar. Pengujian belum mencakup login dan penulisan ke Supabase produksi, kamera fisik atau Safari. Tidak ada deploy dalam tugas ini.

## File yang berubah

- `docs/FRAME-RECOGNITION.md`
- `docs/REVIEW-NOTES.md`
- `docs/TASKS.md`
- `src/app/admin/page.tsx`
- `src/app/admin/templates/[id]/page.tsx`
- `src/app/api/admin/templates/[id]/route.ts`
- `src/app/api/admin/templates/route.ts`
- `src/app/api/templates/route.ts`
- `src/app/globals.css`
- `src/features/admin/auto-detect.ts`
- `src/features/admin/recognition.worker.ts`
- `src/features/admin/recognize.ts`
- `src/features/booth/ChooseScreen.tsx`
- `src/features/templates/recognition.ts`
- `src/features/templates/schema.ts`
- `src/lib/copy.ts`
- `src/lib/csp.ts`
- `src/lib/png.ts`
- `src/lib/templates-repo.ts`
- `tests/e2e/frame-picker.spec.ts`
- `tests/e2e/recognition.spec.ts`
- `tests/unit/auto-detect.test.ts`
- `tests/unit/recognition.test.ts`
- `tests/unit/templates-repo.test.ts`
