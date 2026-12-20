import { afterEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { overlayUrl } from "../../src/features/templates/overlay-url";
import { GET } from "../../src/app/api/templates/[id]/overlay/route";

const { lookup, download } = vi.hoisted(() => ({
  lookup: vi.fn(),
  download: vi.fn(),
}));
vi.mock("@/lib/templates-repo", () => ({
  getTemplate: lookup,
  streamOverlay: download,
}));
vi.mock("@opennextjs/cloudflare", () => ({
  getCloudflareContext: () => ({ ctx: { waitUntil: vi.fn() } }),
}));
const frame = {
  id: "sample",
  updatedAt: "2026-01-01T00:00:00.000Z",
  isActive: true,
  overlayKey: "a.png",
  baseLayerKey: "b.png",
};
const request = (path: string) =>
  GET(new NextRequest("https://example.org" + path), {
    params: Promise.resolve({ id: frame.id }),
  });
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it("reuses public artwork, separating base layers and revisions", async () => {
  const saved = new Map<string, Response>();
  vi.stubGlobal("caches", {
    default: {
      match: async (key: string) => saved.get(key)?.clone(),
      put: async (key: string, res: Response) => saved.set(key, res),
    },
  });
  lookup.mockResolvedValue(frame);
  download.mockImplementation(async (key: string) => new Response(key).body);
  for (const base of [false, false, true, true]) {
    const response = await request(overlayUrl(frame, base));
    expect(await response.text()).toBe(base ? "b.png" : "a.png");
  }
  expect(lookup).toHaveBeenCalledTimes(2);
  expect(download).toHaveBeenCalledTimes(2);
  const next = {
    ...frame,
    updatedAt: "2026-02-01T00:00:00Z",
    overlayKey: "new.png",
  };
  lookup.mockResolvedValue(next);
  expect(await (await request(overlayUrl(next))).text()).toBe("new.png");
  expect(saved.size).toBe(3);
});

it("bypasses edge writes for inactive or mismatched versions and tolerates failed cache reads", async () => {
  const put = vi.fn();
  vi.stubGlobal("caches", {
    default: { match: vi.fn().mockRejectedValue(new Error()), put },
  });
  download.mockImplementation(async () => new Response("png").body);
  lookup
    .mockResolvedValueOnce({ ...frame, isActive: false })
    .mockResolvedValue(frame);
  for (const path of [
    overlayUrl(frame),
    overlayUrl({ ...frame, updatedAt: "old" }),
    "/api/templates/sample/overlay",
  ]) {
    expect(await (await request(path)).text()).toBe("png");
  }
  expect(put).not.toHaveBeenCalled();
});
