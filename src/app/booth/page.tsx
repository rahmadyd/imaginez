"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { copy } from "@/lib/copy";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { PermissionScreen } from "@/components/PermissionScreen";
import { useSession } from "@/features/session/store";
import type { ClientTemplate } from "@/features/templates/schema";
import { useCamera } from "@/features/camera/useCamera";
import { captureFrame, readImageFile } from "@/features/camera/capture";
import { isInAppBrowser } from "@/features/camera/errors";
import { trackEvent } from "@/lib/track-client";
import { ChooseScreen } from "@/features/booth/ChooseScreen";
import { CaptureScreen } from "@/features/booth/CaptureScreen";
import { GalleryFillScreen } from "@/features/booth/GalleryFillScreen";
import { ReviewScreen } from "@/features/booth/ReviewScreen";
import { DoneScreen } from "@/features/booth/DoneScreen";

type LoadState = "loading" | "ready" | "empty" | "error";
const PAGE_VIEW_KEY = "pb_page_view_tracked";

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

  useEffect(() => {
    if (session.state.phase === "reviewing" && session.state.template && sessionCompletedTrackedFor.current !== sessionCode) {
      sessionCompletedTrackedFor.current = sessionCode;
      trackEvent({
        event_type: "session_completed",
        template_id: session.state.template.id,
        session_code: sessionCode,
      });
    }
  }, [session.state.phase, session.state.template, sessionCode]);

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
        onCapture={async (slot, mirror, flawless) => {
          const video = camera.videoRef.current
          if (!video) return;
          const slotDef = session.state.template!.slots[slot];
          const aspect = slotDef.w / slotDef.h;
          const bmp = await captureFrame(video, aspect, 1920, { mirror, flawless });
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
        onRetakeSlot={(slot) => session.retakeSlot(slot)}
        onRetakeAll={() => session.retakeAll()}
        onDone={() => { camera.stop(); session.finish(); }}
      />
    );
  } else {
    screen = <main className="min-h-[100dvh] bg-paper flex items-center justify-center"><p className="font-mono text-ink-2">{copy.common.loading}</p></main>;
  }

  return (
    <>
      {screen}
      <Dialog open={session.idleWarning} title={copy.idle.title} onClose={session.dismissIdleWarning}>
        <div className="flex flex-col gap-4">
          <p className="font-body text-sm text-ink-2">{copy.idle.body}</p>
          <Button onClick={session.dismissIdleWarning}>{copy.idle.continue}</Button>
        </div>
      </Dialog>
    </>
  );
}
