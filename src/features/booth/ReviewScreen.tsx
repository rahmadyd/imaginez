"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { copy } from "@/lib/copy";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import type { ClientTemplate } from "@/features/templates/schema";
import { exportBlob, downloadBlob, shareFile } from "@/features/compositor/render";
import { Sunburst, SpotlightBeams, GrainOverlay, TheatreDivider, RibbonBadge } from "@/components/ornaments/TheatreOrnaments";
import { trackEvent } from "@/lib/track-client";
import { PhotoPrinter } from "./PhotoPrinter";
import { StripPreview } from "@/features/booth/StripPreview";

export function ReviewScreen({ template, photos, sessionCode, onRetakeSlot, onRetakeAll, onDone }: {
  template: ClientTemplate; photos: ImageBitmap[]; sessionCode?: string; onRetakeSlot?: (s: number) => void; onRetakeAll: () => void; onDone: () => void;
}) {
  const [retakeOpen, setRetakeOpen] = useState(false);
  const [canvasEl, setCanvasEl] = useState<HTMLCanvasElement | null>(null);
  const setPreviewCanvas = useCallback((c: HTMLCanvasElement | null) => setCanvasEl(c), []);
  const [serial] = useState(() => String(Math.floor(Math.random() * 9000) + 1000));
  const [dateLabel] = useState(() => {
    const d = new Date();
    // Jakarta time (WIB = UTC+7)
    const jakarta = new Date(d.getTime() + 7 * 60 * 60 * 1000);
    const dd = String(jakarta.getUTCDate()).padStart(2, "0");
    const mm = String(jakarta.getUTCMonth() + 1).padStart(2, "0");
    const yyyy = jakarta.getUTCFullYear();
    return `${dd}/${mm}/${yyyy}`;
  });
  const [qrOpen, setQrOpen] = useState(false);
  const [qrBusy, setQrBusy] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrExpiresAt, setQrExpiresAt] = useState<string | null>(null);
  const [printSrc, setPrintSrc] = useState<string | null>(null);
  const [printing, setPrinting] = useState(false);
  const printUrlRef = useRef<string | null>(null);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const cleanupPrint = useCallback(() => {
    if (printUrlRef.current) {
      URL.revokeObjectURL(printUrlRef.current);
      printUrlRef.current = null;
    }
    setPrintSrc(null);
    setPrinting(false);
  }, []);

  useEffect(() => {
    window.addEventListener("afterprint", cleanupPrint);
    return () => {
      window.removeEventListener("afterprint", cleanupPrint);
      if (printUrlRef.current) {
        URL.revokeObjectURL(printUrlRef.current);
        printUrlRef.current = null;
      }
    };
  }, [cleanupPrint]);

  const doPrint = () => {
    if (!canvasEl || printing) return;
    setPrinting(true);
    canvasEl.toBlob((blob) => {
      if (!blob) { setPrinting(false); return; }
      const url = URL.createObjectURL(blob);
      printUrlRef.current = url;
      setPrintSrc(url);
    }, "image/png");
  };

  const onPrintImageLoad = () => {
    window.print();
    cleanupPrint();
  };

  const trackDownloadEvent = (exportMethod: "png" | "jpg" | "share" | "qr") => {
    if (!sessionCode) return;
    trackEvent({
      event_type: "photo_downloaded",
      template_id: template.id,
      export_method: exportMethod,
      session_code: sessionCode,
    });
  };

  const doDownload = async (fmt: "png" | "jpeg") => {
    if (!canvasEl) return;
    trackDownloadEvent(fmt === "jpeg" ? "jpg" : "png");
    const blob = await exportBlob(canvasEl, fmt, 0.92);
    downloadBlob(blob, `photobooth-${template.id}.${fmt === "jpeg" ? "jpg" : "png"}`);
  };
  const doShare = async () => {
    if (!canvasEl) return;
    trackDownloadEvent("share");
    const blob = await exportBlob(canvasEl, "png");
    await shareFile(blob, `photobooth-${template.id}.png`);
  };
  const doQrShare = async () => {
    if (!canvasEl) return;
    setQrOpen(true);
    setQrBusy(true);
    setQrError(null);
    try {
      trackDownloadEvent("qr");
      const blob = await exportBlob(canvasEl, "png");
      const form = new FormData();
      form.append("file", blob, `photobooth-${template.id}.png`);
      const res = await fetch("/api/share", { method: "POST", body: form });
      const data = (await res.json().catch(() => ({}))) as { url?: string; expiresAt?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || copy.s4.qrError);
      // Pustaka QR dimuat saat tombol ditekan, bukan di bundel awal halaman.
      const { default: QRCode } = await import("qrcode");
      const qr = await QRCode.toDataURL(data.url, { width: 320, margin: 1, errorCorrectionLevel: "M" });
      setQrUrl(data.url);
      setQrDataUrl(qr);
      setQrExpiresAt(typeof data.expiresAt === "string" ? data.expiresAt : null);
    } catch {
      setQrUrl(null);
      setQrDataUrl(null);
      setQrExpiresAt(null);
      setQrError(copy.s4.qrError);
    } finally {
      setQrBusy(false);
    }
  };

  return (
    <main className="min-h-[100dvh] bg-paper text-ink p-4 flex justify-center relative overflow-clip">
      <Sunburst className="opacity-60" />
      <SpotlightBeams />
      <GrainOverlay />
      <div className="relative w-full review-stage grid">
        <div className="review-ticket">
          <PhotoPrinter />
          <StripPreview template={template} photos={photos} onCanvas={setPreviewCanvas} />
        </div>
        <div className="review-actions flex flex-col gap-3">
        <header className="text-center flex flex-col items-center gap-2 col-span-full">
          <RibbonBadge>{copy.s4.act}</RibbonBadge>
          <h1 className="font-display text-3xl text-gold tracking-wide">{copy.s4.keepsake}</h1>
          <TheatreDivider className="max-w-[260px]" />
        </header>
        <div className="flex justify-between text-xs text-ink-2 font-mono">
          <span>{copy.s4.number(serial)}</span><span>{dateLabel}</span>
        </div>
        <Button disabled={!canvasEl} onClick={() => doDownload("png")} className="w-full">{copy.s4.download}</Button>
        <div className="flex gap-2 justify-center flex-wrap">
          <button onClick={() => doDownload("jpeg")} className="action action-secondary action-compact flex-1">{copy.s4.jpg}</button>
          {canShare && <button onClick={doShare} className="action action-secondary action-compact flex-1">{copy.s4.share}</button>}
          <button onClick={doQrShare} disabled={qrBusy || !canvasEl} className="action action-secondary action-compact flex-1">{copy.s4.qrShare}</button>
        </div>
        <p className="text-center font-body text-xs text-ink-2">{copy.s4.qrConsent}</p>
        <Button variant="secondary" onClick={doPrint} disabled={printing || !canvasEl} className="w-full">{copy.s4.print}</Button>
        <Button variant="secondary" onClick={() => setRetakeOpen(true)} className="w-full">{copy.s4.retake}</Button>
        <button onClick={onDone} className="action action-tertiary">{copy.s4.done}</button>
        </div>
      </div>
      <Dialog open={retakeOpen} title={copy.s4.retake} onClose={() => setRetakeOpen(false)}>
        <div className="flex flex-col gap-3 max-h-[var(--review-options-height)] overflow-auto">
          {onRetakeSlot ? (
            <div className="grid grid-cols-2 gap-2">
              {photos.map((_, i) => (
                <Button key={i} variant="secondary" onClick={() => onRetakeSlot(i)}>
                  {copy.s4.retakeOne} {i + 1}
                </Button>
              ))}
            </div>
          ) : <p className="font-body text-sm">{copy.ldr.restartNote}</p>}
          <Button onClick={onRetakeAll}>{onRetakeSlot ? copy.s4.retakeAll : copy.ldr.again}</Button>
        </div>
      </Dialog>
      <Dialog open={qrOpen} title={copy.s4.qrTitle} onClose={() => setQrOpen(false)}>
        <div className="flex flex-col gap-3 items-center text-center">
          {qrBusy && <p className="font-body text-sm text-ink-2">{copy.s4.qrCreating}</p>}
          {!qrBusy && qrError && <p className="font-body text-sm text-gold">{qrError}</p>}
          {!qrBusy && !qrError && qrDataUrl && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrDataUrl} alt={copy.s4.qrTitle} className="w-[220px] h-[220px] border border-brass/40 bg-paper" width={220} height={220} decoding="async" />
              <p className="font-body text-xs text-ink-2">{copy.s4.qrNote}</p>
              {qrExpiresAt && <p className="font-mono text-[11px] text-ink-2">Berlaku sampai {new Date(new Date(qrExpiresAt).getTime() + 7 * 60 * 60 * 1000).toUTCString().slice(17, 22)} WIB</p>}
              {qrUrl && <a href={qrUrl} target="_blank" rel="noreferrer" className="action action-tertiary">{copy.s4.qrOpenLink}</a>}
            </>
          )}
        </div>
      </Dialog>
      {printSrc && typeof document !== "undefined"
        ? createPortal(
            <div id="print-strip">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={printSrc}
                alt=""
                width={canvasEl?.width ?? template.canvas.w}
                height={canvasEl?.height ?? template.canvas.h}
                onLoad={onPrintImageLoad}
              />
            </div>,
            document.body
          )
        : null}
    </main>
  );
}
