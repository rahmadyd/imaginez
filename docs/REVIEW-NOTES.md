# Review Notes — Anti-Slop Audit

Catatan audit dan verifikasi visual untuk setiap layar dan komponen UI sesuai aturan `AI-SLOP.md`.

## Halaman Uji Token & Tipografi (T0.2) — 2026-11-16
- Konsep: Lembar spesimen cetak bilik analog untuk memverifikasi palet warna kertas-tinta-merah dan ketiga font tipografi fisik.
- Lolos: swap / squint / palette / font / copy / ritme / konkret / state
  - **swap:** Lolos. Karakter visual khas kertas fisik, tinta tebal, bayangan offset 4px, tidak generik seperti SaaS.
  - **squint:** Lolos. Hirarki visual tegas: judul utama Fraunces sangat kontras, diikuti blok spesimen dan tombol CTA merah.
  - **palette:** Lolos. Audit regex `grep -rE "(indigo|violet|purple|slate|zinc|gray|neutral)-[0-9]"` dan hex di `src/` menghasilkan 0 temuan. Hanya token resmi (`--paper`, `--paper-2`, `--ink`, `--ink-2`, `--booth-red`, `--curtain`, `--flash`).
  - **font:** Lolos. Hanya memuat Fraunces (display), Archivo (body), dan IBM Plex Mono (mono) via `next/font`.
  - **copy:** Lolos. Bebas jargon pemasaran atau kata terlarang (tidak ada "unleash", "seamless", "selamat datang", dll).
  - **ritme:** Lolos. Terdapat variasi skala jarak (`gap-8`, `gap-4`, `gap-3`, `gap-2`) serta penempatan nomor seri asimetris di header.
  - **konkret:** Lolos. Semua elemen visual merepresentasikan instrumen cetak analog fisik: nomor seri stempel, pemisah garis putus-putus/perforasi, bayangan offset tanpa blur.
  - **state:** Lolos. Menampilkan spesimen tombol dengan state aktif dan tekan (`translate 2px` + penyusutan bayangan).
- Catatan atau perbaikan: Palet Tailwind default telah di-reset pada `@theme` (`--color-*: initial`) dan dipetakan penuh ke token desain.

## S0/S3/S4 + Editor Admin — progres (2026-11-16)
- **Konsep:** Tirai panggung & bilik foto analog (1920s theatre/cabaret) dengan frame template di atas foto; panel admin Backstage Box Office.
- **Gerak (T5.1 parsial):** tirai buka (S0) dan tirai samping capture (S3) `motion-reduce:transition-none`; countdown pop `--ease-snap` + strip preview “tercetak” (`anim-strip-print` 900ms) dengan fallback `prefers-reduced-motion: reduce` → fade 150ms (`src/app/globals.css`, `src/app/page.tsx`, `src/app/booth/page.tsx`). Tombol: transisi + `active:translate-y` (reduce-safe) di `Button`. Flash capture tetap singkat.
- **Compositor:** render `background → foto per slot → overlay` utuh (tanpa auto-punch) agar lubang manual/transparan overlay menampakkan foto; bleed slot dinonaktifkan agar tidak menimpa frame (`src/features/compositor/render.ts`, tes `tests/unit/compositor.test.ts`).
- **Editor admin:** bounding box slot high-contrast (border/outline/label/handle), kontrol bleed & radius, deteksi otomatis, “Lihat tanpa foto” (checkerboard), preview dummy, simpan `slots/bleed/radius`; tanpa fitur lubang/hapus-lubang otomatis (frame dibolongi manual) (`src/app/admin/templates/[id]/page.tsx`).
- **Verifikasi:** `pnpm lint`, `pnpm typecheck`, `pnpm test -- --run` lulus (16 file, 116 tes). Screenshot mobile 390px/desktop 1280px & audit anti-slop menyeluruh per layar (T5.5), suara/haptic (T5.2), a11y audit (T5.3), matriks perangkat (T5.6), dan verifikasi privasi produksi (T6.3) belum dilakukan/dibuktikan di sini.

