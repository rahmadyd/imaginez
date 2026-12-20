import { surface } from "./camera";
import { cover } from "./stage";
export async function scenery(choice: string, file?: File) {
  const canvas = surface(1280, 960),
    ctx = canvas.getContext("2d")!;
  const token = (s: string) =>
    getComputedStyle(document.documentElement)
      .getPropertyValue("--" + s)
      .trim();
  function rect(color: string, x = 0, y = 0, w = 1280, h = 960) {
    ctx.fillStyle = color.startsWith("#") ? color : token(color);
    ctx.fillRect(x, y, w, h);
  }
  rect("paper");
  if (file || choice.endsWith(".png")) {
    const blob: Blob = file
      ? file
      : await (
          await fetch("/api/backgrounds?id=" + encodeURIComponent(choice))
        ).blob();
    if (blob.size > 8388608) throw Error();
    const image = await createImageBitmap(blob);
    cover(ctx, image, 0, 1280, 960);
    image.close();
  } else if (choice === "curtain") {
    for (let i = 0; i < 1280; i += 80) {
      const g = ctx.createLinearGradient(i, 0, i + 80, 0);
      g.addColorStop(0, token("paper"));
      g.addColorStop(0.65, token("booth-red"));
      g.addColorStop(1, token("paper"));
      ctx.fillStyle = g;
      ctx.fillRect(i, 0, 80, 960);
    }
  } else if (choice === "city") {
    rect("night");
    for (let i = 0; i < 1280; i += 80) {
      const y = 280 + Math.round(Math.sin(i) * 180);
      rect("paper", i, y, 78);
      for (let j = y + 12; j < 960; j += 26)
        if (Math.cos(j * i) > 0) rect("brass", i + 18, j, 14, 10);
    }
  } else if (choice === "sunset") {
    const g = ctx.createLinearGradient(0, 0, 0, 600);
    g.addColorStop(0, token("curtain"));
    g.addColorStop(1, token("sunset"));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1280, 600);
    ctx.fillStyle = token("ink");
    ctx.beginPath();
    ctx.arc(640, 410, 112, 0, Math.PI * 2);
    ctx.fill();
    rect("sea", 0, 600);
  } else if (choice === "retro") {
    rect("ink");
    for (let x = 0; x < 1280; x += 64)
      for (let y = 0; y < 960; y += 64)
        if ((x + y) % 128) rect("brass", x, y, 64, 64);
  } else if (choice.startsWith("#")) rect(choice);
  else {
    const g = ctx.createRadialGradient(640, 360, 0, 640, 360, 820);
    g.addColorStop(0, token("ink"));
    g.addColorStop(1, token("ink-2"));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1280, 960);
  }
  const result = await createImageBitmap(canvas);
  canvas.width = 0;
  return result;
}
