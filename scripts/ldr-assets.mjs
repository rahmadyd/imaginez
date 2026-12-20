import { copyFileSync, mkdirSync, readdirSync } from "node:fs";
const dir = "node_modules/@mediapipe/tasks-vision/wasm";
mkdirSync("public/ldr-assets", { recursive: true });
for (const file of readdirSync(dir)) {
  if (file.startsWith("vision_wasm_"))
    copyFileSync(dir + "/" + file, "public/ldr-assets/" + file);
}
for (const file of ["LICENSE", "NOTICE"]) {
  copyFileSync("node_modules/@mediapipe/tasks-vision/" + file, "public/ldr-assets/" + file);
}
