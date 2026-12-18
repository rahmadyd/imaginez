"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { copy } from "@/lib/copy";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import type { ClientTemplate } from "@/features/templates/schema";
import { exportBlob, downloadBlob, shareFile } from "@/features/compositor/render";
import { Sunburst, SpotlightBeams, GrainOverlay, FiligreeCorners, TheatreDivider, MarqueeStrip, RibbonBadge } from "@/components/ornaments/TheatreOrnaments";
import { trackEvent } from "@/lib/track-client";
import { StripPreview } from "@/features/booth/StripPreview";

export function ReviewScreen({ template, photos, sessionCode, onRetakeSlot, onRetakeAll, onDone }: {
  template: ClientTemplate; photos: ImageBitmap[]; sessionCode: string; onRetakeSlot: (s: number) => void; onRetakeAll: () => void; onDone: () => void;
}) {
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
    <main className="min-h-[100dvh] bg-paper text-ink p-4 flex justify-center relative overflow-hidden">
      <Sunburst className="opacity-60" />
      <SpotlightBeams />
      <GrainOverlay />
      <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse 50% 40% at 50% 30%, rgba(212,175,55,0.09) 0%, transparent 70%)" }} />
      <div className="relative w-full max-w-[560px] flex flex-col gap-4">
        <header className="text-center mb-1 flex flex-col items-center gap-2">
          <RibbonBadge>Babak III</RibbonBadge>
          <h1 className="font-display text-xl text-gold tracking-wide">{copy.s4.keepsake}</h1>
          <TheatreDivider className="max-w-[260px]" />
        </header>
        <div className="relative border border-brass p-[2px] bg-paper-2/50">
          <FiligreeCorners size={30} inset="inset-1" />
          <div className="border border-brass/40 p-3 relative">
            <div className="flex gap-3">
              <div className="hidden sm:flex items-center justify-center border-r border-dashed border-brass/40 pr-3">
                <span className="font-body text-[10px] uppercase tracking-[0.3em] text-gold/80" style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}>SATU ORANG ★ SATU ORANG</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="border-b border-dashed border-brass/50 pb-2 mb-3 flex justify-between font-mono text-[11px] text-ink-2">
                  <span>SATU ORANG · No. {serial}</span>
                  <span>{dateLabel}</span>
                </div>
                <MarqueeStrip count={8} className="mb-2 px-1" />
                <StripPreview template={template} photos={photos} onCanvas={setPreviewCanvas} />
                <div className="border-t border-dashed border-brass/50 mt-3 pt-2 flex justify-between font-body text-[10px] uppercase tracking-[0.18em] text-ink-2">
                  <span>{copy.brand}</span>
                  <span>{copy.s4.slots(template.slots.length)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {photos.map((_, i) => (
            <button key={i} onClick={() => onRetakeSlot(i)} className="border border-brass/50 bg-paper-2 py-2 font-body text-[11px] uppercase tracking-[0.12em] text-ink-2 hover:text-ink hover:border-brass">{copy.s4.retakeOne} {i + 1}</button>
          ))}
        </div>
        <Button disabled={!canvasEl} onClick={() => doDownload("png")} className="w-full">{copy.s4.download}</Button>
        <div className="flex gap-4 justify-center flex-wrap font-body text-xs uppercase tracking-[0.14em] text-ink-2">
          <button onClick={() => doDownload("jpeg")} className="underline underline-offset-4 hover:text-ink">{copy.s4.jpg}</button>
          {canShare && <button onClick={doShare} className="underline underline-offset-4 hover:text-ink">{copy.s4.share}</button>}
          <button onClick={() => { setQrOpen(true); setQrError(null); setQrDataUrl(null); }} disabled={qrBusy || !canvasEl} className="underline underline-offset-4 hover:text-ink disabled:opacity-50">{copy.s4.qrShare}</button>
        </div>
        <Button variant="secondary" onClick={doPrint} disabled={printing || !canvasEl} className="w-full">{copy.s4.print}</Button>
        <Button variant="secondary" onClick={onRetakeAll} className="w-full">{copy.s4.retakeAll}</Button>
        <button onClick={onDone} className="font-body text-xs uppercase tracking-[0.16em] underline underline-offset-4 py-2 text-ink-2 hover:text-ink">{copy.s4.done}</button>
      </div>
      <Dialog open={qrOpen} title={copy.s4.qrTitle} onClose={() => setQrOpen(false)}>
        <div className="flex flex-col gap-3 items-center text-center">
          {!qrBusy && !qrDataUrl && <>
            <p className="font-body text-sm">{copy.s4.qrConsent}</p>
            <Button onClick={doQrShare}>{copy.s4.qrConfirm}</Button>
          </>}
          {qrBusy && <p className="font-body text-sm text-ink-2">{copy.s4.qrCreating}</p>}
          {!qrBusy && qrError && <p className="font-body text-sm text-gold">{qrError}</p>}
          {!qrBusy && !qrError && qrDataUrl && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrDataUrl} alt={copy.s4.qrTitle} className="w-[220px] h-[220px] border border-brass/40 bg-paper" width={220} height={220} decoding="async" />
              <p className="font-body text-xs text-ink-2">{copy.s4.qrNote}</p>
              {qrExpiresAt && <p className="font-mono text-[11px] text-ink-2">Berlaku sampai {new Date(new Date(qrExpiresAt).getTime() + 7 * 60 * 60 * 1000).toUTCString().slice(17, 22)} WIB</p>}
              {qrUrl && <a href={qrUrl} target="_blank" rel="noreferrer" className="font-body text-xs uppercase tracking-[0.14em] underline underline-offset-4 text-gold hover:text-ink">{copy.s4.qrOpenLink}</a>}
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
