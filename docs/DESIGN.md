# DESIGN — Web Photobooth

> Wajib dibaca bersama `AI-SLOP.md` sebelum membuat atau mengubah UI apa pun. Jika keduanya bertentangan dengan insting agent, ikuti dokumen ini.

## 1. Konsep: "RIIZE Emotional Pop"

Varsity/sporty, cerah, hangat, muda. Seperti sore di lapangan sekolah. **BUKAN** neon cyberpunk, **BUKAN** gradient ungu-biru generik. Emotional pop — oranye sunset, biru langit, kuning, krem hangat.

Satu kalimat pegangan: **"Warm, youthful, varsity spirit."**

Prinsip turunan:
1. **Template adalah bintang, UI mendukung.** Grid rapi, alignment, hierarchy jelas.
2. **Rasa cetak & varsity.** Sudut 14px, border tebal 2.5px, shadow keras (offset, tanpa blur), badge gaya patch varsity.
3. **Detail emosional.** Marquee teks berjalan, patch badge "N FOTO", rotate ringan bergantian.
4. **Gerak hangat.** Hover geser 2px + shadow mengecil. Transisi natural. Respect `prefers-reduced-motion`.

> Arah ini bisa diganti. Jika diganti, ganti seluruh bagian 2–5 sekaligus, jangan dicampur.

## 2. Design tokens

```css
:root {
  /* Warna — Emotional Pop / Varsity */
  --bg:          #FFF6E9;  /* krem hangat */
  --surface:     #FFFFFF;  /* putih bersih */
  --ink:         #14213D;  /* biru navy */
  --primary:     #FF6B3D;  /* oranye sunset */
  --secondary:   #2D9CDB;  /* biru langit */
  --accent:      #FFD23F;  /* kuning */
  --muted:       #9FA6B2;  /* abu muda */
  
  /* Bentuk */
  --radius:      14px;     /* default */
  --radius-sm:   8px;
  --radius-lg:   20px;
  --line:        2.5px;    /* border tebal */
  
  /* Shadow — HARD, offset, no blur */
  --shadow:      4px 4px 0 var(--ink);
  --shadow-sm:   2px 2px 0 var(--ink);
  --shadow-lg:   6px 6px 0 var(--ink);
  
  /* Border */
  --border:      2.5px solid var(--ink);
  
  /* Gerak */
  --t-fast:  120ms;
  --t-base:  200ms;
  --t-slow:  300ms;
  --ease:    cubic-bezier(0.2, 0.8, 0.2, 1);
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
}
```

Aturan warna:
- Base `--bg` krem hangat. Surface putih.
- `--ink` navy untuk teks, border, shadow.
- `--primary` oranye sunset untuk CTA utama.
- `--secondary` biru langit untuk secondary action.
- `--accent` kuning untuk highlight kecil.
- Border selalu `--border` (2.5px solid ink).
- Shadow HARD offset (4px/6px) tanpa blur.

## 3. Tipografi

| Peran | Font | Pemakaian |
|---|---|---|
| Display / Heading | **Archivo Black** (gaya varsity, uppercase) | Judul, badge, countdown |
| Body | **DM Sans** (400/500/600) | Teks, tombol, label, input |
| Angka/Label kecil | **Space Mono** (400/500) | Counter `02/06`, timestamp, EXIF |

Muat dengan `next/font`, subset `latin`, `display: swap`.

Skala: `12 / 14 / 16 / 20 / 24 / 32 / 48 / 64 / 96`. Countdown: `clamp(6rem, 35vmin, 14rem)`.

**Dilarang:** Handwritten, serif dekoratif, font "playful".

## 4. Bahasa visual (VARSITY / EMOTIONAL POP)

- **Grid & Alignment.** Container max-width 560px mobile, 720px desktop. Centered.
- **Card strip di "Pilih strip":** Border tebal `--border`, radius `--radius`, rotate -1deg/1deg bergantian. Badge "N FOTO" gaya patch varsity (bg primary, teks putih, radius 6px, font Archivo Black uppercase).
- **Header:** Marquee teks berjalan "RIIZE UP • SMILE • SNAP •" (CSS animasi, Archivo Black, 12px, uppercase).
- **Latar:** Krem `--bg` + pola titik halus (CSS `radial-gradient` dots) atau garis diagonal subtle. **Tidak** gradient blob.
- **Tombol:** Bg `--primary`, border `--border`, shadow `--shadow`. Hover: `translate(-2px, -2px)` + shadow `--shadow-sm`. Active: `translate(0,0)` + shadow `--shadow`. **Tidak** gradient.
- **Ikon:** Stroke 2.5px, geometric, 20x20/24x24. **Tidak** emoji di UI.
- **Zero clutter:** Tidak ada sticker, tape, glitter, confetti, handwritten text.

## 5. Layar

Mobile-first (360–430px). Desktop: centered, max-width 720px.

### S0 — Landing
- Full `--bg` krem + pola titik halus.
- Header marquee: "RIIZE UP • SMILE • SNAP •" (Archivo Black, 12px, uppercase, `--ink`).
- Logo: "IMAGINE Z" (Archivo Black, clamp(40px, 10vw, 72px), `--ink`).
- Subtitle: "Photo strip. Zero trace." (DM Sans 16px, `--ink`).
- Caption: "Processed on device. Never uploaded." (Space Mono 12px, `--muted`).
- CTA: Primary button full-width "MASUK" (Archivo Black 16px, `--primary` bg, `--border`, `--shadow`, hover translate -2px).
- Bottom: "Privacy" link (DM Sans 13px, `--muted`, underline).
- Enter: Fade + slide up 250ms `--ease` → S1.

