import { analyze, readMask, defaults, type DetectedSlot } from "./auto-detect";
import { copy } from "@/lib/copy";

export async function pngSize(file: File) {
  const error = new Error(copy.recognition.invalid);
  if (
    file.size > 8 * 1024 * 1024 ||
    file.size < 33 ||
    (file.type && file.type !== "image/png")
  )
    throw error;
  const view = new DataView(await file.slice(0, 33).arrayBuffer());
  if (
    view.getUint32(0) !== 0x89504e47 ||
    view.getUint32(4) !== 0x0d0a1a0a ||
    view.getUint32(8) !== 13 ||
    view.getUint32(12) !== 0x49484452
  )
    throw error;
  const w = view.getUint32(16),
    h = view.getUint32(20);
  if (!w || !h || w > 4000 || h > 6000 || w * h > 24000000) throw error;
  return { w, h };
}
export async function detectSlotsFromImage(
  source: HTMLImageElement | File,
  options = defaults
): Promise<DetectedSlot[]> {
  const image = await createImageBitmap(source).catch(() => {
    throw new Error(copy.recognition.invalid);
  });
  if (image.width > 4000 || image.height > 6000) {
    image.close();
    throw new Error(copy.recognition.invalid);
  }
  const { width, height } = image;
  let worker: Worker | undefined;
  try {
    if (
      typeof Worker !== "undefined" &&
      typeof OffscreenCanvas !== "undefined"
    ) {
      try {
        const task = new Worker(
          new URL("./recognition.worker.ts", import.meta.url)
        );
        worker = task;
        return await new Promise<DetectedSlot[]>((resolve, reject) => {
          const timer = setTimeout(() => reject(Error()), 30000);
          task.onmessage = (e) => {
            clearTimeout(timer);
            if (e.data) resolve(e.data);
            else reject(Error());
          };
          task.onerror = () => {
            clearTimeout(timer);
            reject(Error());
          };
          task.postMessage({ image, options }, [image]);
        });
      } catch {
        worker?.terminate();
      }
    }
    const fallback = image.width ? image : await createImageBitmap(source);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      return analyze(
        readMask(canvas, fallback, options),
        width,
        height,
        options
      );
    } finally {
      fallback.close();
    }
  } finally {
    worker?.terminate();
    image.close();
  }
}
