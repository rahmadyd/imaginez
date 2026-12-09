"use client";

/* eslint-disable react-hooks/refs */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { copy } from "@/lib/copy";
import { Dialog } from "@/components/Dialog";
import { PermissionScreen } from "@/components/PermissionScreen";
import { useSession } from "@/features/session/store";
import type { ClientTemplate } from "@/features/templates/schema";
import { useCamera } from "@/features/camera/useCamera";
import { captureFrame, readImageFile } from "@/features/camera/capture";
import { deviceLabel } from "@/features/camera/mode";
import { isInAppBrowser } from "@/features/camera/errors";
import { renderStrip, exportBlob, downloadBlob, shareFile } from "@/features/compositor/render";
import { loadOverlay } from "@/features/compositor/load";
import { 
  Button, 
  Card, 
  Badge, 
  CropMarkCorners, 
  AlertIcon,
  CameraIcon, 
  FlipIcon, 
  GalleryIcon, 
  ShareIcon, 
  DownloadIcon, 
  PrintIcon,
  QRIcon,
  SoundOnIcon,
  SoundOffIcon,
  Toggle,
  ChevronRightIcon,
  MarqueeText,
  ProgressSteps,
  BadgeVarsity,
} from "@/components/ornaments/TheatreOrnaments";
import { trackEvent } from "@/lib/track-client";
import {
  SparkleDeco,
  CircleDeco,
  SquiggleDeco,
  ArrowDeco,
  StarburstDeco,
  TapeDeco,
  JerseyNumberDeco,
  ScoreboardDeco,
  StickerPatch,
  Confetti,
} from "@/components/ornaments/VarityDecor";

type LoadState = "loading" | "ready" | "empty" | "error";
const PAGE_VIEW_KEY = "pb_page_view_tracked";
const VIEWFINDER_MAX_HEIGHT_VH = 52;

