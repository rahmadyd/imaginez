import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test.beforeEach(async ({ page }) => {
  const seed = JSON.parse(await readFile("public/seed/strip-1x6.json", "utf8"));
  const grid = JSON.parse(await readFile("public/seed/grid-2x3.json", "utf8"));
  const templates = [
    seed,
    grid,
    { ...seed, id: "short", name: "Tiga pose", slots: seed.slots.slice(0, 3) },
  ];
  await page.route("**/api/templates", (r) =>
    r.fulfill({ json: { templates } })
  );
  await page.route("**/api/templates/*/overlay", (r) =>
    r.fulfill({
      path:
        "public/seed/" +
        (r.request().url().includes("grid-") ? "grid-2x3" : "strip-1x6") +
        ".png",
      contentType: "image/png",
    })
  );
});

test("klasifikasi jumlah foto dan pilihan terlihat di dua ukuran layar", async ({
  page,
}) => {
  await page.goto("/booth");
  const filter = page.getByRole("combobox", { name: "Jumlah foto" });
  const next = page.getByRole("button", { name: "Lanjut" });
  await expect(next).toBeDisabled();
  await page.locator(".frame-ticket").first().click();
  await expect(next).toBeEnabled();
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 720 });
    await expect(next).toBeInViewport({ ratio: 1 });
    await expect(page.locator(".frame-print").first()).toBeVisible();
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(Array.from(document.images).map((img) => img.decode()));
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBe(width);
    await page.screenshot({
      path: "test-results/frames-" + width + ".png",
      fullPage: true,
    });
  }
  await filter.click();
  await page.screenshot({ path: "test-results/frames-filter.png" });
  await page.keyboard.press("Escape");
  await filter.selectOption("3");
  await expect(page.locator(".frame-ticket")).toHaveCount(1);
  await expect(next).toBeDisabled();
  await page.getByRole("button", { name: /Tiga pose/ }).click();
  await filter.selectOption("all");
  await expect(page.getByRole("button", { name: /Tiga pose/ })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
});
test("LDR menyimpan pilihan hanya setelah dikonfirmasi", async ({ page }) => {
  await page.goto("/ldr");
  await page.getByRole("button", { name: "Together" }).click();
  await page.getByRole("button", { name: /Frame Klasik/ }).click();
  await page.getByRole("button", { name: "Gunakan frame" }).click();
  await expect(page.getByRole("button", { name: "Ganti frame" })).toHaveCount(
    0
  );
  await expect(
    page.getByRole("button", { name: "Setuju & buat undangan" })
  ).toBeVisible();
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 720 });
    await page.screenshot({ path: "test-results/consent-" + width + ".png" });
  }
  await page.getByRole("button", { name: "Kembali" }).click();
  await expect(
    page.getByRole("button", { name: /Frame Klasik/ })
  ).toHaveAttribute("aria-pressed", "true");
});

test("galeri kosong, gagal dan coba lagi", async ({ page }) => {
  let available = false;
  await page.route("**/api/templates", (route) =>
    route.fulfill(available ? { json: { templates: [] } } : { status: 503 })
  );
  await page.goto("/booth");
  await expect(page.getByRole("button", { name: "Coba lagi" })).toBeVisible();
  available = true;
  await page.getByRole("button", { name: "Coba lagi" }).click();
  await expect(page.getByText(/Belum ada frame/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Lanjut" })).toBeDisabled();
});

test("tombol mode sejajar dan fokus keyboard terlihat", async ({ page }) => {
  await page.goto("/ldr");
  const side = page.getByRole("button", { name: "Side by Side" });
  const together = page.getByRole("button", { name: "Together" });
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 720 });
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.screenshot({ path: "test-results/style-" + width + ".png" });
    await side.focus();
    await page.keyboard.press("Tab");
    await expect(together).toBeFocused();
    await expect(together).toHaveCSS("outline-style", "solid");
    const first = await side.boundingBox();
    const second = await together.boundingBox();
    expect(first?.height).toBeGreaterThanOrEqual(44);
    expect(second?.height).toBe(first?.height);
    if (width >= 640) expect(second?.y).toBe(first?.y);
    else expect(second?.x).toBe(first?.x);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.getByRole("button", { name: "Kembali" }).click();
  }
});

for (const mode of ["solo", "Side by Side", "Together"]) {
  test("kelompok frame dan filter dalam mode " + mode, async ({ page }) => {
    const seed = JSON.parse(
      await readFile("public/seed/strip-1x6.json", "utf8")
    );
    const frames = Array.from({ length: 10 }, (_, i) => ({
      ...seed,
      id: "print-" + i,
      name: "Cetakan " + i,
    }));
    await page.route("**/api/templates", (r) =>
      r.fulfill({
        json: {
          templates: [
            ...frames,
            {
              ...seed,
              id: "one",
              name: "Kotak",
              frameType: "square",
              slots: [seed.slots[0]],
            },
          ],
        },
      })
    );
    await page.goto(mode === "solo" ? "/booth" : "/ldr");
    if (mode !== "solo") await page.getByRole("button", { name: mode }).click();
    const group = page.getByRole("region", { name: "Photostrip · 10 desain" });
    const toggle = group.getByRole("button", { name: "Lihat semua 10 desain" });
    await expect(group.locator(".frame-ticket")).toHaveCount(4);
    await toggle.click();
    await expect(group.locator(".frame-ticket")).toHaveCount(10);
    await group.getByRole("button", { name: /Cetakan 8/ }).click();
    await group
      .getByRole("button", { name: "Tampilkan lebih sedikit" })
      .click();
    await expect(
      group.getByRole("button", { name: /Cetakan 8/ })
    ).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("combobox", { name: "Jumlah foto" }).selectOption("1");
    await expect(group).toHaveCount(0);
    await expect(
      page
        .getByRole("region", { name: "Square · 1 desain" })
        .locator(".frame-ticket")
    ).toHaveCount(1);
    await expect(
      page.getByRole("button", {
        name: mode === "solo" ? "Lanjut" : "Gunakan frame",
      })
    ).toBeDisabled();
    await page.getByRole("button", { name: "Reset filter" }).click();
    await expect(group.locator(".frame-ticket")).toHaveCount(4);
  });
}
