"use client";
import { useEffect, useRef, useState } from "react";
import { Dialog } from "@/components/Dialog";
import { Button } from "@/components/Button";
import { copy } from "@/lib/copy";
import { wipe } from "@/features/session/wipe";
import { galleryCrop } from "./crop";
const t = copy.ldr;
const center = { zoom: 1, panX: 0.5, panY: 0.5 };
export function GalleryEditor({
  aspect,
  close,
  apply,
}: {
  aspect: number;
  close: () => void;
  apply: (photo: ImageBitmap) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const bitmap = useRef<ImageBitmap | null>(null);
  const generation = useRef(0);
  const [crop, setCrop] = useState(center);
  const [status, setStatus] = useState<"empty" | "busy" | "ready" | "error">(
    "empty"
  );
  useEffect(() => {
    const preview = canvas.current!;
    return () => {
      wipe({ photos: [bitmap.current], canvases: [preview] });
      bitmap.current = null;
    };
  }, []);
  useEffect(() => {
    const c = canvas.current!,
      image = bitmap.current;
    if (!image || status !== "ready") return;
    c.width = Math.round(aspect * 480);
    c.height = 480;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(
      image,
      ...galleryCrop(
        image.width,
        image.height,
        aspect,
        crop.zoom,
        crop.panX,
        crop.panY
      ),
      0,
      0,
      c.width,
      c.height
    );
  }, [crop, aspect, status]);
  async function select(file: File) {
    const id = ++generation.current;
    setStatus("busy");
    try {
      if (
        file.size > 20000000 ||
        !["image/jpeg", "image/png", "image/webp"].includes(file.type)
      )
        throw Error();
      const photo = await createImageBitmap(file);
      if (!canvas.current || id !== generation.current) {
        photo.close();
        return;
      }
      bitmap.current?.close();
      bitmap.current = photo;
      setCrop({ ...center });
      setStatus("ready");
    } catch {
      if (canvas.current && id === generation.current) setStatus("error");
    }
  }
  async function save() {
    const id = ++generation.current;
    setStatus("busy");
    try {
      const photo = await createImageBitmap(canvas.current!);
      if (canvas.current && id === generation.current) apply(photo);
      else photo.close();
    } catch {
      if (canvas.current && id === generation.current) setStatus("error");
    }
  }
  return (
    <Dialog open title={t.gallery} onClose={close}>
      <div className="grid gap-2 max-h-[var(--review-options-height)] overflow-auto">
        <p className="text-sm">{t.galleryShare}</p>
        <input
          hidden
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void select(f);
          }}
        />
        <Button
          variant="secondary"
          disabled={status === "busy"}
          onClick={() => input.current?.click()}
        >
          {status === "ready" ? t.changePhoto : t.pickPhoto}
        </Button>
        {status === "error" && <p role="alert">{t.galleryFailed}</p>}
        <canvas
          ref={canvas}
          hidden={status !== "ready"}
          className="mx-auto max-w-full max-h-[var(--gallery-preview)]"
        />
        {status === "ready" && (
          <>
            {(["zoom", "panX", "panY"] as const).map((key) => (
              <label
                key={key}
                className="flex items-center justify-between gap-2 text-sm"
              >
                {t[key]}
                <input
                  type="range"
                  min={key === "zoom" ? 1 : 0}
                  max={key === "zoom" ? 4 : 1}
                  step={0.01}
                  value={crop[key]}
                  onChange={(e) =>
                    setCrop({ ...crop, [key]: Number(e.target.value) })
                  }
                />
              </label>
            ))}
            <Button onClick={save}>{t.usePhoto}</Button>
          </>
        )}
      </div>
    </Dialog>
  );
}