## Dashboard Admin — state kosong tanpa angka karangan — 2026-11-18
- **Konsep:** "Backstage Box Office" menampilkan kotak kosong yang jujur — seperti box office sebelum pertunjukan dimulai: angka nol, tanpa aktivitas, bukan angka pemanis yang dikarang.
- **Lolos:** swap / squint / palette / font / copy / ritme / konkret / state
  - **swap:** Lolos. Kartu bersudut siku bergaris tembaga + angka mono; bukan tampilan dashboard SaaS generik.
  - **squint:** Lolos. Hierarki: judul "Backstage Box Office" → 4 KPI → tren + template/lokasi → studio + frame manager → activity.
  - **palette:** Lolos. Audit `grep -rE "(indigo|violet|purple|slate|zinc|gray|neutral)-[0-9]"` di `src/` → 0 temuan. Hex di luar token hanya di `src/app/page.tsx` (gradasi curtain lama, bukan perubahan ini).
  - **font:** Lolos. Tiga keluarga saja: Playfair Display (display), Plus Jakarta Sans (body), IBM Plex Mono (mono).
  - **copy:** Lolos. Teks state kosong konkret ("Belum ada data", "Belum ada aktivitas. Pencatatan otomatis berjalan setelah migrasi booth_events diterapkan."), tanpa jargon pemasaran atau placeholder.
  - **ritme:** Lolos. Skala jarak bervariasi (`gap-4`, `gap-3`, `gap-2`), header asimetris: stempel "BACKSTAGE" kiri, rentang tanggal + tombol kanan.
  - **konkret:** Lolos. Elemen dekoratif meniru fisik: stempel tiket, garis perforasi pemisah bagian, angka seri mono.
  - **state:** Lolos. Empty state dirancang (nol + pesan + badge tren disembunyikan), bukan spinner atau teks polos.
- **Catatan atau perbaikan:** Angka dashboard kini hanya berasal dari tabel `booth_events` (client tracking via `/api/track`); generator data dummy `getFallbackAnalytics` dihapus. Verifikasi production: KPI 0/0/0/–, kurva tren rata di 0, tabel aktivitas kosong, template milik admin tetap tampil dengan 0 uses. Screenshot: desktop 1280 px & mobile 390 px (dashboard admin, 2026-11-18).

## Kamera - siklus hidup stream (2026-11-18)
- **Konsep:** Stream kamera hanya hidup saat proses mengambil foto; di halaman hasil (Act III) dan penutup (Act IV) kamera wajib mati, sehingga indikator kamera tidak menyala dan halaman hasil tidak memegang sumber gambar.
- **Perubahan:** `src/app/booth/page.tsx` menghentikan stream saat fase `reviewing`/`done`; `src/features/camera/useCamera.ts` menambah `setVideoElement` (callback ref) agar `<video>` yang baru ter-mount tetap menerima stream yang sudah terbuka (preview hitam sebelumnya karena `<video>` mount setelah `getUserMedia` selesai).
- **Lolos:** swap / squint / palette / font / copy / ritme / konkret / state
  - **swap:** Lolos. Tidak ada elemen UI baru; perilaku kamera yang hilang, bukan tambahan visual.
  - **squint:** Lolos. Fokus tetap pada strip hasil, tombol aksi tetap hierarkis.
  - **palette:** Lolos. Tidak ada warna/komponen baru.
  - **font:** Lolos. Tidak ada perubahan tipografi.
  - **copy:** Lolos. Copy lama dipertahankan; tidak ada teks baru.
  - **ritme:** Lolos. Layout halaman hasil tidak berubah.
  - **konkret:** Lolos. Kamera benar-benar berhenti (indikator hardware padam), bukan sekadar disembunyikan.
  - **state:** Lolos. State reviewing/done tampil utuh dengan strip, retake, unduh, dan selesai.
- **Catatan atau perbaikan:** `tests/e2e/privacy.spec.ts` kini merekam `getUserMedia` dan memastikan 0 track video `live` di halaman hasil (desktop 1280 px & mobile 390 px, 2026-11-18). Preview kamera juga ikut diperbaiki (stream tidak lagi hilang saat `<video>` mount belakangan), dan alur unduh template seed kembali terverifikasi end-to-end.

## Kamera - auto-start preview tanpa layar hitam (2026-11-18)
- **Konsep:** Layar kamera harus langsung hidup: begitu viewfinder terbuka, preview video sudah memutar - tanpa layar hitam dan tanpa perlu menyentuh tombol ganti kamera.
- **Perubahan:** `useCamera` memasang stream ke elemen `<video>` lewat callback ref `setVideoElement` (stream bisa sudah terbuka sebelum `<video>` mount), memutar ulang preview bila elemen ter-pause, dan menolak `start()` paralel agar tidak ada dua stream bertumpuk. `CaptureScreen` menyalakan kamera otomatis saat status `idle`; `stop()` menutup stream yang tiba terlambat.
- **Lolos:** swap / squint / palette / font / copy / ritme / konkret / state
  - **swap:** Lolos. Tidak ada elemen UI baru; yang hilang adalah layar hitam dan kebutuhan klik tombol kamera.
  - **squint:** Lolos. Fokus langsung ke viewfinder berisi video live.
  - **palette:** Lolos. Tidak ada warna/komponen baru.
  - **font:** Lolos. Tidak ada perubahan tipografi.
  - **copy:** Lolos. Copy lama dipertahankan; tidak ada teks baru.
  - **ritme:** Lolos. Layout viewfinder tidak berubah.
  - **konkret:** Lolos. Kamera benar-benar merekam dan menampilkan frame, bukan placeholder.
  - **state:** Lolos. Preview aktif, status kamera, dan galeri fallback tetap konsisten.
