export function galleryCrop(
  w: number,
  h: number,
  aspect: number,
  zoom: number,
  x: number,
  y: number
) {
  const width = Math.min(w, h * aspect) / zoom;
  const height = width / aspect;
  return [(w - width) * x, (h - height) * y, width, height] as const;
}
