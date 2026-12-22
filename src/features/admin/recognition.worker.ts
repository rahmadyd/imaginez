import { analyze, readMask } from "./auto-detect";
self.onmessage = ({ data: { image, options } }) => {
  try {
    const { width, height } = image;
    const mask = readMask(new OffscreenCanvas(width, height), image, options);
    self.postMessage(analyze(mask, width, height, options));
  } catch {
    self.postMessage(null);
  } finally {
    image.close();
  }
};