- **Catatan atau perbaikan:** `tests/unit/camera.test.ts` menambah 4 tes (stream yang mount belakangan, `start()` paralel, stream telat datang, tidak ada stream lama yang hidup setelah ganti kamera); `tests/e2e/privacy.spec.ts` memastikan preview `srcObject` terpasang, tidak ter-pause, dan `readyState >= 2` begitu layar kamera terbuka.

## Kamera - auto-mirror dan hasil jepretan mengikuti tampilan (2026-11-18)
- **Konsep:** Selfie dan webcam tampil seperti cermin (seperti yang dilihat user), dan foto yang masuk ke strip terlihat persis sama dengan preview saat jepret ditekan.
- **Perubahan:** `useCamera` mengekspos `mirrored` (sumber tunggal): kamera depan HP dan webcam PC otomatis cermin, kamera belakang HP otomatis tidak, desktop memakai toggle "Cermin preview" (default aktif). `captureFrame` menerima opsi `{ mirror }` dan mencerminkan frame secara horizontal; `CaptureScreen` mengunci nilai mirror saat tombol jepret ditekan lalu meneruskannya ke `onCapture`.
- **Lolos:** swap / squint / palette / font / copy / ritme / konkret / state
  - **swap:** Lolos. Tidak ada elemen UI baru; perilaku preview yang jadi apa adanya.
  - **squint:** Lolos. Preview tetap menjadi fokus; tidak ada kontrol tambahan yang memenuhi layar.
  - **palette:** Lolos. Tidak ada warna/komponen baru.
  - **font:** Lolos. Tidak ada perubahan tipografi.
  - **copy:** Lolos. Copy lama ("Cermin preview") dipakai apa adanya.
  - **ritme:** Lolos. Layout viewfinder tidak berubah.
  - **konkret:** Lolos. Hasil jepretan identik dengan yang tampil di layar, bukan-behavior berbeda.
  - **state:** Lolos. Preview, hasil strip, dan tombol toggle selalu sinkron.
- **Catatan atau perbaikan:** `tests/unit/camera.test.ts` (3 tes aturan mirror), `tests/unit/capture.test.ts` (2 tes flip canvas), `tests/e2e/camera.spec.ts` (2 tes: mirror otomatis webcam + toggle manual, keduanya membuktikan canvas capture memakai `scale(-1, 1)` saat preview cermin dan tidak saat preview normal).

## Viewfinder - rasio slot dan area crop identik (2026-11-18)
- **Konsep:** Kotak preview adalah "jendela" yang jujur: rasio dan area yang terlihat persis sama dengan foto yang akan masuk ke slot, di HP portrait maupun PC landscape.
- **Perubahan:** `aspect-ratio` dipindah ke elemen yang langsung membungkus `<video>` (bingkai dekoratif keluar dari area preview) dan viewfinder dibatasi `52vh` agar slot portrait tidak membuat tombol jepret terdorong keluar layar. `coverCropRect(sourceW, sourceH, targetAspect)` menjadi fungsi murni yang dipakai capture, padanan `object-fit: cover` + `object-position: center` milik preview. Rasio preview diambil dari slot yang akan diisi (slot kosong pertama), bukan slot sembarang.
- **Lolos:** swap / squint / palette / font / copy / ritme / konkret / state
  - **swap:** Lolos. Tidak ada elemen UI baru; hanya koreksi proporsi dan area.
  - **squint:** Lolos. Preview tetap menjadi fokus dan tanda crop tetap menempel di sudut area video.
  - **palette:** Lolos. Tidak ada warna/komponen baru.
  - **font:** Lolos. Tidak ada perubahan tipografi.
  - **copy:** Lolos. Copy lama dipertahankan; tidak ada teks baru.
  - **ritme:** Lolos. Margin dan jarak tetap; hanya ukuran viewfinder yang mengikuti rasio slot.
  - **konkret:** Lolos. Crop center proporsional, bukan pemotongan asal potong.
  - **state:** Lolos. Preview, countdown, dan flash tetap berada di area yang sama.
- **Catatan atau perbaikan:** `tests/unit/capture.test.ts` menambah 5 tes `coverCropRect` (landscape/portrait, target landscape/portrait, rasio dan titik tengah); `tests/e2e/camera.spec.ts` membuktikan rasio preview = rasio slot template dan crop canvas identik dengan area yang terlihat (HP 390 px & PC 1280 px, slot portrait 500x800 diuji manual dengan viewfinder 268x429 tanpa tombol terpotong, 2026-11-18).

