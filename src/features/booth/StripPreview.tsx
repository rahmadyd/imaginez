"use client";

import { useEffect, useRef, useState } from "react";
import type { ClientTemplate } from "@/features/templates/schema";
import { renderStrip } from "@/features/compositor/render";
import { overlayUrl } from "@/features/templates/overlay-url";
import { loadOverlay } from "@/features/compositor/load";

export function StripPreview({ template, photos, onCanvas }: {
  template: ClientTemplate; photos: (ImageBitmap | null)[]; onCanvas?: (canvas: HTMLCanvasElement | null) => void;
}) {
  const [overlay, setOverlay] = useState<ImageBitmap | null>(null);
  const [baseLayer, setBaseLayer] = useState<ImageBitmap | null>(null);
  const [canvasEl, setCanvasEl] = useState<HTMLCanvasElement | null>(null);

  const overlaySrc = overlayUrl(template);
  const baseSrc = template.baseLayerKey ? overlayUrl(template, true) : null;
  useEffect(() => {
    let alive = true;
    loadOverlay(overlaySrc).then(o => { if (alive) setOverlay(o); else o.close(); }).catch(() => {});
    if (baseSrc) {
      loadOverlay(baseSrc).then(o => { if (alive) setBaseLayer(o); else o.close(); }).catch(() => {});
    }
    return () => {
      alive = false;
      setOverlay((prev) => { if (prev) { try { prev.close(); } catch { /* ignore */ } } return null; });
      setBaseLayer((prev) => { if (prev) { try { prev.close(); } catch { /* ignore */ } } return null; });
    };
  }, [overlaySrc, baseSrc]);

  useEffect(() => {
    if (!overlay) return;
    if (template.baseLayerKey && !baseLayer) return;
    const c = renderStrip(template, photos, overlay, { scale: 1, baseLayer });
    const frame = requestAnimationFrame(() => {
      setCanvasEl(c);
      onCanvas?.(c);
    });
    return () => { cancelAnimationFrame(frame); c.width = c.height = 0; };
  }, [overlay, baseLayer, template, photos, onCanvas]);

  if (!canvasEl || !overlay) {
    return <div className="bg-paper animate-pulse border border-brass/20" style={{ aspectRatio: `${template.canvas.w} / ${template.canvas.h}` }} />;
  }
  const strip = <Preview canvas={canvasEl} />;
  return onCanvas ? <div className="strip-printer">{strip}</div> : strip;
}

function Preview({ canvas }: { canvas: HTMLCanvasElement }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.innerHTML = "";
    canvas.setAttribute("style", "max-width:100%;height:auto;display:block;");
    el.appendChild(canvas);
  }, [canvas]);
  return <div ref={ref} className="overflow-hidden" />;
}
