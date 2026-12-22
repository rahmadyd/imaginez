import { it, expect } from "vitest";
import {
  shape,
  unpack,
  pack,
  filterFrames,
} from "@/features/templates/recognition";
import type { ClientTemplate } from "@/features/templates/schema";
import { pngSize } from "@/features/admin/recognize";
import { readFile } from "node:fs/promises";
it("classifies relative ratios including 3% boundary", () => {
  for (const [w, h, key] of [
    [100, 300, "photostrip"],
    [150, 100, "landscape"],
    [200, 300, "portrait"],
    [103, 100, "square"],
    [400, 500, "polaroid"],
    [900, 1600, "story"],
    [1031, 1000, "custom"],
  ] as const)
    expect(shape({ w, h }).frameType).toBe(key);
  expect(shape({ w: 210, h: 90 }).aspectRatio).toBe("7:3");
});
const canvas = { w: 100, h: 300 };
const slot = { x: 5, y: 7, w: 75, h: 88, radius: 5, rotate: 3 };
it("keeps old manually adjusted pixels and persists overrides and order", () => {
  const old = unpack(JSON.stringify([slot, { ...slot, w: 0 }]), canvas);
  expect(old.slots[0]).toMatchObject(slot);
  expect(old.photoCount).toBe(1);
  const row = pack({
    ...old,
    canvas,
    slots: [{ ...slot, y: 150, id: "bottom" }, slot],
    frameType: "custom",
  } as ClientTemplate);
  const saved = unpack(row, canvas);
  expect(saved.frameType).toBe("custom");
  expect(saved.slots[0]).toMatchObject({ id: "bottom", order: 1, y: 150 });
  expect(saved.photoCount).toBe(2);
  expect(unpack("broken", canvas).slots).toEqual([]);
});
it("counts both facets independently and excludes missing slots", () => {
  const items = [1, 1, 3, 8, 0].map(
    (n, i) =>
      ({
        canvas: i ? canvas : { w: 10, h: 10 },
        slots: Array(n).fill(slot),
      }) as ClientTemplate
  );
  const selection = filterFrames(items, "1", "photostrip");
  expect(selection.visible).toEqual([items[1]]);
  expect(selection.types.get("square")).toBe(1);
  expect(selection.counts.get(8)).toBe(1);
  expect(filterFrames(items, "8", "square").visible).toHaveLength(0);
});
it("validates PNG signature, dimensions and file size before decoding", async () => {
  const bytes = await readFile("public/seed/grid-2x3.png");
  expect(
    (await pngSize(new File([new Uint8Array(bytes)], "frame.png"))).w
  ).toBeGreaterThan(0);
  bytes.writeUInt32BE(6001, 20);
  await expect(
    pngSize(new File([new Uint8Array(bytes)], "frame.png"))
  ).rejects.toThrow();
  await expect(
    pngSize(new File([new Uint8Array(40)], "invalid.png"))
  ).rejects.toThrow();
  await expect(
    pngSize(new File([new Uint8Array(9000000)], "huge.png"))
  ).rejects.toThrow();
});
