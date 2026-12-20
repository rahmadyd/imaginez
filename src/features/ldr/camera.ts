import { wipe } from "@/features/session/wipe";
import { cover } from "./stage";
import type { ImageSegmenter } from "@mediapipe/tasks-vision";

export function surface(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas;
}
export async function camera() {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      facingMode: "user",
      width: { ideal: 960 },
      height: { ideal: 720 },
    },
  });
  video.srcObject = stream;
  try {
    await video.play();
  } catch {
    wipe({ stream });
    throw Error();
  }
  const layer = surface(480, 480);
  const ctx = layer.getContext("2d", { willReadFrequently: true })!;
  const mask = surface(480, 480),
    alpha = mask.getContext("2d")!;
  let model: ImageSegmenter | undefined,
    dead = false;
  async function segment() {
    const { FilesetResolver, ImageSegmenter } =
      await import("@mediapipe/tasks-vision");
    const files = await FilesetResolver.forVisionTasks("/ldr-assets");
    const engine = await ImageSegmenter.createFromOptions(files, {
      baseOptions: { modelAssetPath: "/ldr-assets/selfie.tflite" },
      outputConfidenceMasks: true,
      outputCategoryMask: false,
    });
    if (dead) {
      engine.close();
      throw Error();
    }
    model = engine;
  }
  return {
    layer,
    stream,
    async frame(
      cut: boolean,
      bg: ImageBitmap | null,
      blur: boolean,
      aspect: number
    ) {
      if (cut && !model) await segment();
      if (dead || !stream.active) throw Error();
      const w = Math.max(1, Math.round(480 * Math.min(1.5, aspect))),
        h = 480;
      if (layer.width !== w) layer.width = w;
      ctx.setTransform(-1, 0, 0, 1, w, 0);
      cover(ctx, video, 0, w, h);
      ctx.resetTransform();
      if (!cut) return;
      model!.segment(layer, (result) => {
        const confidence = result.confidenceMasks?.[0];
        if (!confidence) throw Error();
        const values = confidence.getAsFloat32Array();
        mask.width = confidence.width;
        mask.height = confidence.height;
        const pixels = alpha.createImageData(mask.width, mask.height);
        for (let i = 0; i < values.length; i++)
          pixels.data[i * 4 + 3] = (values[i] - 0.25) * 510;
        alpha.putImageData(pixels, 0, 0);
        ctx.globalCompositeOperation = "destination-in";
        ctx.drawImage(mask, 0, 0, w, h);
        ctx.globalCompositeOperation = "destination-over";
        if (bg) cover(ctx, bg, 0, w, h);
        if (blur) {
          const small = surface(12, 12);
          const tiny = small.getContext("2d")!;
          tiny.setTransform(-1, 0, 0, 1, 12, 0);
          cover(tiny, video, 0, 12, 12);
          ctx.drawImage(small, 0, 0, w, h);
          small.width = 0;
        }
        ctx.globalCompositeOperation = "source-over";
      });
    },
    wipe() {
      if (dead) return;
      dead = true;
      model?.close();
      video.srcObject = null;
      wipe({ stream, canvases: [layer, mask] });
    },
  };
}
