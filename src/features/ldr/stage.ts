import { z } from "zod";
import { coverCropRect } from "@/features/camera/capture";
export const poseSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  size: z.number().min(0.4).max(2),
});
export type Pose = z.infer<typeof poseSchema>;
export const pose = (host: boolean): Pose => ({
  x: host ? 0.32 : 0.68,
  y: 0.5,
  size: 1,
});
export function bounds(p: Pose, w: number, h: number, ratio: number) {
  const height = h * p.size,
    width = height * ratio;
  return [w * p.x - width / 2, h * p.y - height / 2, width, height] as const;
}
export function cover(
  ctx: CanvasRenderingContext2D,
  img: ImageBitmap | HTMLCanvasElement | HTMLVideoElement,
  x: number,
  w: number,
  h: number
) {
  const r = coverCropRect(
    img instanceof HTMLVideoElement ? img.videoWidth : img.width,
    img instanceof HTMLVideoElement ? img.videoHeight : img.height,
    w / h
  );
  ctx.drawImage(img, r.sx, r.sy, r.sw, r.sh, x, 0, w, h);
}
export function stage(
  canvas: HTMLCanvasElement,
  together: boolean,
  bg: ImageBitmap | null,
  layers: { image: ImageBitmap | HTMLCanvasElement; pose: Pose }[],
  front: boolean
) {
  const c = canvas.getContext("2d")!,
    w = canvas.width,
    h = canvas.height;
  c.clearRect(0, 0, w, h);
  if (together && bg) cover(c, bg, 0, w, h);
  if (together && front) layers.reverse();
  layers.forEach(({ image, pose }, i) => {
    if (together)
      c.drawImage(image, ...bounds(pose, w, h, image.width / image.height));
    else cover(c, image, (i * w) / 2, w / 2, h);
  });
}
