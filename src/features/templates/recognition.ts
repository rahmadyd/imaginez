import { z } from "zod";
import type { Slot, ClientTemplate } from "./schema";

const ratios = {
  photostrip: [1, 3],
  landscape: [3, 2],
  portrait: [2, 3],
  square: [1, 1],
  polaroid: [4, 5],
  story: [9, 16],
} as const;
export const typeSchema = z.enum([
  "photostrip",
  "landscape",
  "portrait",
  "square",
  "polaroid",
  "story",
  "custom",
]);
export type FrameType = z.infer<typeof typeSchema>;
export const modeSchema = z.enum(["automatic", "manual"]);
export const recognitionFields = {
  frameType: typeSchema.optional(),
  detectionMode: modeSchema.optional(),
};
type Canvas = { w: number; h: number };
export function shape({ w, h }: Canvas) {
  let frameType: FrameType = "custom",
    best = Infinity;
  for (const key of Object.keys(ratios) as (keyof typeof ratios)[]) {
    const [a, b] = ratios[key],
      error = Math.abs(w * b - h * a) / (h * a);
    if (error <= 0.03 && error < best) {
      frameType = key;
      best = error;
    }
  }
  let x = w,
    y = h;
  while (y && Number.isFinite(y)) {
    const r = x % y;
    x = y;
    y = r;
  }
  const ratio = frameType === "custom" ? [w / x, h / x] : ratios[frameType];
  return { frameType, aspectRatio: ratio.join(":") };
}

export function metadata(
  t: Pick<ClientTemplate, "canvas" | "slots" | "frameType" | "detectionMode">
) {
  const detected = shape(t.canvas);
  return {
    ...detected,
    frameType: t.frameType ?? detected.frameType,
    photoCount: t.slots.length,
    detectionMode: t.detectionMode ?? "manual",
  };
}
export function ordered(slots: Slot[]) {
  const reserved = new Set(slots.map((s) => s.id));
  const used = new Set<string>();
  return slots.map((s, i) => {
    let id = s.id ?? "slot-" + (i + 1);
    if (!s.id || used.has(id))
      while (used.has(id) || reserved.has(id)) id += "-copy";
    used.add(id);
    return { ...s, id, order: i + 1 };
  });
}
// The array remains readable by older clients. Keep one metadata record on its first entry.
export function pack(t: ClientTemplate) {
  return ordered(t.slots).map((s, i) =>
    i ? s : { ...s, recognition: metadata(t) }
  );
}
export function unpack(raw: unknown, canvas: Canvas) {
  let input = raw;
  if (typeof raw === "string") {
    try {
      input = JSON.parse(raw);
    } catch {
      input = [];
    }
  }
  const entries = Array.isArray(input) ? input : [];
  const saved = z.object(recognitionFields).safeParse(entries[0]?.recognition);
  const slots = ordered(
    entries.flatMap((item) => {
      if (
        !item ||
        ![item.x, item.y, item.w, item.h].every(Number.isInteger) ||
        item.x < 0 ||
        item.y < 0 ||
        item.w <= 0 ||
        item.h <= 0 ||
        item.x + item.w > canvas.w ||
        item.y + item.h > canvas.h
      )
        return [];
      const { recognition, ...slot } = item;
      void recognition;
      return [{ rotate: 0, radius: 0, ...slot }];
    })
  );
  return { slots, ...metadata({ canvas, slots, ...saved.data }) };
}
export function filterFrames(
  templates: ClientTemplate[],
  count: string,
  type: string
) {
  const counts = new Map<number, number>(),
    types = new Map<FrameType, number>();
  const visible = templates.filter((t) => {
    const n = t.slots.length;
    if (!n) return false;
    const key = t.frameType ?? shape(t.canvas).frameType;
    const byType = type === "all" || key === type,
      byCount = count === "all" || n === Number(count);
    if (byType) counts.set(n, (counts.get(n) ?? 0) + 1);
    if (byCount) types.set(key, (types.get(key) ?? 0) + 1);
    return byType && byCount;
  });
  return { counts, types, visible };
}
