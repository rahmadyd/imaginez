"use client";

import { useEffect, useRef, useState } from "react";
import { copy } from "@/lib/copy";
import { Dialog } from "@/components/Dialog";
import type { ClientTemplate } from "@/features/templates/schema";
import { useCamera } from "@/features/camera/useCamera";
import { deviceLabel } from "@/features/camera/mode";
import { Sunburst, SpotlightBeams, GrainOverlay, FiligreeCorners, MarqueeStrip, ScallopedValance, SideDrape, RibbonBadge } from "@/components/ornaments/TheatreOrnaments";

const VIEWFINDER_MAX_HEIGHT_VH = 52;
type CameraApi = ReturnType<typeof useCamera>;

export function CaptureScreen({ template, photos, activeSlot, camera, onCapture, onCaptureFile, onComplete, onCancel }: {
  template: ClientTemplate; photos: (ImageBitmap | null)[]; activeSlot: number;
  camera: CameraApi;
  onCapture: (slot: number, mirror: boolean, flawless?: boolean) => Promise<void>;
  onCaptureFile: (slot: number, file: File, flawless?: boolean) => Promise<void>;
  onComplete: () => void; onCancel: () => void;
}) {
  const [count, setCount] = useState<number | null>(null);
  const [auto, setAuto] = useState(true);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [lowLight, setLowLight] = useState(false);
  const [flawless, setFlawless] = useState(false);
  const prevFeaturesRef = useRef({ lowLight: false, flawless: false });
  const audioRef = useRef<AudioContext | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const nextEmptySlot = photos.findIndex((p) => p === null);
  const viewSlot = template.slots[nextEmptySlot === -1 ? activeSlot : nextEmptySlot];
  const aspect = viewSlot ? viewSlot.w / viewSlot.h : 2 / 3;
  const ensureAudio = () => {
    if (muted) return null;
    if (typeof window === "undefined") return null;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!audioRef.current) audioRef.current = new Ctx();
    if (audioRef.current.state === "suspended") void audioRef.current.resume();
    return audioRef.current;
  };

  const beep = (freq: number, dur = 0.06, type: OscillatorType = "sine", gain = 0.04) => {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      g.gain.value = gain;
      osc.connect(g);
      g.connect(ctx.destination);
      const t = ctx.currentTime;
      osc.start(t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.stop(t + dur);
    } catch { /* ignore */ }
  };

  const playTick = () => beep(880, 0.05, "square", 0.03);
  const playShutter = () => { beep(220, 0.03, "triangle", 0.05); beep(140, 0.06, "sine", 0.04); };

  const { start, status } = camera;
  useEffect(() => {
    if (status === "idle") {
      void start(undefined, { lowLight, flawless });
      prevFeaturesRef.current = { lowLight, flawless };
    } else if (status === "active") {
      // Only restart if lowLight actually changed (torch needs new getUserMedia)
      // flawless is post-processing, no restart needed
      if (prevFeaturesRef.current.lowLight !== lowLight) {
        void start(undefined, { lowLight, flawless });
        prevFeaturesRef.current = { lowLight, flawless };
      } else {
        // Update flawless in ref without restart
        prevFeaturesRef.current = { lowLight, flawless };
      }
    }
  }, [status, start, lowLight, flawless]);

  useEffect(() => {
    if (camera.status !== "active") return;
    const video = camera.videoRef.current;
    if (video && video.paused) void video.play().catch(() => { /* autoplay may be blocked */ });
  }, [camera.status, camera.videoRef]);

  useEffect(() => {
    if (camera.notice) {
      const t = setTimeout(() => camera.clearNotice(), 3000);
      return () => clearTimeout(t);
    }
  }, [camera, camera.notice]);

  const take = async (idx: number) => {
    if (camera.status !== "active" || !camera.videoRef.current) return;
    const mirrorAtShot = camera.mirrored;
    setBusy(true);
    try {
      ensureAudio();
      setCount(3);
      playTick();
      for (let c = 3; c >= 1; c--) {
        setCount(c);
        playTick();
        await wait(1000);
      }
      setCount(null);
      setFlash(true);
      playShutter();
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        try { navigator.vibrate(15); } catch { /* ignore */ }
      }
      try {
        await onCapture(idx, mirrorAtShot, flawless);
      } catch {
        // capture failed (e.g. video not ready); allow retry
      }
      await wait(120);
    } finally {
      setFlash(false);
      setCount(null);
      await wait(400);
      setBusy(false);
    }
  };

  const runAuto = async () => {
    if (busy || camera.status !== "active") return;
    let idx = photos.findIndex(p => p === null);
    if (idx === -1) idx = 0;
    for (let i = idx; i < template.slots.length; i++) {
      if (photos[i]) continue;
      await take(i);
    }
  };

  useEffect(() => {
    if (photos.length > 0 && photos.every(p => p !== null)) {
      onComplete();
    }
  }, [photos, onComplete]);

  const onShutter = async () => {
    if (busy) return;
    if (auto) await runAuto();
    else {
      const idx = photos.findIndex(p => p === null);
      if (idx === -1) { onComplete(); return; }
      await take(idx);
    }
  };

  const onPickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const idx = photos.findIndex(p => p === null);
    if (idx === -1) return;
    setBusy(true);
    try { await onCaptureFile(idx, file, flawless); } finally { setBusy(false); }
  };

  const cameraStatus = camera.status;
  const cameraMode = camera.mode;
  const cameraFacing = camera.facing;
  const cameraDevices = camera.devices;
  const cameraActiveDeviceId = camera.activeDeviceId;
  const cameraPreviewMirrored = camera.previewMirrored;
  const cameraNotice = camera.notice;
  const cameraError = camera.error;
  const nextIdx = photos.findIndex(p => p === null);
  const canSwitch = !busy && cameraStatus === "active";
  const mirrored = camera.mirrored;
  const showFlip = cameraMode === "mobile" && cameraDevices.length > 1;
  const showPickerBtn = cameraMode === "desktop";

  const inUseAction = cameraError === "in-use" ? (cameraMode === "desktop" ? copy.s3.chooseOtherCamera : copy.s3.tryOtherCamera) : null;

  const isCounting = count !== null;

  return (
    <main className="min-h-[100dvh] bg-paper text-ink flex flex-col relative overflow-hidden">
      <Sunburst className="opacity-60" />
      <SpotlightBeams />
      <GrainOverlay />
      <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse 55% 40% at 50% 38%, rgba(212,175,55,0.10) 0%, transparent 70%)" }} />
      <div className={`pointer-events-none absolute inset-y-0 left-0 w-[10%] max-w-[70px] bg-curtain transition-transform duration-[500ms] ease-[var(--ease-out)] motion-reduce:transition-none z-20 ${isCounting ? "-translate-x-full" : "translate-x-0"}`} style={{ boxShadow: "inset -12px 0 24px rgba(0,0,0,0.5)" }} />
      <div className={`pointer-events-none absolute inset-y-0 right-0 w-[10%] max-w-[70px] bg-curtain transition-transform duration-[500ms] ease-[var(--ease-out)] motion-reduce:transition-none z-20 ${isCounting ? "translate-x-full" : "translate-x-0"}`} style={{ boxShadow: "inset 12px 0 24px rgba(0,0,0,0.5)" }} />

      <div className="relative z-10 pt-3 px-[calc(10%+0.5rem)] sm:px-[88px]">
        <ScallopedValance />
      </div>
      <div className="relative z-10 py-2 flex items-center justify-between gap-2 border-b border-brass/30 px-[calc(10%+0.5rem)] sm:px-[88px]">
        <div className="flex gap-2 items-center flex-wrap">
          <RibbonBadge>Babak II</RibbonBadge>
          <div className="flex gap-1 items-center ml-1" role="group" aria-label={copy.s3.progress(Math.min((photos.filter(Boolean).length) + 1, template.slots.length), template.slots.length)}>
            {template.slots.map((_, i) => {
              const filled = Boolean(photos[i]);
              const active = i === (nextIdx === -1 ? template.slots.length - 1 : nextIdx);
              return (
                <div key={i} aria-hidden="true" className={`relative w-5 h-7 border overflow-hidden ${active ? "border-gold bg-gold/10" : "border-brass/40"} ${filled ? "" : "bg-transparent"}`}>
                  {filled && <span className="anim-slot-fill absolute inset-0 bg-gold/50 border border-gold/40" />}
                </div>
              );
            })}
          </div>
        </div>
        <span className="border border-brass/60 bg-paper-2/60 px-2 py-1 font-mono text-xs text-gold tracking-widest" aria-label={copy.s3.progress(Math.min((photos.filter(Boolean).length) + 1, template.slots.length), template.slots.length)}>{String(Math.min((photos.filter(Boolean).length) + 1, template.slots.length)).padStart(2, "0")}/{String(template.slots.length).padStart(2, "0")}</span>
      </div>

      {cameraNotice && (
        <div className="relative z-10 mx-[calc(10%+0.5rem)] sm:mx-[88px] mt-2 border border-gold/60 bg-paper-2 text-ink px-3 py-2 font-mono text-xs">{cameraNotice}</div>
      )}

      {cameraError === "in-use" && (
        <div className="relative z-10 mx-[calc(10%+0.5rem)] sm:mx-[88px] mt-2 border border-brass bg-paper-2 p-3 flex flex-col gap-2">
          <p className="font-mono text-xs text-ink-2">{copy.s3.cameraInUse}</p>
          {inUseAction && (
            <button
              onClick={async () => {
                if (cameraMode === "desktop") { await camera.refreshDevices(); setPickerOpen(true); }
                else { await camera.switchFacing(); }
              }}
              className="self-start border border-brass px-3 py-2 font-body text-[11px] uppercase tracking-[0.14em] min-h-[48px] text-ink"
            >{inUseAction}</button>
          )}
        </div>
      )}

      <div className="relative z-10 flex-1 flex items-center justify-center py-4 px-[calc(10%+0.75rem)] sm:px-[96px]">
        <div className="relative w-full max-w-[440px]">
          <SideDrape side="left" />
          <SideDrape side="right" />
          <div className="mx-0 sm:mx-10">
            <MarqueeStrip count={10} className="mb-2 px-2" />
            <div className="relative mx-auto border border-gold/70 bg-paper-2/20 p-[2px]" style={{ width: `min(100%, calc(${VIEWFINDER_MAX_HEIGHT_VH}vh * ${aspect}))` }}>
              <FiligreeCorners size={30} inset="inset-1" />
              <div className="relative bg-black overflow-hidden" style={{ aspectRatio: `${aspect}` }}>
                <video ref={camera.setVideoElement} autoPlay playsInline muted className="absolute inset-0 w-full h-full object-cover" style={{ transform: mirrored ? "scaleX(-1)" : "none" }} />
                {cameraStatus === "starting" && (
                  <div className="absolute inset-0 flex items-center justify-center bg-paper/80">
                    <span className="font-body text-xs uppercase tracking-[0.2em] text-ink-2">{copy.s3.switching}</span>
                  </div>
                )}
                <div className="absolute inset-0 pointer-events-none">
                  <Corner pos="tl" /><Corner pos="tr" /><Corner pos="bl" /><Corner pos="br" />
                </div>
                {count !== null && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-live="assertive">
                    <span key={count} className="anim-count font-display font-semibold text-gold leading-none tabular-nums" style={{ fontSize: "clamp(4rem,22vmin,8rem)", textShadow: "0 0 24px rgba(18,13,16,0.8)" }}>{count}</span>
                  </div>
                )}
                {flash && <div className="absolute inset-0 bg-flash/90" />}
              </div>
            </div>
            <MarqueeStrip count={10} className="mt-2 px-2" />
          </div>
        </div>
      </div>

      <div className="relative z-10 py-4 flex flex-col items-center gap-3 border-t border-brass/20 px-[calc(10%+0.5rem)] sm:px-[88px]" style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}>
        <div className="flex gap-2 flex-wrap justify-center">
          <button onClick={() => setAuto(true)} className={`px-3 py-2 border font-body text-[11px] uppercase tracking-[0.14em] min-h-[40px] ${auto ? "bg-booth-red text-ink border-gold" : "border-brass/50 text-ink-2"}`}>{copy.s3.auto}</button>
          <button onClick={() => setAuto(false)} className={`px-3 py-2 border font-body text-[11px] uppercase tracking-[0.14em] min-h-[40px] ${!auto ? "bg-booth-red text-ink border-gold" : "border-brass/50 text-ink-2"}`}>{copy.s3.manual}</button>
          <button onClick={() => setLowLight(l => !l)} aria-pressed={lowLight} aria-label={copy.s3.lowLight} className={`px-3 py-2 border font-body text-[11px] uppercase tracking-[0.14em] min-h-[40px] flex items-center gap-1 ${lowLight ? "bg-booth-red text-ink border-gold" : "border-brass/50 text-ink-2"}`}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v6M12 16v6M4.93 4.93l4.24 4.24M14.83 14.83l4.24 4.24M2 12h6M16 12h6M4.93 19.07l4.24-4.24M14.83 9.17l4.24-4.24"/></svg>
            {copy.s3.lowLight}
          </button>
          <button onClick={() => setFlawless(f => !f)} aria-pressed={flawless} aria-label={copy.s3.flawless} className={`px-3 py-2 border font-body text-[11px] uppercase tracking-[0.14em] min-h-[40px] flex items-center gap-1 ${flawless ? "bg-booth-red text-ink border-gold" : "border-brass/50 text-ink-2"}`}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
            {copy.s3.flawless}
          </button>
          <button onClick={() => { setMuted(m => !m); if (!muted) { try { audioRef.current?.suspend(); } catch { /* ignore */ } } else { ensureAudio(); } }} aria-pressed={muted} aria-label={muted ? copy.s3.soundOff : copy.s3.soundOn} className={`px-3 py-2 border font-body text-[11px] uppercase tracking-[0.14em] min-h-[40px] ${muted ? "border-brass/50 text-ink-2" : "border-gold/60 text-gold"}`}>{muted ? copy.s3.soundOff : copy.s3.soundOn}</button>
          {showPickerBtn && (
            <button onClick={async () => { await camera.refreshDevices(); setPickerOpen(true); }} disabled={!canSwitch} className="px-3 py-2 border border-brass/50 text-ink-2 font-body text-[11px] uppercase tracking-[0.14em] min-h-[48px] disabled:opacity-40">{copy.s3.chooseCamera}</button>
          )}
        </div>
        <div className="flex items-center gap-5">
          {showFlip && (
            <button onClick={() => void camera.switchFacing()} disabled={!canSwitch} aria-label={copy.s3.flipCamera}
              className="w-12 h-12 border border-brass bg-paper-2 flex items-center justify-center text-gold disabled:opacity-40">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square"><path d="M7 7h10v4"/><path d="M17 17H7v-4"/><path d="M17 7l3 3-3 3"/><path d="M7 17l-3-3 3-3"/></svg>
            </button>
          )}
          <button onClick={onShutter} disabled={busy || cameraStatus !== "active"} aria-label={copy.s3.shutter}
            className="w-20 h-20 rounded-full border border-gold bg-paper-2 flex items-center justify-center disabled:opacity-50 p-1">
            <span className="w-full h-full rounded-full bg-booth-red border border-brass block" />
          </button>
          {showFlip && <div className="w-12 h-12" aria-hidden />}
        </div>
        <p className="font-body text-[10px] uppercase tracking-[0.2em] text-ink-2">{cameraMode === "mobile" ? (cameraFacing === "user" ? copy.s3.frontCamera : copy.s3.backCamera) : copy.s3.ready}</p>
        <div className="flex gap-5 items-center">
          <button onClick={() => fileRef.current?.click()} disabled={busy} className="font-body text-[11px] uppercase tracking-[0.14em] underline underline-offset-4 text-ink-2 disabled:opacity-50 min-h-[44px]">{copy.s3.gallery}</button>
          <button onClick={onCancel} className="font-body text-[11px] uppercase tracking-[0.14em] underline underline-offset-4 text-ink-2 min-h-[44px]">{copy.s3.cancel}</button>
        </div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPickFile} />
      </div>

      <Dialog open={pickerOpen} title={copy.s3.chooseCamera} onClose={() => setPickerOpen(false)}>
        <div className="flex flex-col gap-3">
          <label className="flex items-center gap-2 font-body text-xs text-ink-2">
            <input type="checkbox" checked={cameraPreviewMirrored} onChange={(e) => camera.setPreviewMirrored(e.target.checked)} />
            {copy.s3.mirrorPreview}
          </label>
          <div className="flex flex-col gap-2 max-h-[50vh] overflow-auto">
            {/* eslint-disable-next-line react-hooks/refs */}
            {cameraDevices.length === 0 && <p className="font-mono text-xs text-ink-2">{copy.s3.noCamera}</p>}
            {/* eslint-disable-next-line react-hooks/refs */}
            {cameraDevices.map((d, i) => {
              const active = d.deviceId === cameraActiveDeviceId;
              return (
                <button key={d.deviceId || i} onClick={async () => { await camera.selectDevice(d.deviceId); setPickerOpen(false); }}
                  className={`text-left border px-3 py-3 font-body text-xs min-h-[48px] ${active ? "border-gold bg-paper text-ink" : "border-brass/40 bg-paper-2 text-ink-2"}`}>
                  {deviceLabel(d, i)}{active ? " (active)" : ""}
                </button>
              );
            })}
          </div>
        </div>
      </Dialog>
    </main>
  );
}

function Corner({ pos }: { pos: "tl" | "tr" | "bl" | "br" }) {
  const base = "absolute w-5 h-5 border-gold/80";
  const cls = pos === "tl" ? "top-2 left-2 border-t border-l"
    : pos === "tr" ? "top-2 right-2 border-t border-r"
    : pos === "bl" ? "bottom-2 left-2 border-b border-l"
    : "bottom-2 right-2 border-b border-r";
  return <span className={`${base} ${cls}`} />;
}

function wait(ms: number) { return new Promise(r => setTimeout(r, ms)); }
