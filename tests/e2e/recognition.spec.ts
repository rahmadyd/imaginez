import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { detectSlotsFromImageData } from "../../src/features/admin/auto-detect";
import { ordered } from "../../src/features/templates/recognition";

test("confirmed slot order controls preview and downloaded pixels", async ({
  page,
}) => {
  const frames = await page.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 300;
    c.height = 200;
    const ctx = c.getContext("2d")!;
    const png = async () =>
      Array.from(
        new Uint8Array(
          await (
            await new Promise<Blob>((resolve) =>
              c.toBlob((blob) => resolve(blob!))
            )
          ).arrayBuffer()
        )
      );
    ctx.fillRect(0, 0, 300, 200);
    ctx.clearRect(10, 10, 120, 180);
    ctx.clearRect(160, 30, 120, 100);
    const pixels = Array.from(ctx.getImageData(0, 0, 300, 200).data);
    const overlay = await png();
    ctx.fillStyle = "red";
    ctx.fillRect(0, 0, 300, 200);
    const red = await png();
    ctx.fillStyle = "blue";
    ctx.fillRect(0, 0, 300, 200);
    return { pixels, overlay, red, blue: await png() };
  });
  const slots = ordered(
    detectSlotsFromImageData(
      new Uint8ClampedArray(frames.pixels),
      300,
      200
    ).reverse()
  );
  expect(slots.map((s) => s.x)).toEqual([160, 10]);
  const seed = JSON.parse(await readFile("public/seed/strip-1x6.json", "utf8"));
  await page.route("**/api/templates", (r) =>
    r.fulfill({
      json: {
        templates: [
          {
            ...seed,
            canvas: { w: 300, h: 200 },
            slots,
            frameType: "landscape",
          },
        ],
      },
    })
  );
  await page.route("**/api/templates/*/overlay*", (r) =>
    r.fulfill({ contentType: "image/png", body: Buffer.from(frames.overlay) })
  );
  await page.goto("/booth");
  await page.locator(".frame-ticket").click();
  await page.getByRole("button", { name: "Lanjut" }).click();
  const photo = (data: number[]) => ({
    name: "photo.png",
    mimeType: "image/png",
    buffer: Buffer.from(data),
  });
  await page
    .getByLabel("Pakai foto dari galeri")
    .setInputFiles(photo(frames.red));
  await expect(page.getByText("1 dari 2 foto dipilih")).toBeVisible();
  await page
    .locator('input[aria-label="Tambah foto dari galeri"]')
    .setInputFiles(photo(frames.blue));
  await expect(page.locator(".strip-printer canvas")).toBeVisible();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Unduh foto", exact: true }).click(),
  ]);
  const result = await page.evaluate(
    async (data) => {
      const img = await createImageBitmap(
        new Blob([new Uint8Array(data)], { type: "image/png" })
      );
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      img.close();
      return [
        c.width,
        c.height,
        ...[70, 220].map((x) => Array.from(ctx.getImageData(x, 70, 1, 1).data)),
      ];
    },
    Array.from(await readFile(await file.path()))
  );
  expect(result).toEqual([300, 200, [0, 0, 255, 255], [255, 0, 0, 255]]);
});