## Galeri - isi slot tanpa menyalakan kamera (2026-11-19)
- **Konsep:** User yang tidak mau memakai kamera tetap bisa punya strip: foto dari galeri masuk ke slot satu per satu di layar "Fill the Frames", dan kamera tetap gelap sampai user sendiri yang menekan "Use the camera instead".
- **Perubahan:** State machine sesi punya fase baru `filling` dengan mode `gallery` (`START_GALLERY`). Layar izin membuka pemilih file asli (bukan tombol palsu), file dibaca lokal menjadi `ImageBitmap` lalu langsung masuk ke slot kosong berikutnya. Layar "Fill the Frames" menampilkan strip yang terisi bertahap, progres "N of M frames filled", tombol tambah foto, tombol alih ke kamera, dan "Leave the Stage". Retake pada hasil galeri kembali ke layar pengisian slot.
- **Lolos:** swap / squint / palette / font / copy / ritme / konkret / state
  - **swap:** Lolos. Layar baru memakai komponen panggung yang sudah ada (bingkai, filigree, MarqueeStrip, tipografi display/body/mono).
  - **squint:** Lolos. Fokus ke strip yang sedang terisi; progres hanya satu baris di bawah bingkai.
  - **palette:** Lolos. Tidak ada warna/komponen baru, hanya token yang sudah dipakai.
  - **font:** Lolos. Tidak ada perubahan tipografi.
  - **copy:** Lolos. Teks baru dikumpulkan di `copy.s3g` ("Fill the Frames", "N of M frames filled", "Add portrait from gallery", "Use the camera instead", "Leave the Stage").
  - **ritme:** Lolos. Jarak mengikuti pola layar izin dan review (bingkai luar, isi, baris bawah).
  - **konkret:** Lolos. Foto asli user masuk strip sesuai slot, bukan placeholder.
  - **state:** Lolos. Fase `filling` punya state sibuk (reading/error), progres terisi, dan jalur retake kembali ke pengisian.
- **Catatan atau perbaikan:** `tests/unit/session-machine.test.ts` menambah 5 tes (transisi galeri, retake ke `filling`, alih ke kamera, transisi ilegal); `tests/e2e/gallery.spec.ts` membuktikan alur galeri sampai review dengan **0 panggilan `getUserMedia`** (2026-11-19).
  - **Verifikasi produksi (2026-11-19, versi `3f508087`):** alur galeri pada template 8 slot di `https://imaginez.rahmadhidayad100.workers.dev` — progres "1 of 8 frames filled", 0 panggilan `getUserMedia` sebelum dan sesudah review, screenshot `docs/screenshots/t39-gallery-fill-mobile-390px.png` dan `docs/screenshots/t39-gallery-review-mobile-390px.png`.

## S1 - kartu template seragam dan label jumlah slot (2026-11-19)
- **Konsep:** Galeri template jadi "vitrine" dengan kotak kaca yang sama besar untuk setiap frame, apa pun rasionya, dan label yang jujur menyebut jumlah slot.
- **Perubahan:** Area preview tiap kartu memakai rasio tetap `aspect-[3/4]` dengan latar gelap halus (`bg-paper`), gambar template di dalamnya `object-contain` + `w-full h-full` sehingga semua kartu satu baris sama tinggi. Padding bawah kartu (`pb-7`) menyisakan zona aman di bawah teks judul/jumlah slot sehingga ornamen sudut bawah tidak pernah menabrak teks (ornamen sudah `pointer-events-none`). Label jumlah foto berubah dari "portraits" menjadi "slots" (kartu pilihan template, filter jumlah, dan footer review) karena bentuk lubang foto tidak selalu portrait.
- **Lolos:** swap / squint / palette / font / copy / ritme / konkret / state
  - **swap:** Lolos. Struktur DOM kartu sama; hanya rasio kotak preview dan padding bawah yang berubah.
  - **squint:** Lolos. Judul template dan jumlah slot tetap paling terbaca di bawah preview.
  - **palette:** Lolos. Hanya token yang sudah ada (`bg-paper`, `bg-paper-2`, `border-brass/30`).
  - **font:** Lolos. Tidak ada perubahan tipografi.
  - **copy:** Lolos. Penamaan baru dikumpulkan di `copy.s1.photoCount`/`copy.s1.slotFilter` dan `copy.s4.slots`.
  - **ritme:** Lolos. Jarak antar kartu tetap `gap-3`; area gambar kini setinggi untuk semua rasio template.
  - **konkret:** Lolos. Preview template asli (PNG overlay) tetap tampil, bukan placeholder.
  - **state:** Lolos. Filter jumlah slot, status terpilih (border emas), dan skeleton loading ikut memakai rasio baru.
