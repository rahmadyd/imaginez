import { wipe } from "@/features/session/wipe";
import { cover } from "./stage";
import type { ImageSegmenter } from "@mediapipe/tasks-vision";

export function surface(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas;
}
async function openVideo(deviceId?: string) {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      ...(deviceId
        ? { deviceId: { exact: deviceId } }
        : { facingMode: "user" }),
      width: { ideal: 960 },
      height: { ideal: 720 },
    },
  });
  video.srcObject = stream;
  try {
    await video.play();
  } catch {
    video.srcObject = null;
    wipe({ stream });
    throw Error();
  }
  return { video, stream };
}
export async function camera(onEnded: () => void, gallery = false) {
  let live = gallery ? undefined : await openVideo();
  let still: ImageBitmap | undefined;
  if (live) live.stream.getVideoTracks()[0].onended = onEnded;
  let rendered:
    | { w: number; cut: boolean; blur: boolean; bg: ImageBitmap | null }
    | undefined;
  function release() {
    rendered = undefined;
    if (live) {
      live.stream.getVideoTracks()[0].onended = null;
      live.video.srcObject = null;
      wipe({ stream: live.stream });
      live = undefined;
    }
    still?.close();
    still = undefined;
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
    usePhoto(photo: ImageBitmap) {
      release();
      still = photo;
    },
    deviceId: () => live?.stream.getVideoTracks()[0]?.getSettings().deviceId,
    async switchDevice(id?: string) {
      const next = await openVideo(id);
      if (dead) {
        next.video.srcObject = null;
        wipe({ stream: next.stream });
        return;
      }
      // Keep the previous camera live until its replacement can play.
      release();
      live = next;
      live.stream.getVideoTracks()[0].onended = onEnded;
    },
    async frame(
      cut: boolean,
      bg: ImageBitmap | null,
      blur: boolean,
      aspect: number
    ) {
      if (cut && !model) await segment();
      if (dead || (live && !live.stream.active)) throw Error();
      const w = Math.max(1, Math.round(480 * Math.min(1.5, aspect))),
        h = 480;
      // A still needs segmentation only when its crop or backdrop changes.
      if (
        still &&
        rendered?.w === w &&
        rendered.cut === cut &&
        rendered.blur === blur &&
        rendered.bg === bg
      )
        return;
      if (still) rendered = { w, cut, blur, bg };
      if (layer.width !== w) layer.width = w;
      ctx.clearRect(0, 0, w, h);
      if (still) cover(ctx, still, 0, w, h);
      else if (live) {
        ctx.setTransform(-1, 0, 0, 1, w, 0);
        cover(ctx, live.video, 0, w, h);
        ctx.resetTransform();
      } else return;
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
          if (!still) tiny.setTransform(-1, 0, 0, 1, 12, 0);
          cover(tiny, still ?? live!.video, 0, 12, 12);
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
      release();
      wipe({ canvases: [layer, mask] });
    },
  };
}
