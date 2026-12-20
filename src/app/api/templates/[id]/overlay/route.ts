import { getCloudflareContext } from "@opennextjs/cloudflare";
import { overlayUrl } from "@/features/templates/overlay-url";
import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { getTemplate, streamOverlay } from "@/lib/templates-repo";

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
    return new NextResponse("Not found", { status: 404 });
  }
  const layer = req.nextUrl.searchParams.get("layer");

  const updatedAt = req.nextUrl.searchParams.get("v");
  // Cache only versioned public artwork, never admin previews, photos or HTML.
  const edge =
    typeof caches === "undefined"
      ? undefined
      : (caches as CacheStorage & { default?: Cache }).default;
  const cacheKey =
    edge && updatedAt && updatedAt.length <= 48
      ? new URL(overlayUrl({ id, updatedAt }, layer === "base"), req.url).href
      : null;
  if (edge && cacheKey) {
    const hit = await edge.match(cacheKey).catch(() => undefined);
    if (hit) return hit;
  }
  try {
    const tpl = await getTemplate(id);
    if (tpl) {
      const key = layer === "base" ? tpl.baseLayerKey : tpl.overlayKey;
      if (layer === "base" && !key)
        return new NextResponse("Not found", { status: 404 });
      if (key) {
        const stream = await streamOverlay(key);
        if (stream) {
          const response = new Response(stream, {
            headers: {
              "Content-Type": "image/png",
              "Cache-Control": "public, max-age=3600",
            },
          });
          if (edge && cacheKey && tpl.isActive && tpl.updatedAt === updatedAt) {
            try {
              const { ctx } = getCloudflareContext();
              ctx.waitUntil(
                edge.put(cacheKey, response.clone()).catch(() => undefined)
              );
            } catch {
              // A missing cache binding must not turn a successful download into a 404.
            }
          }
          return response;
        }
      }
    }
  } catch {
    // fall through to seed
  }

  if (layer === "base") return new NextResponse("Not found", { status: 404 });
  const filePath = path.join(process.cwd(), "public", "seed", `${id}.png`);
  try {
    const data = await fs.readFile(filePath);
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
