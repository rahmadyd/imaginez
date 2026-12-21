// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { camera } from "../../src/features/ldr/camera";

function source(deviceId: string) {
  const track = { getSettings: () => ({ deviceId }), stop: vi.fn() };
  return { track, getTracks: () => [track], getVideoTracks: () => [track] };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("keeps a working camera on failure, then replaces and releases it without audio", async () => {
  const old = source("integrated");
  const usb = source("usb");
  const getUserMedia = vi
    .fn()
    .mockResolvedValueOnce(old)
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce(usb);
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  const cam = await camera(vi.fn());
  await expect(cam.switchDevice("missing")).rejects.toThrow();
  expect(cam.deviceId()).toBe("integrated");
  expect(old.track.stop).not.toHaveBeenCalled();
  await cam.switchDevice("usb");
  expect(getUserMedia).toHaveBeenLastCalledWith({
    audio: false,
    video: expect.objectContaining({ deviceId: { exact: "usb" } }),
  });
  expect(old.track.stop).toHaveBeenCalledOnce();
  expect(cam.deviceId()).toBe("usb");
  cam.wipe();
  expect(usb.track.stop).toHaveBeenCalledOnce();
});

it("opens the camera only on request and releases each replaced source", async () => {
  const device = source("integrated");
  const getUserMedia = vi.fn().mockResolvedValue(device);
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  const cam = await camera(vi.fn(), true);
  const first = { close: vi.fn() } as unknown as ImageBitmap;
  const second = { close: vi.fn() } as unknown as ImageBitmap;
  cam.usePhoto(first);
  expect(getUserMedia).not.toHaveBeenCalled();
  await cam.switchDevice();
  expect(first.close).toHaveBeenCalledOnce();
  expect(cam.deviceId()).toBe("integrated");
  cam.usePhoto(second);
  expect(device.track.stop).toHaveBeenCalledOnce();
  cam.wipe();
  cam.wipe();
  expect(second.close).toHaveBeenCalledOnce();
});
