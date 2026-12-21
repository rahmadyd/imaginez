import { expect, it } from "vitest";
import { galleryCrop } from "@/features/ldr/crop";
it("centers a wide photo and keeps the crop inside the image", () => {
  expect(galleryCrop(800, 400, 1, 1, 0.5, 0.5)).toEqual([200, 0, 400, 400]);
  expect(galleryCrop(400, 800, 0.5, 2, 1, 1)).toEqual([200, 400, 200, 400]);
  expect(galleryCrop(800, 400, 1.5, 2, 0, 0)).toEqual([0, 0, 300, 200]);
});
