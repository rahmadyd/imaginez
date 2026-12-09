"use client";

import { useRef } from "react";
import { copy } from "@/lib/copy";
import { Button, Card, Divider, Badge, CameraIcon, GalleryIcon, AlertIcon } from "@/components/ornaments/TheatreOrnaments";

type Props = {
  onAllow: () => void;
  onGalleryFiles: (files: File[]) => void;
  error: string | null;
  onRetry: () => void;
  hint?: string | null;
  altActionLabel?: string | null;
  onAltAction?: () => void;
  galleryError?: string | null;
};

export function PermissionScreen({ onAllow, onGalleryFiles, error, onRetry, hint, altActionLabel, onAltAction, galleryError }: Props) {
  const fileRef = useRef<HTMLInputElement | null>(null);

  return (
    <main className="min-h-[100dvh] p-6 flex flex-col items-center justify-center bg-[var(--bg)]">
      <Card variant="default" className="w-full max-w-[480px] p-8" style={{ borderRadius: "var(--radius-lg)" }}>
        <div className="flex flex-col items-center gap-6 text-center">
          {/* Header */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative w-16 h-16 rounded-[var(--radius-lg)] flex items-center justify-center" style={{ background: "var(--primary)", border: "var(--border)" }}>
              <CameraIcon size={28} strokeWidth={2.5} className="text-white" />
            </div>
            <Badge variant="secondary">CAMERA ACCESS</Badge>
            <h1 className="font-display" style={{ fontSize: "clamp(24px, 5vw, 36px)" }}>
              {copy.s2.title}
            </h1>
          </div>

          <Divider className="w-full" />

          {/* Privacy lines */}
          <div className="flex flex-col gap-3 w-full">
            {[copy.s2.line1, copy.s2.line2, copy.s2.line3].map((text, i) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-[var(--radius)]" style={{ background: "var(--surface)", border: "var(--border)" }}>
                <span
                  className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center font-mono text-[12px]"
                  style={{ background: "var(--ink)", color: "var(--white)" }}
                  aria-hidden
                >
                  {i + 1}
                </span>
                <p className="font-body text-[14px] leading-relaxed text-[var(--ink)]" style={{ flex: 1 }}>{text}</p>
              </div>
            ))}

            {/* Hint */}
            {hint && (
              <div className="p-3 rounded-[var(--radius)]" style={{ background: "var(--accent-soft)", border: "var(--border)", borderColor: "var(--accent)" }}>
                <div className="flex items-start gap-2">
                  <AlertIcon size={18} strokeWidth={2.5} className="text-[var(--ink)] mt-0.5" />
                  <p className="font-body text-[13px] text-[var(--ink)]">{hint}</p>
                </div>
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="p-4 rounded-[var(--radius)]" style={{ background: "var(--error-soft)", border: "var(--border)", borderColor: "var(--error)" }}>
                <div className="flex items-start gap-2">
                  <AlertIcon size={20} strokeWidth={2.5} className="text-[var(--error)]" />
                  <p className="font-body text-[14px] text-[var(--error)]">{error}</p>
                </div>
                {error === copy.s2.denied && (
                  <p className="font-body text-[13px] text-[var(--muted)] mt-2">{copy.s2.deniedHelp}</p>
                )}
              </div>
            )}

            {/* Gallery Error */}
            {galleryError && (
              <div className="p-3 rounded-[var(--radius)]" style={{ background: "var(--error-soft)", border: "2.5px dashed var(--error)" }}>
                <p className="font-mono text-[11px] text-[var(--error)]">{galleryError}</p>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col gap-3 w-full mt-2">
              {error ? (
                <>
                  <Button onClick={onRetry} variant="primary" className="w-full">
                    {copy.s2.tryAgain}
                  </Button>
                  {altActionLabel && onAltAction && (
                    <Button onClick={onAltAction} variant="secondary" className="w-full">
                      {altActionLabel}
                    </Button>
                  )}
                </>
              ) : (
                <Button onClick={onAllow} variant="primary" className="w-full" style={{ height: "56px" }}>
                  {copy.s2.allow}
                </Button>
              )}
              
              <button
                onClick={() => fileRef.current?.click()}
                className="font-body text-[13px] text-[var(--muted)] hover:text-[var(--ink)] transition-colors w-full py-3 flex items-center justify-center gap-2 min-h-[44px]"
              >
                <GalleryIcon size={16} strokeWidth={2.5} />
                <span>{copy.s2.gallery}</span>
              </button>
              
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                aria-label={copy.s2.gallery}
                onChange={(e) => {
                  const files = e.target.files ? Array.from(e.target.files) : [];
                  e.target.value = "";
                  if (files.length) onGalleryFiles(files);
                }}
              />
            </div>
          </div>
        </div>
      </Card>
    </main>
  );
}