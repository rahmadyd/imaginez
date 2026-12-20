import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
for (const mode of ["Side by Side", "Together"]) {
  test("LDR " + mode, async ({ page, browser }) => {
    test.setTimeout(115000);
    const downloads: Buffer[] = [];
    const uploads: string[] = [];
    const b = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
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
            json: { templates: [{ ...seed, slots: seed.slots.slice(0, 2) }] },
          })
        );
        await p.route("**/api/templates/strip-1x6/overlay", (route) =>
          route.fulfill({
            path: "public/seed/strip-1x6.png",
            contentType: "image/png",
          })
        );
      }
      await page.goto("/ldr");
      await page.getByRole("button", { name: mode }).click();
      await page.getByText("Setuju dan buat bilik").click();
      const invite = page.getByLabel("Tautan undangan");
      await expect(invite).toBeVisible({ timeout: 25000 });
      await b.goto(await invite.inputValue());
      await b.getByText("Setuju dan masuk").click();
      for (const p of [page, b])
        await expect(p.getByRole("button", { name: "Siap foto" })).toBeVisible({
          timeout: 35000,
        });
      if (mode === "Together") {
        await b.getByRole("slider").last().fill("1.4");
        await expect(page.getByRole("slider").last()).toHaveValue("1");
        await page.getByRole("combobox").selectOption("curtain");
        await expect(b.getByRole("combobox")).toHaveValue("shared");
      } else {
        await page.getByRole("combobox").selectOption("studio");
        await expect(b.getByRole("combobox")).toHaveValue("real");
      }
      for (const p of [page, b]) {
        await p.screenshot({
          path: "test-results/" + mode + p.viewportSize()?.width + ".png",
          fullPage: true,
        });
      }
      for (let i = 1; i <= 2; i++) {
        for (const p of [page, b]) {
          await expect(
            p.getByText(new RegExp("Foto " + i + " dari 2"))
          ).toBeVisible({ timeout: 15000 });
          await p.getByRole("button", { name: "Siap foto" }).click();
        }
      }
      for (const p of [page, b]) {
        const btn = p.getByRole("button", { name: "Unduh strip" });
        await expect(btn).toBeEnabled({ timeout: 30000 });
        const [download] = await Promise.all([
          p.waitForEvent("download"),
          btn.click(),
        ]);
        downloads.push(await readFile(await download.path()));
        expect(download.suggestedFilename()).toBe("imaginez-ldr.png");
      }
      expect(downloads[0].equals(downloads[1])).toBe(true);
      expect(uploads).toEqual([]);
    } finally {
      await b.close();
    }
  });
}
