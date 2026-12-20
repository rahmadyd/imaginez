import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import path from "path";

const IMAGE = path.join(process.cwd(), "public", "seed", "strip-1x6.png");

test.describe("alur galeri", () => {
  test("foto dari galeri langsung mengisi slot tanpa menyalakan kamera", async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __cameraStreams?: MediaStream[] };
      w.__cameraStreams = [];
      const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = async (constraints: MediaStreamConstraints) => {
        const stream = await original(constraints);
        w.__cameraStreams?.push(stream);
        return stream;
      };
    });

    const seed = JSON.parse(await readFile("public/seed/strip-1x6.json", "utf8"));
    const total = seed.slots.length;
    await page.route("**/api/templates", route => route.fulfill({ json: { templates: [seed] } }));
    await page.route("**/api/templates/strip-1x6/overlay", route =>
      route.fulfill({ path: IMAGE, contentType: "image/png" })
    );
    let uploads = 0;
    await page.route("**/api/share", route => {
      uploads++;
      return route.fulfill({status:201,json:{url:"http://localhost:3000/share/test",expiresAt:new Date(Date.now()+300000).toISOString()}});
    });
    await page.goto("/booth", { waitUntil: "networkidle" });
    await page.locator("button:has(img)").first().click();
    await page.getByRole("button", { name: "Lanjut" }).click();

    // tombol galeri di layar izin harus benar-benar membuka pemilih file
    const permissionInput = page.locator('input[type="file"][aria-label="Pakai foto dari galeri"]');
    await expect(permissionInput).toHaveCount(1);
    await permissionInput.setInputFiles(IMAGE);

    // langsung ke layar pengisian slot, bukan viewfinder kamera
    await expect(page.getByRole("heading", { name: "Pilih foto dari galeri" })).toBeVisible({ timeout: 15000 });
    await expect(page.getByLabel("Ambil foto")).toHaveCount(0);

    // satu foto terisi, sisa slot kosong
    await expect(page.getByText(`1 dari ${total} foto dipilih`)).toBeVisible({ timeout: 15000 });

    await expect(page.getByRole("button",{name:"Tambah foto dari galeri"})).toBeInViewport({ratio:1});
    await page.screenshot({path:"test-results/galeri-pc.png"});
    // kamera tidak pernah dinyalakan
    const cameraStreams = await page.evaluate(() => (window as unknown as { __cameraStreams?: MediaStream[] }).__cameraStreams?.length ?? 0);
    expect(cameraStreams).toBe(0);

    // tambah foto lagi lewat galeri, tanpa kamera
    const fillInput = page.locator('input[type="file"][aria-label="Tambah foto dari galeri"]');
    await fillInput.setInputFiles(Array.from({ length: total - 1 }, () => IMAGE));

    // semua slot terisi -> langsung ke review
    await expect(page.getByRole("heading", { name: "Hasil fotomu" })).toBeVisible({ timeout: 30000 });
    const cameraAfter = await page.evaluate(() => (window as unknown as { __cameraStreams?: MediaStream[] }).__cameraStreams?.length ?? 0);
    expect(cameraAfter).toBe(0);
    const strip = page.locator(".strip-printer canvas");
    await expect(strip).toBeVisible();
    await expect(strip).toHaveCSS("animation-name", "strip-print");
    await page.emulateMedia({reducedMotion:"reduce"});
    await expect(strip).toHaveCSS("animation-name", "none");
    for (const width of [390,1280]) {
      await page.setViewportSize({width,height:844});
      await page.screenshot({path:"test-results/strip-"+width+".png",fullPage:true});
    }
    await page.getByRole("button", { name: "Foto ulang" }).click();
    await expect(page.getByRole("button", { name: "Ulang foto 1" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Ulang semua" })).toBeVisible();
    await page.getByRole("button", { name: "Tutup" }).click();
    await page.getByRole("button",{name:"Cetak",exact:true}).click();
    for(const width of [4,2]){
      if(width===2) await page.getByRole("button",{name:/^2 × 6/}).click();
      await expect(page.locator("#print-strip canvas")).toHaveCount(width/2);
      await page.screenshot({path:"test-results/print-"+width+".png"});
      const pdf=await page.pdf({preferCSSPageSize:true});
      const contents=pdf.toString("latin1");
      expect(contents.match(/\/Type \/Page\b/g)).toHaveLength(1);
      expect(contents.match(/\/MediaBox \[[^\]]+\]/)?.[0]).toBe("/MediaBox [0 0 "+width*72+" 432]");
    }
    await page.getByRole("button",{name:"Tutup"}).click();
    expect(uploads).toBe(0);
    const shared = page.waitForResponse("**/api/share",{timeout:10000});
    await page.getByRole("button",{name:"QR Share"}).click();
    expect((await shared).status()).toBe(201);
    await expect(page.getByRole("link",{name:"Buka tautan"})).toBeVisible({timeout:15000});
    expect(uploads).toBe(1);
  });
});
