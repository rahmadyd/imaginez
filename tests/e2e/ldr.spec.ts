import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
async function fits(p: import("@playwright/test").Page) {
  const box = await p.evaluate(() => ({
    width: innerWidth,
    height: innerHeight,
    extraHeight: document.documentElement.scrollHeight - innerHeight,
    extraWidth: document.documentElement.scrollWidth - innerWidth,
  }));
  expect(
    Math.max(box.extraHeight, box.extraWidth),
    JSON.stringify(box)
  ).toBeLessThanOrEqual(1);
  await expect(p.getByRole("button", { name: "Siap foto" })).toBeInViewport({
    ratio: 1,
  });
}
for (const [mode, settings] of [
  ["Side by Side", "host"],
  ["Together", "guest"],
  ["Side by Side", "both"],
  ["Together", "manual"],
]) {
  test("LDR " + mode + " auto " + settings, async ({ page, browser }) => {
    test.setTimeout(115000);
    const downloads: Buffer[] = [];
    const uploads: string[] = [];
    const b = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      let invites = 0;
      for (const p of [page, b]) {
        p.on("request", (req) => {
          if (req.method() === "GET" || req.method() === "HEAD") return;
          const { origin, pathname } = new URL(req.url());
          const body = req.postData() ?? "";
          const media =
            /data:image|blob:|base64,|iVBORw0KGgo|\/9j\/|UklGR/.test(body);
          const local = origin === new URL(p.url()).origin;
          if (
            local &&
            !media &&
            pathname === "/api/ldr" &&
            body.length < 36000
          ) {
            const msg = req.postDataJSON();
            if (msg.action === "create") invites++;
            if (
              Object.keys(msg).every((key) =>
                ["id", "key", "invite", "action", "sdp"].includes(key)
              ) &&
              (!msg.sdp || msg.sdp.startsWith("v=0"))
            )
              return;
          }
          // The dev overlay resolves a MediaPipe initialization stack for each device.
          if (
            !process.env.LDR_WORKER &&
            local &&
            !media &&
            pathname === "/__nextjs_original-stack-frames" &&
            body.includes("frames")
          )
            return;
          uploads.push("unexpected request");
        });
        const seed = JSON.parse(
          await readFile("public/seed/strip-1x6.json", "utf8")
        );
        await p.route("**/api/templates", (route) =>
          route.fulfill({
            json: {
              templates: [
                {
                  ...seed,
                  slots: [
                    seed.slots[0],
                    { ...seed.slots[1], w: Math.round(seed.slots[1].h * 0.75) },
                  ],
                },
                {
                  ...seed,
                  id: "alternate",
                  name: "Desain kedua",
                  slots: seed.slots.slice(0, 2),
                },
                {
                  ...seed,
                  id: "next",
                  name: "Foto baru",
                  slots: [seed.slots[0]],
                },
              ],
            },
          })
        );
        await p.route("**/api/templates/*/overlay", (route) =>
          route.fulfill({
            path: "public/seed/strip-1x6.png",
            contentType: "image/png",
          })
        );
      }
      await page.goto("/ldr");
      await page.getByRole("button", { name: mode }).click();
      await page.getByRole("button", { name: /Frame Klasik/ }).click();
      await page.getByRole("button", { name: "Gunakan frame" }).click();
      await page.getByText("Setuju & buat undangan").click();
      const invite = page.getByLabel("Tautan undangan");
      await expect(invite).toBeVisible({ timeout: 25000 });
      await page.screenshot({ path: "test-results/invitation.png" });
      expect(new URL(await invite.inputValue()).hash.length).toBe(23);
      await b.goto(await invite.inputValue());
      await b.getByText("Setuju & bergabung").click();
      for (const p of [page, b])
        await expect(p.getByRole("button", { name: "Siap foto" })).toBeVisible({
          timeout: 35000,
        });
      if (mode === "Together") {
        for (const [width, height] of [
          [360, 640],
          [844, 390],
          [390, 844],
        ]) {
          await b.setViewportSize({ width, height });
          await fits(b);
        }
        await b.getByRole("slider").last().fill("1.4");
        await expect(page.getByRole("slider").last()).toHaveValue("1");
        for (const p of [page, b]) {
          await expect(
            p.getByRole("button", { name: "Siap foto" })
          ).toBeInViewport({ ratio: 1 });
          await p.getByRole("button", { name: "Latar", exact: true }).click();
        }
        await page.getByRole("combobox").selectOption("curtain");
        await expect(b.getByRole("combobox")).toHaveValue("shared");
      } else {
        await page.getByRole("combobox").selectOption("studio");
        await expect(b.getByRole("combobox")).toHaveValue("real");
      }
      for (const p of [page, b]) {
        expect(
          await p.evaluate(
            () => document.documentElement.scrollHeight - innerHeight
          )
        ).toBeLessThanOrEqual(1);
        await p.screenshot({
          path: "test-results/" + mode + p.viewportSize()?.width + ".png",
          fullPage: true,
        });
      }
      await page.getByRole("button", { name: "Pilih kamera" }).click();
      await expect(
        page.getByRole("dialog").getByRole("button", { pressed: true })
      ).toBeVisible();
      await page.getByRole("button", { name: "Tutup" }).click();
      const automatic =
        settings === "both"
          ? [page, b]
          : settings === "manual"
            ? []
            : [settings === "host" ? page : b];
      for (const participant of automatic)
        await participant.getByRole("button", { name: "Otomatis" }).click();
      for (let i = 1; i <= 2; i++) {
        for (const p of [page, b]) {
          await expect(
            p.getByText(new RegExp("Foto " + i + " dari 2"))
          ).toBeVisible({ timeout: 15000 });
          if (i === 2 && automatic.includes(p)) continue;
          await fits(p);
          await p.getByRole("button", { name: "Siap foto" }).click();
        }
      }
      for (const p of [page, b]) {
        const btn = p.getByRole("button", { name: "Unduh foto", exact: true });
        await expect(btn).toBeEnabled({ timeout: 30000 });
        await expect(
          p.getByRole("heading", { name: "Hasil fotomu" })
        ).toBeVisible();
        await expect(p.getByText(/^No[.] [0-9]{4}$/)).toBeVisible();
        await expect(p.getByRole("button", { name: "QR Share" })).toBeVisible();
        await p.emulateMedia({ reducedMotion: "reduce" });
        await p.screenshot({
          path: "test-results/review-" + p.viewportSize()?.width + ".png",
          fullPage: true,
        });
        const printer = await p.locator(".photo-printer").boundingBox();
        const paper = await p.locator(".strip-printer canvas").boundingBox();
        expect(paper!.width).toBeLessThan(printer!.width);
        expect(paper!.y).toBeLessThan(printer!.y + printer!.height);
        expect(paper!.y).toBeGreaterThan(printer!.y + printer!.height * 0.8);
        const [download] = await Promise.all([
          p.waitForEvent("download"),
          btn.click(),
        ]);
        downloads.push(await readFile(await download.path()));
        expect(download.suggestedFilename()).toBe("photobooth-strip-1x6.png");
        await expect(p.locator(".photo-printer svg")).toBeVisible();
        await expect(
          p.getByRole("button", { name: "Ganti frame" })
        ).toBeEnabled();
      }
      if (settings === "both" || settings === "guest") {
        const [starter, partner] = settings === "both" ? [page, b] : [b, page];
        await starter.getByRole("button", { name: "Ganti frame" }).click();
        await starter.getByRole("button", { name: "Desain kedua" }).click();
        await starter.getByRole("button", { name: "Gunakan frame" }).click();
        await starter.getByRole("button", { name: "Pakai foto ini" }).click();
        for (const participant of [starter, partner]) {
          const [file] = await Promise.all([
            participant.waitForEvent("download"),
            participant
              .getByRole("button", { name: "Unduh foto", exact: true })
              .click(),
          ]);
          expect(file.suggestedFilename()).toBe(
            participant === starter
              ? "photobooth-alternate.png"
              : "photobooth-strip-1x6.png"
          );
        }
        await starter.getByRole("button", { name: "Foto ulang" }).click();
        await starter.getByRole("button", { name: "Ajak foto lagi" }).click();
        await partner.getByRole("button", { name: "Nanti saja" }).click();
        await starter.getByRole("button", { name: "Ganti frame" }).click();
        await starter.getByRole("button", { name: "Foto baru" }).click();
        await starter.getByRole("button", { name: "Gunakan frame" }).click();
        await expect(
          starter.getByRole("button", { name: "Pakai foto ini" })
        ).toHaveCount(0);
        await starter.getByRole("button", { name: "Ajak foto lagi" }).click();
        await expect(
          partner.getByText("Foto baru", { exact: true })
        ).toBeVisible();
        await partner.getByRole("button", { name: "Setuju & lanjut" }).click();
        for (const p of [starter, partner]) {
          await expect(p.getByText(/Foto 1 dari 1/)).toBeVisible({
            timeout: 15000,
          });
          await p.getByRole("button", { name: "Siap foto" }).click();
        }
        for (const p of [page, b]) {
          await expect(
            p.getByRole("button", { name: "Unduh foto", exact: true })
          ).toBeEnabled({ timeout: 15000 });
        }
        expect(invites).toBe(1);
      }
      for (const p of [page, b]) {
        if (p === b) {
          await expect(p.getByText(/Pasangan sudah keluar/)).toBeVisible({
            timeout: 10000,
          });
          await expect(
            p.getByRole("button", { name: "Unduh foto", exact: true })
          ).toBeEnabled();
        }
        await p.getByRole("button", { name: "Selesai & hapus" }).click();
        await expect(
          p.getByRole("heading", { name: "Foto selesai!" })
        ).toBeVisible();
        await expect(p.locator(".strip-printer")).toHaveCount(0);
      }
      expect(downloads[0].equals(downloads[1])).toBe(true);
      expect(uploads).toEqual([]);
    } finally {
      await b.close();
    }
  });
}

test("Masuk membuka pilihan mode", async ({ page }) => {
  const seed = JSON.parse(await readFile("public/seed/strip-1x6.json", "utf8"));
  await page.route("**/api/templates", (route) =>
    route.fulfill({ json: { templates: [seed] } })
  );
  await page.route("**/api/templates/*/overlay", (route) =>
    route.fulfill({
      path: "public/seed/strip-1x6.png",
      contentType: "image/png",
    })
  );
  await page.goto("/");
  await expect(page.locator('a[href="/ldr"]')).toHaveCount(0);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(
    page.getByRole("heading", { name: "Mau foto dengan siapa?" })
  ).toBeVisible();
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 720 });
    await page.screenshot({ path: "test-results/mode-" + width + ".png" });
  }
  await expect(
    page.getByRole("link", { name: /Foto sendiri/ })
  ).toHaveAttribute("href", "/booth");
  await page.getByRole("link", { name: /Foto berdua/ }).click();
  await expect(page.getByRole("button", { name: "Together" })).toBeVisible();
});
