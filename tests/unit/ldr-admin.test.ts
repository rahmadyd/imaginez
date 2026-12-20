import { it, expect, vi, afterEach } from "vitest";
import { readFile } from "node:fs/promises";
import { GET } from "@/app/api/backgrounds/route";
import { POST, DELETE } from "@/app/api/admin/backgrounds/route";
const auth = vi.hoisted(() => ({ isAdminRequest: vi.fn() }));
vi.mock("@/lib/auth", () => auth);
afterEach(() => {
  vi.unstubAllEnvs();
});
it("restricts background changes to admins and isolates template files", async () => {
  vi.stubEnv("SUPABASE_URL", "");
  const url = "http://localhost/api/backgrounds";
  auth.isAdminRequest.mockResolvedValue(false);
  expect((await POST(new Request(url))).status).toBe(401);
  expect((await DELETE(new Request(url))).status).toBe(401);
  auth.isAdminRequest.mockResolvedValue(true);
  expect((await DELETE(new Request(url + "?id=overlay.png"))).status).toBe(400);
  const name = "Test-" + crypto.randomUUID();
  const bytes = await readFile("public/seed/strip-1x6.png");
  const body = new FormData();
  body.set("name", name);
  body.set(
    "file",
    new Blob([new Uint8Array(bytes)], { type: "image/png" }),
    "test.png"
  );
  expect((await POST(new Request(url, { method: "POST", body }))).status).toBe(
    201
  );
  const ids: string[] = await (await GET(new Request(url))).json();
  const id = ids.find((id) => id.endsWith("_" + name + ".png"));
  expect(id).toBeTruthy();
  const req = new Request(url + "?id=" + id);
  try {
    expect((await GET(req)).status).toBe(200);
  } finally {
    expect((await DELETE(req)).status).toBe(204);
  }
  expect((await GET(req)).status).toBe(404);
});
