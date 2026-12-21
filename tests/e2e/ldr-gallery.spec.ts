import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
for (const mode of ["Side by Side", "Together"])
  for (const pair of ["both", "host", "guest"]) {
    test(mode + " gallery " + pair, async ({ page, browser }) => {
      test.setTimeout(95000);
      const guest = await browser.newPage({
        viewport: { width: 390, height: 844 },
      });
      try {
        const seed = JSON.parse(
          await readFile("public/seed/strip-1x6.json", "utf8")
        );
        const galleries =
          pair === "both" ? [page, guest] : [pair === "host" ? page : guest];
        for (const p of [page, guest]) {
          await p.route("**/api/templates/*/overlay*", (route) =>
            route.fulfill({
              path: "public/seed/strip-1x6.png",
              contentType: "image/png",
            })
          );
          await p.route("**/api/templates", (r) =>
            r.fulfill({
              json: { templates: [{ ...seed, slots: seed.slots.slice(0, 2) }] },
            })
          );
          if (galleries.includes(p))
            await p.addInitScript(() => {
              navigator.mediaDevices.getUserMedia = async () => {
                document.body.dataset.camera = "called";
                throw Error();
              };
            });
        }
        await page.goto("/ldr");
        await page.getByRole("button", { name: mode }).click();
        await page.getByRole("button", { name: /Frame Klasik/ }).click();
        await page.getByRole("button", { name: "Gunakan frame" }).click();
        if (galleries.includes(page))
          await page.getByText("Galeri", { exact: true }).click();
        await page.getByText("Setuju & buat undangan").click();
        await guest.goto(
          await page
            .getByLabel("Tautan undangan")
            .inputValue({ timeout: 25000 })
        );
        if (galleries.includes(guest))
          await guest.getByText("Galeri", { exact: true }).click();
        await guest.getByText("Setuju & bergabung").click();
        for (let shot = 1; shot <= 2; shot++) {
          for (const p of [page, guest]) {
            await expect(
              p.getByText("Foto " + shot + " dari 2", { exact: false }).first()
            ).toBeVisible({ timeout: 35000 });
            if (galleries.includes(p)) {
              await p
                .getByRole("button", {
                  name: shot === 1 ? "Pilih foto" : "Ganti foto",
                  exact: true,
                })
                .click();
              const dialog = p.getByRole("dialog");
              await dialog
                .locator("input[type=file]")
                .setInputFiles(
                  shot === 1
                    ? "public/seed/grid-2x3.png"
                    : "public/seed/strip-1x6.png"
                );
              await dialog.getByRole("slider").first().fill("1.5");
              await dialog.getByRole("slider").last().fill("0.7");
              if (pair === "both" && shot === 1)
                await p.screenshot({
                  path:
                    "test-results/duo-editor-" +
                    mode +
                    "-" +
                    p.viewportSize()?.width +
                    ".png",
                });
              await dialog.getByText("Pakai foto", { exact: true }).click();
              await expect(p.locator("body")).not.toHaveAttribute(
                "data-camera",
                "called"
              );
            }
            await expect(
              p.getByRole("button", { name: "Siap foto" })
            ).toBeInViewport();
            await p.getByRole("button", { name: "Siap foto" }).click();
          }
        }
        for (const p of [page, guest])
          await expect(p.getByRole("button", { name: "QR Share" })).toBeVisible(
            { timeout: 20000 }
          );
      } finally {
        await guest.close();
      }
    });
  }
