"use client";

import React from "react";

/* Set dekorasi "Sunset Varsity".
   Semua bentuk digambar dengan SVG/CSS, tanpa gambar eksternal,
   dan hanya memakai warna dari token (src/styles/tokens.css). */

type DecoProps = { className?: string; style?: React.CSSProperties };

const INK = "var(--ink)";
const PRIMARY = "var(--primary)";
const ACCENT = "var(--accent)";
const SECONDARY = "var(--secondary)";

/* Bintang 4 sudut, warna kuning: bentuk blitz kamera yang ditempel di strip. */
export function SparkleDeco({ size = 28, className = "", style, color = ACCENT }: DecoProps & { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} className={className} aria-hidden style={style}>
      <path d="M12 1c1.1 6.7 4.3 9.9 11 11-6.7 1.1-9.9 4.3-11 11-1.1-6.7-4.3-9.9-11-11C7.7 10.9 10.9 7.7 12 1z" />
    </svg>
  );
}

/* Lingkaran outline tebal: penanda tengah ala frisbee / lapangan. */
export function CircleDeco({ size = 44, className = "", style, color = PRIMARY, width = 6 }: DecoProps & { size?: number; color?: string; width?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden style={style}>
      <circle cx="24" cy="24" r={24 - width / 2} stroke={color} strokeWidth={width} />
    </svg>
  );
}

/* Squiggle oranye: coretan tangan di dinding papan pengumuman. */
export function SquiggleDeco({ width = 84, className = "", style, color = PRIMARY }: DecoProps & { width?: number; color?: string }) {
  return (
    <svg width={width} height={width / 4} viewBox="0 0 80 20" fill="none" className={className} aria-hidden style={style}>
      <path d="M4 14C10 2 16 2 22 14s12 12 18 0 12-12 18 0 12 12 18 0" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

/* Panah doodle: arahkan mata ke tombol utama. */
export function ArrowDeco({ size = 36, className = "", style, color = INK }: DecoProps & { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden style={style}>
      <path d="M5 32c11-3 18-11 20-23" stroke={color} strokeWidth="3" strokeLinecap="round" />
      <path d="M17 5.5l9.5 2.5-3 9" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* Starburst kecil: ledakan cahaya singkat di sekitar shutter. */
export function StarburstDeco({ size = 26, className = "", style, color = ACCENT }: DecoProps & { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill={color} className={className} aria-hidden style={style}>
      <path d="M20 0l3.3 12.2L35 7l-7.8 11L40 20l-12.8 2L35 33l-11.7-5.2L20 40l-3.3-12.2L5 33l7.8-11L0 20l12.8-2L5 7l11.7 5.2z" />
    </svg>
  );
}

/* Pita penempel di sudut foto, seperti washi tape di album sekolah. */
export function TapeDeco({ width = 76, className = "", style }: DecoProps & { width?: number }) {
  return (
    <svg width={width} height={width / 3} viewBox="0 0 76 26" className={className} aria-hidden style={style}>
      <path d="M2 3h72v20H2z" fill={ACCENT} opacity="0.9" />
      <path d="M2 3h72v20H2z" fill="none" stroke={INK} strokeWidth="1.5" strokeDasharray="5 4" />
    </svg>
  );
}

/* Bola garis sederhana: motif olahraga tanpa gambar eksternal. */
export function BallDeco({ size = 40, className = "", style, color = INK }: DecoProps & { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden style={style}>
      <circle cx="24" cy="24" r="20" stroke={color} strokeWidth="3" />
      <path d="M24 4v40M4 24h40" stroke={color} strokeWidth="3" />
      <path d="M11 11c8 5 18 5 26 0M11 37c8-5 18-5 26 0" stroke={color} strokeWidth="3" />
    </svg>
  );
}

/* Strip varsity: deretan garis vertikal seperti manset jersey. */
export function VarsityStripeDeco({ width = 120, className = "", style }: DecoProps & { width?: number }) {
  return (
    <svg width={width} height={width / 6} viewBox="0 0 120 20" className={className} aria-hidden style={style}>
      {[8, 28, 48, 68, 88, 108].map((x) => (
        <rect key={x} x={x} y="0" width="6" height="20" fill={PRIMARY} />
      ))}
    </svg>
  );
}

/* Nomor jersey besar transparan di latar halaman. */
export function JerseyNumberDeco({ number, className = "", style }: DecoProps & { number: string }) {
  return (
    <span className={`font-display ${className}`} aria-hidden style={{ fontSize: "clamp(120px, 26vw, 240px)", lineHeight: 0.8, color: "var(--ink-soft)", ...style }}>
      {number}
    </span>
  );
}

/* Papan skor kecil: tanggal sesi, bukan stempel tanggal di strip. */
export function ScoreboardDeco({ label, value, className = "", style }: DecoProps & { label: string; value: string }) {
  return (
    <span className={`scoreboard ${className}`} style={style}>
      <span className="scoreboard-label">{label}</span>
      <span className="scoreboard-value">{value}</span>
    </span>
  );
}

/* Stiker patch varsity: label pendek seperti patch di seragam sekolah. */
export function StickerPatch({ children, tone = "primary", rotate = 0, className = "", style }: DecoProps & { children: React.ReactNode; tone?: "primary" | "accent" | "secondary" | "ink"; rotate?: number }) {
  return (
    <span className={`sticker-patch sticker-${tone} ${className}`} style={{ transform: `rotate(${rotate}deg)`, ...style }}>
      {children}
    </span>
  );
}

/* Confetti CSS sederhana: kepingan kertas untuk halaman hasil. */
export function Confetti({ count = 14, className = "", style }: DecoProps & { count?: number }) {
  const colors = [PRIMARY, ACCENT, SECONDARY, INK];
  return (
    <div className={`confetti ${className}`} aria-hidden style={style}>
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={{
            left: `${((i + 0.5) / count) * 100}%`,
            background: colors[i % colors.length],
            animationDelay: `${(i % 5) * 0.11}s`,
            animationDuration: `${1.5 + (i % 4) * 0.22}s`,
          }}
        />
      ))}
    </div>
  );
}
