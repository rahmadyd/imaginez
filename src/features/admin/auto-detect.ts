import type { Slot } from "../templates/schema";
export type DetectedSlot = Slot & { warning?: string };
export const defaults = { alpha: 16, minArea: 0.005, minFill: 0.45 };
type Options = Partial<typeof defaults>;

// Flood horizontal runs, marking them on discovery so no pixel enters the stack twice.
export function analyze(
  mask: Uint8Array,
  w: number,
  h: number,
  options: Options = {}
): DetectedSlot[] {
  const { minArea, minFill } = { ...defaults, ...options };
  const found: DetectedSlot[] = [];
  const stack: number[] = [];
  for (let seed = 0; seed < mask.length; seed++) {
    if (!mask[seed]) continue;
    let left = w,
      right = 0,
      top = h,
      bottom = 0,
      area = 0;
    function visit(i: number) {
      const y = Math.floor(i / w),
        start = y * w;
      let a = i,
        b = i;
      while (a > start && mask[a - 1]) a--;
      while (b < start + w - 1 && mask[b + 1]) b++;
      mask.fill(0, a, b + 1);
      area += b - a + 1;
      left = Math.min(left, a - start);
      right = Math.max(right, b - start);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      stack.push(a, b);
      return b;
    }
    visit(seed);
    while (stack.length) {
      const b = stack.pop()!,
        a = stack.pop()!;
      for (const delta of [-w, w]) {
        for (let i = a + delta; i <= b + delta; i++) if (mask[i]) i = visit(i);
      }
    }
    const width = right - left + 1,
      height = bottom - top + 1,
      fill = area / (width * height);
    const edge = !left || !top || right === w - 1 || bottom === h - 1;
    if (area < w * h * minArea || area === w * h || Math.min(width, height) < 3)
      continue;
    if (
      !edge &&
      (fill < minFill ||
        Math.min(width, height) / Math.max(width, height) < 0.09)
    )
      continue;
    const review = edge ? "edge" : fill < 0.9 ? "shape" : undefined;
    found.push({
      x: left,
      y: top,
      w: width,
      h: height,
      rotate: 0,
      radius: 0,
      ...(review ? { review, warning: review } : {}),
    });
  }
  const rows: DetectedSlot[][] = [];
  for (const box of found.sort((a, b) => a.y - b.y || a.x - b.x)) {
    const row = rows.at(-1),
      anchor = row?.[0];
    if (row && anchor && box.y - anchor.y <= 0.35 * Math.min(anchor.h, box.h))
      row.push(box);
    else rows.push([box]);
  }
  return rows
    .flatMap((row) => row.sort((a, b) => a.x - b.x))
    .map((s, i) => ({ ...s, id: "slot-" + (i + 1), order: i + 1 }));
}
export function detectSlotsFromImageData(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  options: Options = {}
) {
  const mask = new Uint8Array(w * h);
  for (let i = 0; i < mask.length; i++)
    mask[i] = Number(data[i * 4 + 3] <= (options.alpha ?? defaults.alpha));
  return analyze(mask, w, h, options);
}
export function readMask(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  img: ImageBitmap | HTMLImageElement,
  options: Options
) {
  const { width: w, height: h } = canvas;
  // Read strips so a 24 MP image does not need a second full RGBA surface.
  canvas.height = Math.min(128, h);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw Error();
  try {
    const mask = new Uint8Array(w * h);
    const limit = options.alpha ?? defaults.alpha;
    for (let y = 0; y < h; y += 128) {
      const rows = Math.min(128, h - y);
      ctx.clearRect(0, 0, w, rows);
      ctx.drawImage(img, 0, y, w, rows, 0, 0, w, rows);
      const { data } = ctx.getImageData(0, 0, w, rows);
      for (let j = 3, i = y * w; j < data.length; j += 4, i++)
        mask[i] = Number(data[j] <= limit);
    }
    return mask;
  } finally {
    canvas.width = canvas.height = 0;
  }
}