function createSessionCode() {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  } catch { /* ignore */ }
  return `sess-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function BoothPage() {
  const router = useRouter();
  const session = useSession();
  const camera = useCamera({ initialFacing: "user" });
  const [templates, setTemplates] = useState<ClientTemplate[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hintDismissed, setHintDismissed] = useState(false);
  const [sessionCode, setSessionCode] = useState(() => createSessionCode());
  const [galleryError, setGalleryError] = useState<string | null>(null);
  const [galleryBusy, setGalleryBusy] = useState(false);
  const sessionCompletedTrackedFor = useRef<string | null>(null);

  useEffect(() => {
    try {
      if (!sessionStorage.getItem(PAGE_VIEW_KEY)) {
        sessionStorage.setItem(PAGE_VIEW_KEY, "1");
        trackEvent({ event_type: "page_view" });
      }
    } catch {
      trackEvent({ event_type: "page_view" });
    }
  }, []);

  useEffect(() => {
    session.enterChoosing();
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/templates", { cache: "no-store" });
        if (!res.ok) throw new Error("fail");
        const data = (await res.json()) as { templates: ClientTemplate[] };
        if (cancelled) return;
        setTemplates(data.templates ?? []);
        setLoadState((data.templates ?? []).length ? "ready" : "empty");
      } catch {
        if (!cancelled) setLoadState("error");
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => { camera.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const phase = session.state.phase;
    if (phase === "reviewing" || phase === "done") camera.stop();
  }, [session.state.phase, camera]);

  const selected = useMemo(() => templates.find(t => t.id === selectedId) ?? null, [templates, selectedId]);

  const goPermission = () => {
    if (!selected) return;
    const nextCode = createSessionCode();
    setSessionCode(nextCode);
    sessionCompletedTrackedFor.current = null;
    session.selectTemplate(selected);
    session.grantPermission();
  };

  const onAllowCamera = async () => {
    setHintDismissed(false);
    setGalleryError(null);
    await camera.start();
  };

  const readGalleryFile = async (file: File, slotIndex: number) => {
    const template = session.state.template;
    if (!template) return false;
    const slotDef = template.slots[slotIndex];
    if (!slotDef) return false;
    const bmp = await readImageFile(file, slotDef.w / slotDef.h, 1920);
    session.capturePhoto(slotIndex, bmp);
    return true;
  };

  const startGallery = async (files: File[]) => {
    const template = session.state.template;
    if (!template) return;
    const list = files.filter((f) => f.type.startsWith("image/"));
    if (!list.length) {
      setGalleryError(copy.s3g.failed);
      return;
    }
    setGalleryBusy(true);
    setGalleryError(null);
    try {
      session.startGallery();
      for (let i = 0; i < list.length; i++) {
        const ok = await readGalleryFile(list[i], i);
        if (!ok) break;
      }
    } catch {
      setGalleryError(copy.s3g.failed);
    } finally {
      setGalleryBusy(false);
    }
  };

  const addGalleryFiles = async (files: File[]) => {
    const photos = session.state.photos;
    let slotIndex = photos.findIndex((p) => p === null);
    if (slotIndex === -1) return;
    setGalleryBusy(true);
    setGalleryError(null);
    try {
      for (const file of files.filter((f) => f.type.startsWith("image/"))) {
        if (slotIndex === -1) break;
        const ok = await readGalleryFile(file, slotIndex);
        if (!ok) break;
        slotIndex += 1;
      }
    } catch {
      setGalleryError(copy.s3g.failed);
    } finally {
      setGalleryBusy(false);
    }
  };

  useEffect(() => {
    if (session.state.phase === "filling" && session.state.photos.length > 0 && session.state.photos.every((p) => p !== null)) {
      session.captureComplete();
    }
  }, [session.state.phase, session.state.photos, session]);

  useEffect(() => {
    if (session.state.phase === "permission" && camera.status === "active") {
      session.startCapture();
    }
  }, [session.state.phase, camera.status, session]);

  const inAppHint = !hintDismissed && session.state.phase === "permission" && camera.status === "error" && isInAppBrowser() ? copy.s2.inAppHint : null;

  const cameraErrorMsg = (err: typeof camera.error) => {
    if (!err) return null;
    switch (err) {
      case "denied": return copy.s2.denied;
      case "in-use": return copy.s3.cameraInUse;
      case "not-found": return copy.s2.notFound;
      case "insecure-context": return copy.s2.insecure;
      default: return copy.s2.unknown;
    }
  };

  let screen: ReactNode;
  if (session.state.phase === "done") {
    screen = <DoneScreen onAgain={() => { session.reset(); router.push("/"); }} />;
  } else if (session.state.phase === "choosing") {
    screen = (
      <ChooseScreen
        loadState={loadState}
        templates={templates}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onNext={goPermission}
        onRetry={() => window.location.reload()}
      />
    );
  } else if (session.state.phase === "permission" && camera.status !== "active") {
    const inUse = camera.error === "in-use";
    const altLabel = inUse ? (camera.mode === "desktop" ? copy.s3.chooseOtherCamera : copy.s3.tryOtherCamera) : null;
    screen = (
      <PermissionScreen
        onAllow={onAllowCamera}
        onGalleryFiles={(files) => { void startGallery(files); }}
        error={cameraErrorMsg(camera.error)}
        onRetry={onAllowCamera}
        hint={inAppHint}
        galleryError={galleryError}
        altActionLabel={altLabel}
        onAltAction={altLabel ? async () => {
          if (camera.mode === "desktop") {
            await camera.refreshDevices();
            session.startCapture();
          } else {
            await camera.switchFacing();
          }
        } : undefined}
      />
    );
  } else if (session.state.phase === "filling" && session.state.template) {
    screen = (
      <GalleryFillScreen
        template={session.state.template}
        photos={session.state.photos}
        busy={galleryBusy}
        error={galleryError}
        onAddFiles={(files) => { void addGalleryFiles(files); }}
        onUseCamera={() => { session.startCapture(); }}
        onCancel={() => { session.finish(); router.push("/"); }}
      />
    );
  } else if (session.state.phase === "capturing" && session.state.template) {
    screen = (
      <CaptureScreen
        template={session.state.template}
        photos={session.state.photos}
        activeSlot={session.state.activeSlot}
        camera={camera}
        onCapture={async (slot, mirror, flawless, lowLight) => {
          const video = camera.videoRef.current
          if (!video) return;
          const slotDef = session.state.template!.slots[slot];
          const aspect = slotDef.w / slotDef.h;
          const bmp = await captureFrame(video, aspect, 1920, { mirror, flawless, lowLight });
          session.capturePhoto(slot, bmp);
        }}
        onCaptureFile={async (slot, file, flawless) => {
          const slotDef = session.state.template!.slots[slot];
          const aspect = slotDef.w / slotDef.h;
          const bmp = await readImageFile(file, aspect, 1920, flawless);
          session.capturePhoto(slot, bmp);
        }}
        onComplete={() => session.captureComplete()}
        onCancel={() => { camera.stop(); session.finish(); router.push("/"); }}
      />
    );
  } else if (session.state.phase === "reviewing" && session.state.template) {
    screen = (
      <ReviewScreen
        template={session.state.template}
        photos={session.state.photos as ImageBitmap[]}
        sessionCode={sessionCode}
        onRetakeAll={() => session.retakeAll()}
        onDone={() => { camera.stop(); session.finish(); }}
      />
    );
  } else {
    screen = <main className="min-h-[100dvh] flex items-center justify-center" style={{ background: "var(--bg)" }}><span className="font-mono text-[var(--muted)]">{copy.common.loading}</span></main>;
  }

  return (
    <>
      {screen}
      <Dialog open={session.idleWarning} title={copy.idle.title} onClose={session.dismissIdleWarning}>
        <div className="flex flex-col gap-4">
          <p className="font-body text-[14px] text-[var(--muted)]">{copy.idle.body}</p>
          <Button onClick={session.dismissIdleWarning} variant="primary">{copy.idle.continue}</Button>
        </div>
      </Dialog>
    </>
  );
}

/* ===== CHOOSE SCREEN (S1) ===== */
function ChooseScreen({ loadState, templates, selectedId, onSelect, onNext, onRetry }: {
  loadState: LoadState; templates: ClientTemplate[]; selectedId: string | null;
  onSelect: (id: string) => void; onNext: () => void; onRetry: () => void;
}) {
  const slotOptions = useMemo(() => {
    const set = new Set(templates.map((t) => t.slots.length));
    return Array.from(set).sort((a, b) => a - b);
  }, [templates]);
  const [slotFilter, setSlotFilter] = useState<string>("all");
  const filtered = useMemo(() => {
    if (slotFilter === "all") return templates;
    const n = Number(slotFilter);
    return templates.filter((t) => t.slots.length === n);
  }, [templates, slotFilter]);

  return (
    <main className="min-h-[100dvh] p-4 pb-28 flex flex-col items-center bg-[var(--bg)] bg-pattern-dots">
      <div className="w-full max-w-[720px] flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-col gap-3">
          <MarqueeText className="w-full" />
          <div className="flex items-center justify-between gap-3">
            <h1 className="font-display text-[20px] uppercase text-[var(--ink)]">{copy.s1.header}</h1>
            <div className="flex items-center gap-2">
              <StickerPatch tone="secondary" rotate={-4} className="hidden sm:inline-block">{copy.decor.stickers[0]}</StickerPatch>
              <BadgeVarsity>{copy.s1.stripCount(filtered.length).toUpperCase()}</BadgeVarsity>
            </div>
          </div>
          {slotOptions.length > 1 && (
            <select
              value={slotFilter}
              onChange={(e) => setSlotFilter(e.target.value)}
              aria-label={copy.s1.slotFilter}
              className="input w-auto max-w-[220px] font-mono text-[12px] px-3"
            >
              <option value="all">{copy.s1.allFrames}</option>
              {slotOptions.map((n) => (
                <option key={n} value={String(n)}>{copy.s1.photoCount(n).toUpperCase()}</option>
              ))}
            </select>
          )}
        </div>

        {/* Grid */}
        {loadState === "loading" && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 items-start">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="anim-loading rounded-[var(--radius)]" style={{ aspectRatio: "3 / 4", background: "var(--surface)", border: "var(--border)" }} />
            ))}
          </div>
        )}
        {loadState === "empty" && (
          <div className="text-center py-16 flex flex-col items-center gap-4">
            <GalleryIcon size={44} strokeWidth={2.5} className="text-[var(--muted)]" />
            <p className="font-body text-[var(--muted)]">{copy.s1.empty}</p>
          </div>
        )}
        {loadState === "error" && (
          <div className="text-center py-16 flex flex-col items-center gap-4">
            <AlertIcon size={44} strokeWidth={2.5} className="text-[var(--error)]" />
            <p className="font-body text-[var(--error)]">{copy.s1.error}</p>
            <Button variant="secondary" onClick={onRetry}>{copy.s1.retry}</Button>
          </div>
        )}
        {loadState === "ready" && filtered.length === 0 && (
          <p className="text-center py-16 font-body text-[var(--muted)]">{copy.s1.noMatch}</p>
        )}
        {loadState === "ready" && filtered.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 items-start">
            {filtered.map((t, idx) => {
              const isSelected = t.id === selectedId;
              const rotateDeg = idx % 2 === 0 ? "-1deg" : "1deg";
              return (
                <button
                  key={t.id}
                  onClick={() => onSelect(t.id)}
                  aria-pressed={isSelected}
                  className={`strip-card relative flex flex-col overflow-hidden ${isSelected ? "is-selected" : ""}`}
                  style={{ "--card-rotate": rotateDeg } as CSSProperties}
                >
                  <div
                    className="relative w-full overflow-hidden"
                    style={{ aspectRatio: `${t.canvas?.w ?? 1200} / ${t.canvas?.h ?? 3600}`, background: "var(--bg)" }}
                  >
                    <img
                      src={`/api/templates/${t.id}/overlay`}
                      alt={`${t.name}, ${t.slots.length} foto`}
                      className="w-full h-full object-contain"
                      width={t.canvas?.w ?? 1200}
                      height={t.canvas?.h ?? 3600}
                      decoding="async"
                    />
                    <span className="absolute -top-2 left-3 badge-varsity" style={{ transform: "rotate(-3deg)" }}>
                      {copy.s1.photoCount(t.slots.length).toUpperCase()}
                    </span>
                    {isSelected && (
                      <span className="absolute -bottom-2 right-3 badge-varsity" style={{ transform: "rotate(2deg)", background: "var(--accent)" }}>
                        {copy.s1.selected.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <span className="px-3 py-3 font-body text-[13px] font-medium text-[var(--ink)] truncate text-left" style={{ borderTop: "var(--border)" }}>
                    {t.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Sticky Continue */}
      <div className="fixed bottom-0 left-0 right-0 z-20 p-4" style={{ background: "var(--bg)", borderTop: "var(--border)" }}>
        <div className="max-w-[720px] mx-auto">
          <Button onClick={onNext} disabled={!selectedId} variant="primary" className="w-full" iconRight={<ChevronRightIcon size={18} strokeWidth={2.5} />}>
            {copy.s1.next}
          </Button>
        </div>
      </div>
    </main>
  );
}

/* ===== CAPTURE SCREEN (S3) ===== */
type CameraApi = ReturnType<typeof useCamera>;

function CaptureScreen({ template, photos, activeSlot, camera, onCapture, onCaptureFile, onComplete, onCancel }: {
  template: ClientTemplate; photos: (ImageBitmap | null)[]; activeSlot: number;
  camera: CameraApi;
  onCapture: (slot: number, mirror: boolean, flawless?: boolean, lowLight?: boolean) => Promise<void>;
  onCaptureFile: (slot: number, file: File, flawless?: boolean) => Promise<void>;
  onComplete: () => void; onCancel: () => void;
}) {
  const [count, setCount] = useState<number | null>(null);
  const [auto] = useState(true);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(false);
  const [snapFx, setSnapFx] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [lowLight, setLowLight] = useState(false);
  const [flawless, setFlawless] = useState(false);
  const audioRef = useRef<AudioContext | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const nextEmptySlot = photos.findIndex((p) => p === null);
  const viewSlot = template.slots[nextEmptySlot === -1 ? activeSlot : nextEmptySlot];
  const aspect = viewSlot ? viewSlot.w / viewSlot.h : 2 / 3;
  const filledCount = photos.filter(Boolean).length;

  const ensureAudio = (forceUnmuted = false) => {
    if (muted && !forceUnmuted) return null;
    if (typeof window === "undefined") return null;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!audioRef.current) audioRef.current = new Ctx();
    if (audioRef.current.state === "suspended") void audioRef.current.resume();
    return audioRef.current;
  };

  const beep = (freq: number, dur = 0.09, type: OscillatorType = "sine", gain = 0.16, forceUnmuted = false) => {
    const ctx = ensureAudio(forceUnmuted);
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      g.gain.setValueAtTime(gain, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      const t = ctx.currentTime;
      osc.start(t);
      osc.stop(t + dur);
    } catch { /* ignore */ }
  };

  const playTick = (step?: number) => {
    const freq = step === 1 ? 1046.5 : 880;
    beep(freq, 0.1, "sine", 0.18);
  };

  const playShutter = () => {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      beep(320, 0.04, "triangle", 0.18);
      beep(180, 0.07, "sine", 0.14);
      const len = Math.floor(ctx.sampleRate * 0.06);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.3));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 1800;
      const g = ctx.createGain();
      g.gain.value = 0.22;
      src.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      src.start();
    } catch { /* ignore */ }
  };

  useEffect(() => {
    if (camera.status === "idle") {
      void camera.start(undefined, { lowLight, flawless });
    } else if (camera.status === "active") {
      camera.setFeatures({ lowLight, flawless });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera.status, lowLight, flawless]);

  useEffect(() => {
    if (camera.status !== "active") return;
    const video = camera.videoRef.current;
    if (video && video.paused) void video.play().catch(() => { /* autoplay may be blocked */ });
  }, [camera.status, camera.videoRef]);

  useEffect(() => {
    if (!snapFx) return;
    const t = setTimeout(() => setSnapFx(false), 800);
    return () => clearTimeout(t);
  }, [snapFx]);

  useEffect(() => {
    if (camera.notice) {
      const t = setTimeout(() => camera.clearNotice(), 3000);
      return () => clearTimeout(t);
    }
  }, [camera, camera.notice]);

  const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

  const take = async (idx: number) => {
    if (camera.status !== "active" || !camera.videoRef.current) return;
    const mirrorAtShot = camera.mirrored;
    setBusy(true);
    try {
      ensureAudio();
      for (let c = 3; c >= 1; c--) {
        setCount(c);
        playTick(c);
        await wait(1000);
      }
      setCount(null);
      setFlash(true);
      playShutter();
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        try { navigator.vibrate(15); } catch { /* ignore */ }
      }
      try {
        await onCapture(idx, mirrorAtShot, flawless, lowLight);
        setSnapFx(true);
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
  const cameraDevices = camera.devices ?? [];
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

  return (
    <main className="min-h-[100dvh] w-full relative overflow-hidden flex flex-col bg-[var(--ink)]">
      {flash && <div className="absolute inset-0 bg-white/90 pointer-events-none z-50" aria-hidden />}

      {/* Top Bar */}
      <div className="fixed top-0 left-0 right-0 z-40 px-4 py-3 flex items-center justify-between gap-3 safe-top" style={{ background: "var(--surface)", borderBottom: "var(--border)" }}>
        {/* Left: REC + Progress Steps */}
        <div className="flex items-center gap-3">
          <Badge variant="error">REC</Badge>
          <span className="font-mono text-[12px] text-[var(--ink)] whitespace-nowrap">
            {copy.s3.progress(Math.min(filledCount + 1, template.slots.length), template.slots.length)}
          </span>
          <ProgressSteps total={template.slots.length} current={filledCount + (count !== null ? 1 : 0)} />
        </div>

        {/* Right: Mode + Camera */}
        <div className="flex items-center gap-2">
          <Badge variant={auto ? "primary" : "secondary"}>{auto ? copy.s3.auto : copy.s3.manual}</Badge>
          {showFlip && (
            <Button variant="ghost" onClick={() => void camera.switchFacing()} disabled={!canSwitch} aria-label={copy.s3.flipCamera}>
              <FlipIcon size={20} strokeWidth={2.5} />
            </Button>
          )}
          {showPickerBtn && (
            <Button variant="ghost" onClick={async () => { await camera.refreshDevices(); setPickerOpen(true); }} disabled={!canSwitch} aria-label={copy.s3.chooseCamera}>
              <CameraIcon size={20} strokeWidth={2.5} />
            </Button>
          )}
        </div>
      </div>

      {/* Camera Notice / Error */}
      {cameraNotice && (
        <div className="fixed top-[calc(env(safe-area-inset-top)+64px)] left-4 right-4 z-40 px-4 py-2" style={{ background: "var(--primary-soft)", border: "var(--border)", borderColor: "var(--primary)", borderRadius: "var(--radius)" }}>
          <p className="font-body text-[13px] text-[var(--ink)]">{cameraNotice}</p>
        </div>
      )}
      {cameraError === "in-use" && (
        <div className="fixed top-[calc(env(safe-area-inset-top)+64px)] left-4 right-4 z-40 px-4 py-3" style={{ background: "var(--error-soft)", border: "var(--border)", borderColor: "var(--error)", borderRadius: "var(--radius)" }}>
          <div className="flex items-center gap-2">
            <AlertIcon size={16} strokeWidth={2.5} className="text-[var(--error)]" />
            <span className="font-body text-[13px] text-[var(--error)]">{copy.s3.cameraInUse}</span>
          </div>
          {inUseAction && (
            <Button variant="destructive" className="mt-2" onClick={async () => {
              if (cameraMode === "desktop") { await camera.refreshDevices(); setPickerOpen(true); }
              else { await camera.switchFacing(); }
            }}>
              {inUseAction}
            </Button>
          )}
        </div>
      )}

      {/* Viewfinder */}
      <div className="relative flex-1 flex items-center justify-center px-4 py-[80px]">
        <div className="relative w-full max-w-[480px]">
          <div 
            className="relative mx-auto overflow-hidden"
            style={{
              width: `min(100%, calc(${VIEWFINDER_MAX_HEIGHT_VH}vh * ${aspect}))`,
              borderRadius: "var(--radius-lg)",
              border: "var(--border)",
              borderColor: "var(--ink)",
              background: "var(--black)",
            }}
          >
            <CropMarkCorners size={28} color="var(--surface)" inset="inset-4" />
            
            <video
              ref={camera.setVideoElement}
              autoPlay
              playsInline
              muted
              className="absolute inset-0 w-full h-full object-cover transition-[filter] duration-200"
              style={{
                transform: mirrored ? "scaleX(-1)" : "none",
                filter: [
                  lowLight ? "brightness(1.25) contrast(1.05)" : "",
                  flawless ? "brightness(1.08) contrast(1.04) saturate(1.1)" : "",
                ].filter(Boolean).join(" ") || "none",
              }}
            />
            
            {cameraStatus === "starting" && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60 z-10">
                <span className="font-body text-[14px] text-[var(--muted)]">{copy.s3.switching}</span>
              </div>
            )}

            {/* Center crosshair */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-10 h-10 border border-[var(--surface)]/30 rounded-full" />
              <div className="absolute w-[1px] h-5 bg-[var(--surface)]/30" />
              <div className="absolute w-5 h-[1px] bg-[var(--surface)]/30" />
            </div>

            {/* Countdown */}
            {count !== null && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20 anim-countdown">
                <span className="font-display text-[var(--surface)]" style={{ fontSize: "clamp(6rem, 35vmin, 14rem)", lineHeight: 1 }}>
                  {count}
                </span>
              </div>
            )}

            {/* Stiker SNAP! setelah foto berhasil diambil */}
            {snapFx && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
                <StickerPatch tone="accent" rotate={-8} className="snap-sticker">{copy.decor.snap}</StickerPatch>
              </div>
            )}
          </div>

          {/* Tray slot foto */}
          <div className="mt-6 flex justify-center">
            <div className="slot-tray">
              {template.slots.map((_, i) => {
                const filled = Boolean(photos[i]);
                const active = i === (nextIdx === -1 ? template.slots.length - 1 : nextIdx);
                return (
                  <span
                    key={i}
                    className={`slot-tray-item ${filled ? "is-filled" : ""} ${active ? "is-active" : ""}`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 pb-safe px-4 py-4 flex flex-col items-center gap-4" style={{ background: "var(--surface)", borderTop: "var(--border)" }}>
        {/* Toggles */}
        <div className="flex flex-wrap justify-center items-center gap-3">
          <Toggle checked={lowLight} onChange={setLowLight} label={copy.s3.lowLight} disabled={busy} />
          <Toggle checked={flawless} onChange={setFlawless} label={copy.s3.flawless} disabled={busy} />
          <Button variant="ghost" onClick={() => { const nextMuted = !muted; setMuted(nextMuted); if (nextMuted) { try { audioRef.current?.suspend(); } catch { /* ignore */ } } else { beep(880, 0.08, "sine", 0.14, true); } }} disabled={busy} aria-label={muted ? copy.s3.soundOff : copy.s3.soundOn}>
            {muted ? <SoundOffIcon size={18} strokeWidth={2.5} /> : <SoundOnIcon size={18} strokeWidth={2.5} />}
          </Button>
        </div>

        {/* Shutter */}
        <div className="relative">
          {snapFx && (
            <>
              <StarburstDeco size={30} className="snap-sparkle absolute -top-4 -left-6" />
              <SparkleDeco size={22} className="snap-sparkle absolute -top-6 -right-5" style={{ animationDelay: "80ms" }} />
              <SparkleDeco size={18} className="snap-sparkle absolute -bottom-4 left-1/2 -ml-2" style={{ animationDelay: "150ms" }} />
            </>
          )}
          <ArrowDeco size={34} className="absolute -left-12 top-1/2 -translate-y-1/2 rotate-[-14deg] pointer-events-none" />
          <button
            onClick={onShutter}
            disabled={busy || cameraStatus !== "active"}
            aria-label={copy.s3.shutter}
            className="relative w-22 h-22 rounded-full flex items-center justify-center transition-all duration-100 ease-[var(--ease-out)] active:scale-92 disabled:opacity-50"
            style={{
              border: "4px solid var(--ink)",
              background: "var(--surface)",
              boxShadow: "var(--shadow-lg)",
            }}
          >
            <span className="w-[70%] h-[70%] rounded-full" style={{ background: "var(--primary)", border: "2px solid var(--ink)" }} />
          </button>
        </div>

        {/* Gallery / Cancel */}
        <div className="flex items-center justify-center gap-6 w-full max-w-[400px]">
          <button onClick={() => fileRef.current?.click()} disabled={busy} className="font-body text-[13px] text-[var(--muted)] hover:text-[var(--ink)] transition-colors flex items-center gap-2 min-h-[44px]">
            <GalleryIcon size={16} strokeWidth={2.5} /> {copy.s3.gallery}
          </button>
          <button onClick={onCancel} className="font-body text-[13px] text-[var(--muted)] hover:text-[var(--ink)] transition-colors min-h-[44px]">{copy.s3.cancel}</button>
        </div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPickFile} />

        {/* Camera Picker Dialog */}
        <Dialog open={pickerOpen} title="PILIH KAMERA" onClose={() => setPickerOpen(false)}>
          <div className="flex flex-col gap-4">
            <Toggle checked={cameraPreviewMirrored} onChange={(v) => camera.setPreviewMirrored(v)} label="Mirror Preview" />
            <div className="flex flex-col gap-2 max-h-[50vh] overflow-auto">
              {cameraDevices.length === 0 && <p className="font-mono text-[12px] text-[var(--muted)]">{copy.s3.noCamera}</p>}
              {cameraDevices.map((d: MediaDeviceInfo, i: number) => {
                const active = d.deviceId === cameraActiveDeviceId;
                return (
                  <button key={d.deviceId || i} onClick={async () => { await camera.selectDevice(d.deviceId); setPickerOpen(false); }}
                    className="w-full flex items-center justify-between px-4 py-3 text-left rounded-[var(--radius)] transition-colors font-body text-[13px]"
                    style={{
                      background: active ? "var(--primary-soft)" : "transparent",
                      color: active ? "var(--ink)" : "var(--muted)",
                      border: active ? "var(--border)" : "none",
                      borderColor: "var(--primary)",
                    }}
                  >
                    <span>{deviceLabel(d, i)}</span>
                    {active && <Badge variant="primary" style={{ fontSize: "10px", padding: "2px 6px" }}>ACTIVE</Badge>}
                  </button>
                );
              })}
            </div>
          </div>
        </Dialog>
      </div>
    </main>
  );
}

/* ===== GALLERY FILL SCREEN (S3G) ===== */
function GalleryFillScreen({ template, photos, busy, error, onAddFiles, onUseCamera, onCancel }: {
  template: ClientTemplate; photos: (ImageBitmap | null)[]; busy: boolean; error: string | null;
  onAddFiles: (files: File[]) => void; onUseCamera: () => void; onCancel: () => void;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const filled = photos.filter((p) => p !== null).length;
  const total = template.slots.length;

  return (
    <main className="min-h-[100dvh] p-4 flex flex-col items-center bg-[var(--bg)] bg-pattern-dots">
      <div className="w-full max-w-[560px] flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-col items-center gap-2 text-center">
          <Badge variant="secondary">GALLERY MODE</Badge>
          <h1 className="font-display" style={{ fontSize: "clamp(28px, 6vw, 40px)" }}>
            Isi Bingkai
          </h1>
          <p className="font-body text-[14px] text-[var(--muted)]">{copy.s3g.subtitle}</p>
        </div>

        {/* Strip Preview */}
        <Card variant="strip" className="overflow-hidden" style={{ borderRadius: "var(--radius-lg)" }}>
          <CropMarkCorners size={24} color="var(--ink)" inset="inset-0" />
          <StripPreview template={template} photos={photos} />
          <div className="px-4 py-3 flex justify-between border-t border-[var(--ink)]" style={{ borderStyle: "dashed" }}>
            <span className="font-mono text-[11px] text-[var(--muted)]">{copy.brand}</span>
            <span className="font-mono text-[11px] text-[var(--muted)]">{filled} / {total}</span>
          </div>
        </Card>

        {busy && <p className="font-mono text-[12px] text-[var(--primary)] text-center">{copy.s3g.reading}</p>}
        {error && <p className="font-mono text-[12px] text-[var(--error)] text-center">{error}</p>}

        <div className="flex flex-col gap-3">
          <Button onClick={() => fileRef.current?.click()} disabled={busy || filled >= total} variant="primary" className="w-full" iconLeft={<CameraIcon size={18} strokeWidth={2.5} />}>
            {copy.s3g.add}
          </Button>
          <Button onClick={onUseCamera} disabled={busy} variant="secondary" className="w-full" iconLeft={<FlipIcon size={18} strokeWidth={2.5} />}>
            {copy.s3g.useCamera}
          </Button>
          <Button onClick={onCancel} disabled={busy} variant="ghost" className="w-full">
            {copy.s3g.cancel}
          </Button>
        </div>
        <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" aria-label={copy.s3g.add} onChange={(e) => { const files = e.target.files ? Array.from(e.target.files) : []; e.target.value = ""; if (files.length) onAddFiles(files); }} />
      </div>
    </main>
  );
}

/* ===== REVIEW SCREEN (S4) ===== */
function ReviewScreen({ template, photos, sessionCode, onRetakeAll, onDone }: {
  template: ClientTemplate; photos: ImageBitmap[]; sessionCode: string; onRetakeAll: () => void; onDone: () => void;
}) {
  const [canvasEl, setCanvasEl] = useState<HTMLCanvasElement | null>(null);
  const [serial] = useState(() => String(Math.floor(Math.random() * 9000) + 1000));
  const [dateLabel] = useState(() => {
    const d = new Date();
    const jakarta = new Date(d.getTime() + 7 * 60 * 60 * 1000);
    const dd = String(jakarta.getUTCDate()).padStart(2, "0");
    const mm = String(jakarta.getUTCMonth() + 1).padStart(2, "0");
    const yyyy = jakarta.getUTCFullYear();
    return `${dd}/${mm}/${yyyy}`;
  });
  const [confettiKey, setConfettiKey] = useState(0);
  const [qrOpen, setQrOpen] = useState(false);
  const [qrBusy, setQrBusy] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [printSrc, setPrintSrc] = useState<string | null>(null);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const trackDownloadEvent = (exportMethod: "png" | "jpg" | "share" | "qr") => {
    trackEvent({ event_type: "photo_downloaded", template_id: template.id, export_method: exportMethod, session_code: sessionCode });
  };

  const doDownload = async (fmt: "png" | "jpeg") => {
    if (!canvasEl) return;
    trackDownloadEvent(fmt === "jpeg" ? "jpg" : "png");
    setConfettiKey((k) => k + 1);
    const blob = await exportBlob(canvasEl, fmt, 0.92);
    downloadBlob(blob, `photobooth-${template.id}.${fmt === "jpeg" ? "jpg" : "png"}`);
  };
  const doShare = async () => { if (!canvasEl) return; trackDownloadEvent("share"); const blob = await exportBlob(canvasEl, "png"); await shareFile(blob, `photobooth-${template.id}.png`); };
  const doPrint = () => {
    if (!canvasEl) return;
    setPrintSrc(canvasEl.toDataURL("image/png"));
  };
  const doQrShare = async () => {
    if (!canvasEl) return;
    setQrOpen(true); setQrBusy(true); setQrError(null);
    try {
      trackDownloadEvent("qr");
      const blob = await exportBlob(canvasEl, "png");
      const form = new FormData(); form.append("file", blob, `photobooth-${template.id}.png`);
      const res = await fetch("/api/share", { method: "POST", body: form });
      const data = (await res.json().catch(() => ({}))) as { url?: string; expiresAt?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || copy.s4.qrError);
      const { default: QRCode } = await import("qrcode");
      const qr = await QRCode.toDataURL(data.url, { width: 320, margin: 1, errorCorrectionLevel: "M" });
      setQrUrl(data.url); setQrDataUrl(qr);
    } catch (e) { setQrError(e instanceof Error && e.message ? e.message : copy.s4.qrError); } finally { setQrBusy(false); }
  };

  return (
    <main className="relative min-h-[100dvh] p-4 pb-64 flex flex-col items-center bg-[var(--bg)] bg-pattern-dots overflow-hidden">
      <JerseyNumberDeco number={serial} className="absolute top-24 right-2 select-none" />
      <div className="relative w-full max-w-[640px] flex flex-col gap-5 flex-1 z-10">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="font-display text-[18px] uppercase text-[var(--ink)]">{copy.s4.keepsake}</h1>
          <div className="flex items-center gap-2">
            <ScoreboardDeco label={copy.decor.scoreboardLabel} value={dateLabel} />
            <span className="font-mono text-[11px] text-[var(--ink)] whitespace-nowrap">SHOT #{serial}</span>
          </div>
        </div>

        {/* Strip Result */}
        <div className="relative">
          <CircleDeco size={96} className="absolute -left-6 -bottom-8 opacity-80 pointer-events-none" />
          <Card variant="strip" className="relative overflow-hidden" style={{ borderRadius: "var(--radius-lg)" }}>
            <CropMarkCorners size={28} color="var(--ink)" inset="inset-0" />
            <StripPreview template={template} photos={photos} onCanvas={setCanvasEl} />
          </Card>
          <TapeDeco className="absolute -top-3 -left-4 -z-10" style={{ transform: "rotate(-8deg)" }} />
          <SparkleDeco size={26} className="absolute -top-3 -right-2" />
          <SquiggleDeco className="absolute -bottom-5 right-6" style={{ transform: "rotate(-5deg)" }} />
          {confettiKey > 0 && <Confetti key={confettiKey} count={16} className="absolute inset-0 overflow-visible" />}
        </div>

        {/* Action Bar */}
        <div className="fixed bottom-0 left-0 right-0 z-40 pb-safe px-4 py-4 flex flex-col gap-3" style={{ background: "var(--surface)", borderTop: "var(--border)" }}>
          <div className="flex flex-col gap-2 max-w-[560px] mx-auto">
            <Button onClick={doDownload.bind(null, "png")} variant="primary" className="w-full" iconLeft={<DownloadIcon size={18} strokeWidth={2.5} />}>
              {copy.s4.download}
            </Button>
            <div className="flex gap-2">
              {canShare && (
                <Button onClick={doShare} variant="secondary" className="flex-1" iconLeft={<ShareIcon size={18} strokeWidth={2.5} />}>
                  {copy.s4.share}
                </Button>
              )}
              <Button onClick={doQrShare} variant="secondary" className="flex-1" iconLeft={<QRIcon size={18} strokeWidth={2.5} />}>
                {copy.s4.qrShare}
              </Button>
            </div>
            <Button onClick={doPrint} variant="secondary" className="w-full" iconLeft={<PrintIcon size={18} strokeWidth={2.5} />}>
              {copy.s4.print}
            </Button>
            <div className="flex gap-2">
              <Button onClick={doDownload.bind(null, "png")} variant="ghost" className="flex-1">{copy.s4.png}</Button>
              <Button onClick={doDownload.bind(null, "jpeg")} variant="ghost" className="flex-1">{copy.s4.jpg}</Button>
            </div>
            <Button onClick={onRetakeAll} variant="destructive" className="w-full">
              {copy.s4.retakeAll}
            </Button>
            <Button onClick={onDone} variant="ghost" className="w-full">
              {copy.s4.done}
            </Button>
          </div>
        </div>

        {/* QR Dialog */}
        <Dialog open={qrOpen} title={copy.s4.qrTitle} onClose={() => setQrOpen(false)}>
          <div className="flex flex-col gap-4 items-center">
            {qrBusy ? (
              <div className="flex flex-col gap-3 items-center">
                <QRIcon size={32} strokeWidth={2.5} className="text-[var(--ink)] anim-loading" />
                <p className="font-mono text-[12px] text-[var(--muted)]">{copy.s4.qrCreating}</p>
              </div>
            ) : qrError ? (
              <div className="text-center">
                <AlertIcon size={32} strokeWidth={2.5} className="text-[var(--error)]" />
                <p className="font-mono text-[12px] text-[var(--error)] mt-2">{qrError}</p>
                <Button variant="destructive" onClick={doQrShare} className="mt-4">{copy.common.retry}</Button>
              </div>
            ) : qrDataUrl ? (
              <div className="flex flex-col gap-3 items-center">
                <div className="p-4" style={{ background: "#fff", borderRadius: "var(--radius)", border: "var(--border)" }}>
                  <img src={qrDataUrl} alt="QR code" className="w-64 h-64" />
                </div>
                <p className="font-mono text-[11px] text-[var(--muted)]">{copy.s4.qrNote}</p>
                {qrUrl && (
                  <Button variant="secondary" onClick={() => window.open(qrUrl!, "_blank")} iconLeft={<ChevronRightIcon size={16} strokeWidth={2.5} />}>
                    {copy.s4.qrOpenLink}
                  </Button>
                )}
              </div>
            ) : null}
          </div>
        </Dialog>

        {/* Render khusus cetak: hanya strip hasil yang tampil di dialog print. */}
        {printSrc && (
          <div className="print-area">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={printSrc}
              alt={copy.s4.keepsake}
              onLoad={() => {
                const clear = () => setPrintSrc(null);
                window.addEventListener("afterprint", clear, { once: true });
                window.print();
                window.setTimeout(clear, 60000);
              }}
            />
          </div>
        )}
      </div>
    </main>
  );
}

/* ===== DONE SCREEN ===== */
function DoneScreen({ onAgain }: { onAgain: () => void }) {
  return (
    <main className="relative min-h-[100dvh] p-6 flex flex-col items-center justify-center bg-[var(--bg)] bg-pattern-dots overflow-hidden">
      <Confetti count={18} className="fixed inset-0 z-0" />
      <Card variant="default" className="relative z-10 text-center p-8 max-w-[400px]" style={{ borderRadius: "var(--radius-lg)" }}>
        <Badge variant="secondary">SESSION COMPLETE</Badge>
        <h1 className="font-display uppercase mb-2" style={{ fontSize: "clamp(24px, 5vw, 36px)" }}>
          {copy.s5.title}
        </h1>
        <p className="font-mono text-[12px] text-[var(--muted)] mb-4">{copy.s5.note}</p>
        <StickerPatch tone="accent" rotate={-6} className="mb-6">{copy.decor.stickers[4]}</StickerPatch>
        <Button onClick={onAgain} variant="primary" className="w-full" iconRight={<ChevronRightIcon size={18} strokeWidth={2.5} />}>
          {copy.s5.again}
        </Button>
      </Card>
    </main>
  );
}

/* ===== STRIP PREVIEW COMPONENT ===== */
function StripPreview({ template, photos, onCanvas }: {
  template: ClientTemplate; photos: (ImageBitmap | null)[]; onCanvas?: (canvas: HTMLCanvasElement | null) => void;
}) {
  const [overlay, setOverlay] = useState<ImageBitmap | null>(null);
  const [baseLayer, setBaseLayer] = useState<ImageBitmap | null>(null);
  const [canvasEl, setCanvasEl] = useState<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let alive = true;
    loadOverlay(`/api/templates/${template.id}/overlay`).then(o => { if (alive) setOverlay(o); }).catch(() => {});
    if (template.baseLayerKey) {
      loadOverlay(`/api/templates/${template.id}/overlay?layer=base`).then(o => { if (alive) setBaseLayer(o); }).catch(() => {});
    }
    return () => {
      alive = false;
      setOverlay((prev) => { if (prev) { try { prev.close(); } catch { /* ignore */ } } return null; });
      setBaseLayer((prev) => { if (prev) { try { prev.close(); } catch { /* ignore */ } } return null; });
    };
  }, [template.id, template.baseLayerKey]);

  useEffect(() => {
    if (!overlay) return;
    if (template.baseLayerKey && !baseLayer) return;
    const c = renderStrip(template, photos, overlay, { scale: 1, baseLayer });
    const frame = requestAnimationFrame(() => {
      setCanvasEl(c);
      onCanvas?.(c);
    });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overlay, baseLayer, template, photos]);

  if (!canvasEl || !overlay) {
    return <div className="anim-loading rounded-[var(--radius)] aspect-[3/4] w-full" style={{ background: "var(--surface)", border: "var(--border)" }} />;
  }
  return <Preview canvas={canvasEl} />;
}

function Preview({ canvas }: { canvas: HTMLCanvasElement }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || !canvas) return;
    node.innerHTML = "";
    node.appendChild(canvas);
    return () => { if (node) node.innerHTML = ""; };
  }, [canvas]);
  return <div className="w-full" ref={ref} />;
}