"use client";

import { useRef } from "react";
import { copy } from "@/lib/copy";
import { Button } from "@/components/Button";
import type { ClientTemplate } from "@/features/templates/schema";
import { Sunburst, SpotlightBeams, GrainOverlay, FiligreeCorners, TheatreDivider, RibbonBadge } from "@/components/ornaments/TheatreOrnaments";
import { StripPreview } from "@/features/booth/StripPreview";

export function GalleryFillScreen({ template, photos, busy, error, onAddFiles, onUseCamera, onCancel }: {
  template: ClientTemplate; photos: (ImageBitmap | null)[]; busy: boolean; error: string | null;
  onAddFiles: (files: File[]) => void; onUseCamera: () => void; onCancel: () => void;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const filled = photos.filter((p) => p !== null).length;
  const total = template.slots.length;

  return (
    <main className="min-h-[100dvh] bg-paper text-ink p-4 flex justify-center relative overflow-hidden">
      <Sunburst className="opacity-60" />
      <SpotlightBeams />
      <GrainOverlay />
      <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse 50% 40% at 50% 30%, rgba(212,175,55,0.09) 0%, transparent 70%)" }} />
      <div className="relative w-full max-w-[560px] flex flex-col gap-4">
        <header className="text-center mb-1 flex flex-col items-center gap-2">
          <RibbonBadge>Babak II</RibbonBadge>
          <h1 className="font-display text-xl text-gold tracking-wide">{copy.s3g.title}</h1>
          <TheatreDivider className="max-w-[260px]" />
          <p className="font-body text-xs text-ink-2">{copy.s3g.subtitle}</p>
        </header>
        <div className="relative border border-brass p-[2px] bg-paper-2/50">
          <FiligreeCorners size={30} inset="inset-1" />
          <div className="border border-brass/40 p-3 relative">
            <StripPreview template={template} photos={photos} />
            <div className="border-t border-dashed border-brass/50 mt-3 pt-2 flex justify-between font-body text-[10px] uppercase tracking-[0.18em] text-ink-2">
              <span>{copy.brand}</span>
              <span>{copy.s3g.progress(filled, total)}</span>
            </div>
          </div>
        </div>
        {busy && <p className="font-mono text-xs text-ink-2 text-center">{copy.s3g.reading}</p>}
        {error && <p className="font-mono text-xs text-gold text-center">{error}</p>}
        <Button onClick={() => fileRef.current?.click()} disabled={busy || filled >= total} className="w-full">{copy.s3g.add}</Button>
        <Button variant="secondary" onClick={onUseCamera} disabled={busy} className="w-full">{copy.s3g.useCamera}</Button>
        <button onClick={onCancel} disabled={busy} className="font-body text-xs uppercase tracking-[0.16em] underline underline-offset-4 py-2 text-ink-2 hover:text-ink disabled:opacity-50">{copy.s3g.cancel}</button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          aria-label={copy.s3g.add}
          onChange={(e) => {
            const files = e.target.files ? Array.from(e.target.files) : [];
            e.target.value = "";
            if (files.length) onAddFiles(files);
          }}
        />
      </div>
    </main>
  );
}