- **Catatan atau perbaikan:** skeleton loading diganti ke `aspect-[3/4]` agar sama dengan kartu; selector e2e kartu template berubah dari `hasText: /portrait/` ke `button:has(img)` karena label sudah tidak memuat kata "portrait"; ukuran kartu terukur identik (173×288 px di 390 px, 179×295 px di 1280 px) untuk template strip 1:3 dan grid 2:3.

## Admin - posisi layer foto di editor template (2026-11-19)
- **Konsep:** Admin punya satu sakelar(layer) yang jujur: PNG berlubang memakai foto di belakang frame, template solid tanpa lubang memakai foto di depan frame, dan apa yang dilihat di editor persis sama dengan hasil user.
- **Perubahan:** Field template baru `photoPosition` (`behind` default, `front` opsional) dengan kolom DB `photo_position`. Panel editor mendapat dropdown "POSISI FOTO" (Di Belakang Frame / Di Depan Frame) di bawah BLEED, mengikuti gaya input NAMA/BACKGROUND. Preview editor menggambar dummy foto sebelum atau sesudah gambar template sesuai mode (dummy mengikuti X/Y/W/H, ROTATE, dan RADIUS, `pointer-events-none` supaya bounding box tetap bisa diklik). Compositor memakai urutan layer yang sama: `behind` = foto → overlay, `front` = overlay → foto.
- **Lolos:** swap / squint / palette / font / copy / ritme / konkret / state
  - **swap:** Lolos. Dropdown memakai komponen select yang sudah ada di halaman lain; tidak ada kontrol baru yang asing.
  - **squint:** Lolos. Panel kanan tetap padat; dropdown menyatu dengan baris input lain.
  - **palette:** Lolos. Tidak ada warna/komponen baru, hanya token yang sudah dipakai.
  - **font:** Lolos. Mengikuti `font-body text-sm` milik input NAMA/BACKGROUND.
  - **copy:** Lolos. Label "POSISI FOTO" dan dua opsi memakai bahasa yang sama dengan panel editor lain.
  - **ritme:** Lolos. Jarak label-input sama dengan baris lain di panel.
  - **konkret:** Lolos. Layer benar-benar berubah di canvas preview dan di hasil unduhan user, bukan hanya label.
  - **state:** Lolos. Nilai default "behind" untuk template lama, tersimpan saat SIMPAN, dan kembali terbaca saat editor dibuka lagi.
- **Catatan atau perbaikan:** `tests/unit/compositor.test.ts` menambah 3 tes urutan layer; `tests/unit/template.test.ts` menambah 3 tes default/enum; `tests/unit/templates-repo.test.ts` menambah tes persistensi. Verifikasi lokal (2026-11-19): urutan children canvas di editor berubah dari "6 dummy → overlay" menjadi "overlay → 6 dummy" saat mode diganti, bounding box slot tetap selectable, dan nilai `photoPosition: "front"` tersimpan lalu terbaca ulang lewat API admin.

## S4 - hapus stroke emas hasil unduhan + tombol Print (2026-12-09)
- **Konsep:** Strip hasil adalah cetakan fisik apa adanya: bingkai emas hanya dekorasi layar (jangan ikut terunduh), dan user bisa mencetaknya langsung seperti tiket yang keluar dari bilik.
- **Perubahan:** `renderStrip` tidak lagi menggambar `strokeRect` emas di tepi canvas sehingga file PNG/JPG bersih dari garis yang tidak diminta. Layar hasil (Act III) menambah tombol "Print" yang mengekspor canvas sesi ke blob PNG, menampilkannya lewat portal `#print-strip`, lalu memanggil `window.print()`; objek URL dicabut lewat `cleanupPrint()` setelah dialog cetak ditutup atau komponen dilepas.
- **Lolos:** swap / squint / palette / font / copy / ritme / konkret / state
  - **swap:** Lolos. Tidak ada komponen baru; tombol Print memakai `Button` secondary yang sudah ada.
  - **squint:** Lolos. Fokus tetap pada strip; Print satu baris penuh di bawah aksi unduh.
  - **palette:** Lolos. Tidak ada warna baru; CSS print memakai kertas putih karena media cetak.
  - **font:** Lolos. Tidak ada perubahan tipografi.
  - **copy:** Lolos. Label baru "Print" dikumpulkan di `copy.s4.print`.
  - **ritme:** Lolos. Tombol Print dan Ulang semua ditumpuk penuh, konsisten dengan aksi bawah layar.
  - **konkret:** Lolos. Print benar-benar membuka dialog cetak berisi strip, bukan tombol dekoratif.
  - **state:** Lolos. Tombol nonaktif saat canvas belum siap atau sedang menyiapkan blob; URL dibersihkan setelah cetak.
- **Catatan atau perbaikan:** `pnpm lint`, `pnpm typecheck`, `pnpm test` lulus (18 file, 165 tes). Uji cetak manual: Print memunculkan pratinjau berisi hanya strip pada latar putih, halaman aplikasi tidak ikut tercetak.