### S1 — Pilih Strip
- Header: Marquee + "PILIH STRIP" (Archivo Black 18px, `--ink`).
- Grid 2 kolom mobile / 3 kolom desktop, gap 16px.
- TemplateCard: Aspect 3:4, bg `--surface`, border `--border`, radius `--radius`.
  - Preview: object-contain, bg `--bg`.
  - Overlay: Nama (DM Sans 14px medium, `--ink`), Badge "N FOTO" (Archivo Black 12px, `--primary` bg, putih, radius 6px).
- Selected: Border 3px `--primary` + `--shadow-lg`.
- Hover: Subtle translateY(-2px) + `--shadow-sm`.
- Sticky bottom: Primary "LANJUT →" (disabled until selection).

### S2 — Izin Kamera
- Card centered, bg `--surface`, border `--border`, radius `--radius`.
- Icon: Camera geometric (24x24, stroke 2.5, `--primary`).
- Title: "KAMERA" (Archivo Black 20px, `--ink`).
- 3 lines (DM Sans 14px, `--ink`, line-height 1.6):
  - "Kamera hanya jalan di tab ini."
  - "Fotomu tidak dikirim ke mana pun."
  - "Hilang pas kamu tekan Selesai."
- Primary: "IZINKAN KAMERA" (full width).
- Secondary: "AMBIL DARI GALERI" (outline `--secondary`).
- Error: Card `--error` bg + text `--error`.

### S3 — Capture
- Fullscreen video, `--ink` base.
- **Top Bar** (64px, safe-area, bg `--surface`, border bottom `--border`):
  - Left: "REC" badge (Archivo Black 11px, `--error` bg, putih, radius 4px) + counter `02/06` (Space Mono 14px, `--ink`).
  - Center: Progress steps (dots + line, `--primary` active, `--muted` inactive).
  - Right: Mode badge AUTO/MANUAL (pill, `--surface`, border `--border`), Flip/Select camera icon buttons (36x36, `--surface`, border `--border`).
- **Viewfinder**: Aspect ratio slot aktif. Crop marks 4 sudut (stroke 2px, `--surface`, 28px). Center crosshair subtle.
- **Countdown**: Archivo Black, `clamp(6rem, 35vmin, 14rem)`, `--surface`, center. Pop in `--ease-out`.
- **Flash**: White overlay 80ms linear.
- **Bottom Bar** (100px, safe-area, bg `--surface`, border top `--border`):
  - Left: Toggle Low Light / Flawless (pill, `--bg` bg, border `--border`, active=`--primary`).
  - Center: Shutter — 88px circle, border 4px `--ink`, inner `--primary`, press scale 0.92 + haptic.
  - Right: Gallery (outline) / Cancel (ghost).
- Camera switch (mobile): 36x36 icon button near shutter.
- Camera picker (desktop): Dialog `--surface`, list radio, mirror toggle.

### S3G — Gallery Fill
- Strip preview large, card `--surface`, border `--border`, radius `--radius`.
- Progress: "2 of 6 frames" (Space Mono 14px, `--muted`).
- Buttons: Primary "TAMBAH FOTO", Secondary "PAKAI KAMERA", Ghost "BATAL".

### S4 — Review
- Strip result: Full height, centered, card `--surface`, border `--border`, radius `--radius-lg`, `--shadow`.
- Side meta (desktop: left vertical; mobile: bottom):
  - "SHOT #0427" (Space Mono 11px, `--muted`, vertical).
  - Date "28/11/2026" (Space Mono 11px, `--muted`).
- Action bar (sticky bottom, safe-area, flex col gap 10px):
  1. Primary "UNDUH" (full width, Archivo Black).
  2. Secondary "BAGIKAN" (if Web Share, outline `--secondary`).
  3. Tertiary "QR SHARE" (outline `--accent`).
  4. Quaternary "ULANG SEMUA" (ghost `--error`).
  5. Quinary "SELESAI & HAPUS" (caption `--muted`, underline).
- Format toggle: PNG / JPG (pill, 32px height).

### S5 — Selesai
- Centered card `--surface`, border `--border`, radius `--radius-lg`.
- "SUDAH TERHAPUS" (Archivo Black 20px, `--ink`).
- "0 foto tersimpan di server" (Space Mono 12px, `--secondary`).
- Primary "FOTO LAGI" (full width).
- Subtle confetti: 12 partikel `--primary`/`--accent`, 2s, no gravity.

### Admin
- Clean: Card `--surface`, border `--border`, radius `--radius`.
- Template list: Table/grid, monospace IDs, status badge patch varsity, actions ghost.
- Editor: 3-panel desktop, clean geometric handles.

## Larangan (Anti-slop)
- **Jangan** gradient ungu/biru, **jangan** glassmorphism, **jangan** emoji di UI.
- **Jangan** pakai logo resmi, foto member, atau font logo asli RIIZE. Pakai gaya terinspirasi saja (fan-made).
- **Jangan** ubah nama fungsi, state, route, atau struktur data.
- **Jangan** tulis ulang file dari nol; edit seperlunya (diff kecil).