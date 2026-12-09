"use client";

import React, { useState } from "react";
import { copy } from "@/lib/copy";

export { Button } from "@/components/Button";

type CornerProps = { className?: string; size?: number; color?: string; style?: React.CSSProperties };

export function CropMark({ className = "", size = 20, color = "var(--ink)", style }: CornerProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden style={style}>
      <path d="M2 12V2H12" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function CropMarkCorners({ className = "", size = 20, color = "var(--ink)", inset = "inset-2", rotate = "0deg", style }: { className?: string; size?: number; color?: string; inset?: string; rotate?: string; style?: React.CSSProperties }) {
  return (
    <div className={`pointer-events-none absolute ${inset} ${className}`} aria-hidden style={{ transform: `rotate(${rotate})`, ...style }}>
      <CropMark size={size} color={color} className="absolute top-0 left-0" />
      <CropMark size={size} color={color} className="absolute top-0 right-0 -scale-x-100" />
      <CropMark size={size} color={color} className="absolute bottom-0 left-0 -scale-y-100" />
      <CropMark size={size} color={color} className="absolute bottom-0 right-0 scale-x-[-1] scale-y-[-1]" />
    </div>
  );
}

export function Divider({ className = "", orientation = "horizontal", style }: { className?: string; orientation?: "horizontal" | "vertical"; style?: React.CSSProperties }) {
  return (
    <div
      className={`bg-[var(--ink)] ${className}`}
      aria-hidden
      style={{
        ...(orientation === "horizontal" ? { width: "100%", height: "2.5px" } : { width: "2.5px", height: "100%" }),
        ...style,
      }}
    />
  );
}

/* Pita berjalan: teks diulang dua kali supaya sambungannya tidak terlihat saat loop. */
export function Marquee({ className = "", children, speed = 24, paused = false, style }: { className?: string; children: React.ReactNode; speed?: number; paused?: boolean; style?: React.CSSProperties }) {
  return (
    <div className={`marquee ${className}`} aria-hidden style={style}>
      <div className={`marquee-content ${paused ? "is-paused" : ""}`} style={{ animationDuration: `${speed}s` }}>
        {children}{children}
      </div>
    </div>
  );
}

export function MarqueeText({ className = "", speed = 24, style }: { className?: string; speed?: number; style?: React.CSSProperties }) {
  const [paused, setPaused] = useState(false);
  const line = "SMILE • SNAP • REPEAT •";
  return (
    <div className={`marquee-band ${className}`} style={style}>
      <Marquee speed={speed} paused={paused}>
        <span className="font-display text-[12px] text-[var(--ink)]" style={{ letterSpacing: "0.06em" }}>{line}</span>
      </Marquee>
      <button
        type="button"
        onClick={() => setPaused((v) => !v)}
        className="marquee-toggle"
        aria-pressed={paused}
        aria-label={paused ? copy.common.marqueeResume : copy.common.marqueePause}
      >
        {paused ? <PlayIcon size={14} strokeWidth={2.5} /> : <PauseIcon size={14} strokeWidth={2.5} />}
      </button>
    </div>
  );
}

export function BadgeVarsity({ children, className = "", style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <span className={`badge-varsity ${className}`} style={style}>
      {children}
    </span>
  );
}

export function ProgressSteps({ total, current, className = "", style }: { total: number; current: number; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`progress-steps ${className}`} style={style} aria-hidden>
      {Array.from({ length: total }).map((_, i) => (
        <React.Fragment key={i}>
          <span className={`progress-step ${i < current ? "is-active" : ""}`} />
          {i < total - 1 && <span className={`progress-step-line ${i < current ? "is-active" : ""}`} />}
        </React.Fragment>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, disabled, label, className = "", style }: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  label?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`inline-flex items-center gap-2 ${className}`}
      style={style}
    >
      <span className="toggle-track" data-on={checked} aria-hidden>
        <span className="toggle-knob" data-on={checked} />
      </span>
      {label ? <span className="font-body text-[13px] text-[var(--ink)]">{label}</span> : null}
    </button>
  );
}

export function Badge({ children, variant = "primary", className = "", style }: {
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "accent" | "error" | "neutral";
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span className={`badge badge-${variant} ${className}`} style={style}>
      {children}
    </span>
  );
}

export function Card({ children, className = "", variant = "default", style, ...props }: {
  children: React.ReactNode;
  className?: string;
  variant?: "default" | "strip";
  style?: React.CSSProperties;
}) {
  return (
    <div className={`${variant === "strip" ? "card-strip" : "card"} ${className}`} style={style} {...props}>
      {children}
    </div>
  );
}

export function CameraIcon({ className = "", size = 20, strokeWidth = 2.5, style }: { className?: string; size?: number; strokeWidth?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="M3 8.5A2.5 2.5 0 0 1 5.5 6H8l1.2-2h5.6L16 6h2.5A2.5 2.5 0 0 1 21 8.5v9A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5z" />
      <circle cx="12" cy="12.5" r="4" />
    </svg>
  );
}

export function FlipIcon({ className = "", size = 20, strokeWidth = 2.5, style }: { className?: string; size?: number; strokeWidth?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="M4 9h13l-3-3M20 15H7l3 3" />
    </svg>
  );
}

export function GalleryIcon({ className = "", size = 20, strokeWidth = 2.5, style }: { className?: string; size?: number; strokeWidth?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8" cy="9.5" r="1.8" />
      <path d="M4 17l4.5-4.5 3.5 3.5 3-3L20 17" />
    </svg>
  );
}

export function ShareIcon({ className = "", size = 20, strokeWidth = 2.5, style }: { className?: string; size?: number; strokeWidth?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      <circle cx="18" cy="5" r="2.5" />
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="19" r="2.5" />
      <path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4" />
    </svg>
  );
}

export function DownloadIcon({ className = "", size = 20, strokeWidth = 2.5, style }: { className?: string; size?: number; strokeWidth?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="M12 3v12M7.5 10.5L12 15l4.5-4.5" />
      <path d="M4 20h16" />
    </svg>
  );
}

export function PrintIcon({ className = "", size = 20, strokeWidth = 2.5, style }: { className?: string; size?: number; strokeWidth?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="M6 9V3h12v6" />
      <path d="M6 18H4a1 1 0 0 1-1-1v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a1 1 0 0 1-1 1h-2" />
      <rect x="6" y="14" width="12" height="7" rx="1" />
    </svg>
  );
}

export function CloseIcon({ className = "", size = 20, strokeWidth = 2.5, style }: { className?: string; size?: number; strokeWidth?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" style={style}>
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  );
}

export function ChevronRightIcon({ className = "", size = 20, strokeWidth = 2.5, style }: { className?: string; size?: number; strokeWidth?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  );
}

export function QRIcon({ className = "", size = 20, strokeWidth = 2.5, style }: { className?: string; size?: number; strokeWidth?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h3v3h-3zM19 14h2M19 18h2M14 19h3" />
    </svg>
  );
}

export function ShutterIcon({ className = "", size = 20, strokeWidth = 2.5, style }: { className?: string; size?: number; strokeWidth?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="3.5" />
    </svg>
  );
}

/* Bintang 4 sudut: bentuk kilat blitz yang dipakai sebagai dekorasi stiker, bukan ikon fitur. */
export function SparkleIcon({ className = "", size = 20, strokeWidth = 2.5, style }: { className?: string; size?: number; strokeWidth?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" style={style}>
      <path d="M12 2.5c.9 5.6 3.9 8.6 9.5 9.5-5.6.9-8.6 3.9-9.5 9.5-.9-5.6-3.9-8.6-9.5-9.5 5.6-.9 8.6-3.9 9.5-9.5z" />
    </svg>
  );
}

export function AlertIcon({ className = "", size = 20, strokeWidth = 2.5, style }: { className?: string; size?: number; strokeWidth?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="M12 4.5L21 19.5H3z" />
      <path d="M12 10v4M12 16.5v.5" />
    </svg>
  );
}

export function DragHandleIcon({ className = "", size = 20, strokeWidth = 2.5, style }: { className?: string; size?: number; strokeWidth?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" style={style}>
      <path d="M8 6h8M8 12h8M8 18h8" />
    </svg>
  );
}

export function SoundOnIcon({ className = "", size = 20, strokeWidth = 2.5, style }: { className?: string; size?: number; strokeWidth?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="M4 9.5h3L12 5v14l-5-4.5H4z" />
      <path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" />
    </svg>
  );
}

export function SoundOffIcon({ className = "", size = 20, strokeWidth = 2.5, style }: { className?: string; size?: number; strokeWidth?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="M4 9.5h3L12 5v14l-5-4.5H4z" />
      <path d="M16 9.5l5 5M21 9.5l-5 5" />
    </svg>
  );
}

export function PauseIcon({ className = "", size = 20, strokeWidth = 2.5, style }: { className?: string; size?: number; strokeWidth?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" style={style}>
      <path d="M9 5v14M15 5v14" />
    </svg>
  );
}

export function PlayIcon({ className = "", size = 20, strokeWidth = 2.5, style }: { className?: string; size?: number; strokeWidth?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="M7 4.5l12 7.5-12 7.5z" />
    </svg>
  );
}