## Hasil cetak dan QR — 2026-12-18
- Konsep: strip turun bertahap dari celah kuningan pada tiket bilik analog.
- Review 390 dan 1280 piksel dengan strip sintetis: bingkai, kontras, ritme dan tombol terbaca. Celah menggunakan token kertas dan kuningan. Gerak hanya pada hasil akhir. Mode reduced motion menampilkan hasil langsung.
- Playwright memeriksa tidak ada unggahan sebelum tombol QR Share ditekan dan tampilan QR dengan respons simulasi. Screenshot lokal tersedia di test-results/strip-390.png dan strip-1280.png setelah tes galeri. Font dev memakai fallback saat unduhan diblokir.

## Kamera laptop
- Konsep: jendela kamera memenuhi panggung di antara tirai dengan kontrol satu baris di bawahnya.
- Cek 390 dan 1280 px memakai kamera sintetis. Bingkai kuningan dan tipografi tetap, rana terlihat, rasio dan crop sesuai slot. Bukti di test-results/camera-390.png dan camera-1280.png.

## LDR — 2026-12-20

- Konsep: satu panggung berpijar dengan dua peserta dan panel pengaturan di sisi panggung atau di bawahnya pada ponsel.
- Tinjauan 390 dan 1280 px dengan kamera sintetis. Kontrol yang awalnya berimpitan sudah dipisah. Garis kuningan dan lampu mengikuti bilik solo, label kontrol dan nilai skala terbaca. Pratinjau dan tombol siap tampil sebelum pengaturan pada layar kecil.
- Playwright menguji dua peserta, dua jepretan, pilihan latar, kemandirian ukuran serta kesamaan PNG. Bukti lokal dibuat di test-results dengan nama mode dan lebar layar. Kamera sintetis tidak mewakili akurasi potongan rambut atau kondisi cahaya manusia sungguhan.

## Pilihan mode dan bilik LDR — 2026-12-20

- Konsep: setelah tirai terbuka, pengunjung memilih tiket satu atau dua orang dan masuk ke panggung yang sama.
- Swap, squint, palet, font, copy, ritme dan bentuk fisik ditinjau pada 390 dan 1280 px. Ilustrasi cetakan tunggal dan ganda, lampu panggung, tirai, aksen kuningan dan tombol merah menjaga hierarki visual. Pada HP tiket menjadi dua baris mendatar.
- Keadaan menunggu, izin tamu dan hasil tetap memakai bilik yang sama. Pengaturan posisi dan latar bergantian agar tombol Siap foto tetap terlihat. Pengujian Chromium dua perangkat memakai kamera sintetis dan slot mendatar serta tegak. Pemeriksaan tanpa gulir juga mencakup kontrol posisi pada 360×640 dan 844×390.
- Bukti lokal di test-results/mode-390.png, mode-1280.png, Together390.png, Together1280.png dan gambar Side by Side. Menu unggah latar sekarang memakai label Indonesia.

## Galeri strip — 2026-12-20

- Konsep: etalase cetakan bilik analog dengan contoh siluet di setiap slot dan pilihan yang ditandai seperti tiket.
- Swap, squint, palet, font, copy, ritme, konkret, state. Tirai dan deret lampu membingkai cetakan, nama mono dipisahkan garis perforasi. Garis terang dan centang merah membedakan pilihan. Pada lebar 390 px dua kolom, pada 1280 px tiga kolom. Total dan filter tetap satu kelompok. Tombol di bawah menampilkan nama pilihan di sebelahnya.
- Dropdown mengikuti tema pada browser dengan dukungan base-select. Browser lain mempertahankan menu sistem. Pengujian Chromium memakai template uji untuk 3 dan 6 foto, termasuk pilihan tersembunyi, kondisi kosong, gagal, coba lagi, batal dan konfirmasi LDR.
- Screenshot lokal di test-results/frames-390.png, frames-1280.png dan frames-filter.png.

## Dashboard admin - 2026-12-20

- Konsep: Meja kerja studio dengan menu tetap agar operator bisa berpindah bagian dari posisi mana pun.
- Lolos: swap / squint / palette / font / copy / ritme / konkret / state.
- Tinjauan Chromium dengan data simulasi 21 frame di 1280 x 720 dan 390 x 844. Lima menu tetap terjangkau tanpa gulir horizontal. Ringkasan dan daftar lima frame muat di laptop. Di HP, daftar panjang bergulir di atas navigasi bawah. Nomor urut memungkinkan pemindahan lintas halaman tanpa menyeret.
- Periksa menu Frame, buka halaman kedua, cari Senja dan pilih status Tersembunyi. Hasil simulasi menyusut dari tiga menjadi satu. Sesi admin asli dan perubahan data produksi tidak diuji.

