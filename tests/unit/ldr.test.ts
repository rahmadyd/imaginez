import { afterEach, describe, it, expect, vi } from "vitest";
import { Room } from "@/features/ldr/room";
import { pose, bounds, poseSchema } from "@/features/ldr/stage";
import { buildContentSecurityPolicy } from "@/lib/csp";

function create() {
  const room = new Room();
  room.exchange({
    action: "create",
    invite: "private",
    sdp: "offer",
    key: "host",
  });
  return room;
}
describe("LDR", () => {
  afterEach(() => {
    vi.useRealTimers();
  });
  it("reserves the invitation for one guest and answer for host only", () => {
    const room = create();
    expect(
      room.exchange({ action: "join", key: "stranger", invite: "other" }).status
    ).toBe(403);
    expect(
      room.exchange({ action: "join", key: "guest", invite: "private" }).sdp
    ).toBe("offer");
    expect(
      room.exchange({ action: "join", key: "third", invite: "private" }).status
    ).toBe(403);
    expect(
      room.exchange({ action: "answer", key: "third", sdp: "fake" }).status
    ).toBe(403);
    expect(
      room.exchange({ action: "answer", key: "guest", sdp: "answer" }).status
    ).toBe(200);
    expect(room.exchange({ action: "poll", key: "guest" }).status).toBe(403);
    expect(room.exchange({ action: "poll", key: "host" }).sdp).toBe("answer");
    room.exchange({ action: "close", key: "host" });
    expect(room.session).toBeUndefined();
  });
  it("expires an unused invitation after five minutes", () => {
    vi.useFakeTimers();
    const room = create();
    vi.advanceTimersByTime(300000);
    expect(
      room.exchange({ action: "join", key: "guest", invite: "private" }).status
    ).toBe(410);
  });
  it("scales around each independent center", () => {
    const a = pose(true),
      b = pose(false);
    expect(bounds(a, 1000, 500, 1)).toEqual([70, 0, 500, 500]);
    expect(bounds({ ...b, size: 2 }, 1000, 500, 1)).toEqual([
      180, -250, 1000, 1000,
    ]);
    expect(poseSchema.safeParse({ ...a, x: 2 }).success).toBe(false);
  });
  it("limits WASM compilation to the LDR document", () => {
    const normal = { nonce: "abcd", isDev: false };
    expect(buildContentSecurityPolicy(normal)).not.toContain(
      "wasm-unsafe-eval"
    );
    const policy = buildContentSecurityPolicy({ ...normal, ldr: true });
    expect(policy).toContain("'wasm-unsafe-eval'");
    expect(policy).not.toContain("'unsafe-eval'");
    expect(policy).toContain("connect-src 'self';");
  });
});