## Tombol bilik dan admin - 2026-12-20

- Konsep: Tombol merah menandai aksi utama dan pilihan aktif, garis kuningan membingkai aksi pendamping, dan tautan bergaris bawah menandai navigasi ringan.
- Lolos: swap / squint / palette / font / copy / ritme / konkret / state.
- Tinjauan Chromium 390 x 844 dan 1280 x 720 pada kamera, pemilihan strip, mode, LDR dan login. Rana tetap bulat. Tombol utama setinggi minimal 48 px, aksi ringkas minimal 44 px. Tes Tab dan Enter memeriksa fokus, tinggi, kesejajaran dan status pilihan LDR.
- Tes kamera lolos saat diulang tersendiri. Kedua mode LDR mengalami timeout saat penyambungan di server pengembangan dan lulus di Worker lokal. Login admin asli dilewati karena kredensial tidak tersedia.

## Pilihan foto berdua dan hasil strip - 2026-12-20

- Konsep: Dua ilustrasi pasangan membuka galeri strip yang sama, lalu tiket hasil keluar dari printer dengan kontrol di sampingnya pada layar lebar.
- Lolos: swap / squint / palette / font / copy / ritme / konkret / state.
- Chromium 390 x 844 dan 1280 x 720. Pilihan gaya disusun vertikal di HP dan berdampingan di laptop. Tab dan Enter memilih gaya. Tamu membuka persetujuan tanpa perlu memilih ulang. Tombol Perbesar strip menampilkan detail, Lihat strip utuh mengembalikan skala awal.
- Tes dua browser dengan kamera simulasi membandingkan unduhan kedua peserta untuk Side by Side dan Together. Sesi baru menggantikan pengulangan per slot khusus foto berdua karena sambungan sudah berakhir. QR hanya aktif atas tindakan pengguna.

## Printer hasil foto - 2026-12-20

- Konsep: Printer merah anggur berlis kuningan mengeluarkan strip dari celah di bawah logo imaginez.
- Lolos: swap / squint / palette / font / copy / ritme / konkret / state.
- Referensi DNP DS620A (https://dnpphoto.com/Portals/0/Resources/DNP_DS620A.pdf) mencantumkan dua strip 2 x 6 inci per lembar 4 x 6 inci. Rasio dan piksel hasil tetap ditentukan oleh template. Ilustrasi SVG hanya menghiasi layar.
- Chromium 390 dan 1280 px dengan foto simulasi. Tinjau strip-390.png dan strip-1280.png. Tes memeriksa posisi kertas di celah printer, animasi dan reduced motion. Tombol pembesaran dihapus, unduhan menjadi aksi pertama.

## Hasil solo dan berdua - 2026-12-20

- Konsep: Satu printer dan satu susunan kontrol untuk semua sesi, dengan opsi pengulangan sesuai jenis sesi.
- Lolos: swap / squint / palette / font / copy / ritme / konkret / state.
- Bandingkan tangkapan Chromium strip-390.png dan review-390.png. Nomor serta tanggal tampil tanpa jenis sesi. Foto ulang membuka pilihan per foto atau semua pada solo, dan penjelasan undangan baru untuk berdua. Selesai & hapus membersihkan sesi berdua dan menampilkan DoneScreen seperti solo. Tes memakai kamera dan frame simulasi.

## Bahasa photobooth - 2026-12-21

- Konsep: Ornamen dan printer membawa suasana vintage, sedangkan teks menyebut pilihan dan tindakan pengguna secara langsung.
- Lolos: swap / squint / palette / font / copy / ritme / konkret / state.
- Chromium 390 dan 1280 px dengan frame contoh. Pilih frame, Semua frame, Hasil fotomu dan Unduh foto terbaca utuh. Penanda babak dihapus dari kamera, galeri dan hasil. Uji alur solo, foto berdua, pesan kosong, unduh dan selesai. ID teknis serta aset lama tetap berlaku.

## Alur photobooth dan cetak - 2026-12-21

- Konsep: Ruang desktop untuk melihat foto sambil mengatur kamera, dengan satu keputusan di tiap langkah dan pratinjau kertas sebelum mencetak.
- Lolos: swap / squint / palette / font / copy / ritme / konkret / state.
- Chromium 390 x 844 dan 1366 x 768 untuk beranda, mode, galeri frame, dialog, privasi dan login. Admin tanpa sesi kembali ke login. Kartu persetujuan dan undangan memakai dua kolom di PC, satu di HP. Kembali tetap mempertahankan frame. Saat memilih foto dari galeri, tombol tambah foto muat di layar PC.
- Uji kamera simulasi pada dua browser untuk manual/manual, otomatis/otomatis dan dua kombinasi campuran. Cek layar 360 x 640, 844 x 390, 390 x 844 dan 1280 x 720. Kamera pengganti diuji dengan stream tiruan, termasuk penolakan dan pelepasan perangkat.
- Pratinjau lokal dan cetak memakai gambar utuh tanpa kontrol. Uji ukuran satu halaman Chromium 288 x 432 pt dan 144 x 432 pt. Printer fisik dan pemotong kertas belum diuji. QR simulasi diuji setelah menutup dialog cetak dengan menunggu respons unggahan dan tautan secara terpisah.

## Imagine Z di beranda - 2026-12-21

- Konsep: Huruf krem melengkung seperti papan sirkus vintage, dengan satu aksen wajik kecil pada titik i.
- Lolos: swap / squint / palette / font / copy / ritme / konkret / state.
- Chromium pada 320 x 640, 390 x 844 dan 1280 x 720. Judul satu baris, tanpa luapan horizontal atau vertikal, heading IMAGINE Z terdeteksi. Lettering SVG hanya di beranda, tanpa font eksternal tambahan atau gerak baru. Bukti lokal di test-results/wordmark-390.png dan wordmark-1280.png.

## Imagine Z dan foto berikutnya - 2026-12-21

- Konsep: Logo yang sama dari pintu masuk hingga printer, dengan dua pilihan berdampingan untuk foto ulang atau ganti frame.
- Lolos: swap / squint / palette / font / copy / ritme / konkret / state.
- Chromium 390 dan 1280 px. Periksa frames-390.png, strip-1280.png, review-390.png dan review-1280.png. SVG muncul pada plakat printer tanpa menambah cetakan ke berkas foto.
- Dua browser dengan kamera simulasi menyelesaikan putaran kedua dari pengusul berbeda di Side by Side dan Together. Periksa satu pembuatan undangan, penolakan, pergantian jumlah foto, unduhan dan akses hasil lokal sesudah pasangan keluar. Kamera berhenti saat review. Tindakan ini menggantikan alur lama yang meminta tautan baru.

## Pilihan setelah ganti frame - 2026-12-21

- Konsep: Pilih desain dahulu, lalu tentukan apakah memakai foto yang ada atau mengajak pasangan foto lagi.
- Lolos: swap / squint / palette / font / copy / ritme / konkret / state.
- Uji dua browser Chromium mode Together dan Side by Side. Perubahan desain di satu perangkat menghasilkan unduhan dengan nama frame baru sementara unduhan pasangan tetap memakai frame awal. Jumlah slot berbeda hanya menawarkan jepretan baru. Setelah penolakan, peserta dapat mengajak lagi hingga sesi foto kedua selesai dengan satu undangan.

## Galeri Foto Berdua — 2026-12-21
- Konsep layar ini adalah meja pilih foto pribadi sebelum foto masuk ke bilik bersama.
- Lolos swap / squint / palette / font / copy / ritme / konkret / state.
- Dialog menggunakan bingkai, tipografi, dan tombol bilik. Pilihan sumber terlihat sebelum persetujuan. Tombol Pilih foto berganti menjadi Siap foto setelah konfirmasi.
- Tangkapan layar editor Side by Side dan Together di test-results/duo-editor-*.png pada lebar 390 dan 1280 piksel. Area editor dapat digulir pada layar pendek.

## Pengenalan frame — 2026-12-22

- Konsep layar ini adalah memeriksa lubang bernomor di editor bilik yang sama dan menyaring cetakan dari dua dropdown yang serasi.
- Lolos swap / squint / palette / font / copy / ritme / konkret / state pada galeri. Dropdown berjajar di desktop dan tablet, bertumpuk pada ponsel sempit.
- Tangkapan lokal test-results/frames-390.png dan test-results/frames-1280.png. Editor diuji terpisah di Chromium dengan data simulasi.

## Galeri berdasarkan bentuk — 2026-12-24
- Konsep layar ini adalah koleksi cetakan per bentuk yang bisa langsung dipilih dengan filter jumlah foto.
- Tampilan diperiksa pada lebar 390 dan 1280 piksel. Kartu dan tombol lanjut memakai desain bilik yang sama. Judul kelompok, jumlah desain dan garis pemisah membedakan koleksi.
- Delapan tes browser pada Worker lokal lulus, termasuk perluas, ringkas, filter dan reset pada solo, Side by Side dan Together.

## Filter bentuk pada galeri lengkap — 2026-12-24
- Pengunjung melihat seluruh koleksi atau memilih satu bentuk dari dropdown. Jumlah foto tetap terbaca pada setiap kartu.
- Tampilan diperiksa di lebar 390 dan 1280 piksel. Tes browser mencakup koleksi sepuluh frame, seleksi bentuk dan kembali ke Semua bentuk pada ketiga mode.
