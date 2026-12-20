import { z } from "zod";
import type { ClientTemplate } from "@/features/templates/schema";
import { wipe } from "@/features/session/wipe";
import { camera, surface } from "./camera";
import { connect } from "./connect";
import { wire } from "./wire";
import { stage, pose, poseSchema, type Pose } from "./stage";
import { scenery } from "./scenery";

export type View = {
  link: string;
  connected: boolean;
  ready: boolean;
  automatic: boolean;
  remoteReady: boolean;
  count: number;
  photos: ImageBitmap[];
  template: ClientTemplate;
  together: boolean;
  position: Pose;
  invalidBackground?: boolean;
  busy: boolean;
  bg: string;
  done: boolean;
};
function encode(c: HTMLCanvasElement, format = "image/webp", quality = 0.8) {
  return new Promise<Blob>((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(Error())), format, quality)
  );
}
export function session(
  canvas: HTMLCanvasElement,
  invitation: string,
  templates: ClientTemplate[],
  selected: ClientTemplate,
  mode: boolean,
  update: (state: View) => void,
  error: (lost: boolean) => void
) {
  const host = !invitation;
  const s: View = {
    link: "",
    connected: false,
    ready: false,
    automatic: false,
    remoteReady: false,
    count: 0,
    photos: [],
    template: selected,
    together: mode,
    position: pose(host),
    busy: true,
    bg: "real",
    done: false,
  };
  let other = pose(!host),
    hostFront = false,
    closed = false,
    configured = false;
  let peer: ImageBitmap | undefined,
    bg: ImageBitmap | null = null;
  let cam: Awaited<ReturnType<typeof camera>> | undefined;
  let transport: ReturnType<typeof wire> | undefined;
  let dc: RTCDataChannel | undefined;
  let disconnect: (() => void) | undefined;
  let lastFrame = Date.now();
  let ownFrame = false;
  let partnerSlot = -1;
  let loop: ReturnType<typeof setTimeout> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expiry = setTimeout(() => fail(true), 30 * 60000);
  function publish() {
    if (!closed) update({ ...s });
  }
  function stop() {
    clearTimeout(expiry);
    clearTimeout(loop);
    clearTimeout(timer);
    disconnect?.();
    transport?.wipe();
    cam?.wipe();
    peer?.close();
    bg?.close();
    wipe({ canvases: [canvas] });
  }
  function fail(lost = false) {
    if (!closed && !s.done) {
      dispose();
      error(lost);
    }
  }
  function dispose() {
    if (closed) return;
    closed = true;
    stop();
    wipe({ photos: s.photos });
    s.photos = [];
  }
  function resize() {
    const slot = s.template.slots[s.photos.length],
      ratio = slot.w / slot.h;
    canvas.width = Math.max(1, Math.min(1440, Math.round(960 * ratio)));
    canvas.height = Math.max(1, Math.round(canvas.width / ratio));
  }
  function paint() {
    if (!cam || !peer || closed || s.done) return;
    const me = { image: cam.layer, pose: s.position },
      them = { image: peer, pose: other };
    stage(canvas, s.together, bg, host ? [me, them] : [them, me], hostFront);
  }
  async function frame() {
    if (closed || s.done || !cam || !dc) return;
    if (s.connected && Date.now() - lastFrame > 20000) return fail(true);
    await cam.frame(
      s.together || !!bg || s.bg === "blur",
      s.together ? null : bg,
      !s.together && s.bg === "blur",
      s.together ? 1 : canvas.width / canvas.height / 2
    );
    if (closed || s.done) return;
    ownFrame = true;
    paint();
    if (peer && !s.connected) {
      s.connected = true;
      s.busy = false;
      publish();
    }
    if (dc.bufferedAmount < 90000)
      await transport!.image("frame", await encode(cam.layer));
    loop = setTimeout(() => void frame().catch(() => fail()), 70);
  }
  async function setup() {
    if (configured) return;
    configured = true;
    if (s.together) {
      bg = await scenery("studio");
      s.bg = "studio";
    }
    if (closed) {
      bg?.close();
      return;
    }
    resize();
    publish();
    await frame();
  }
  function accept(photo: ImageBitmap) {
    if (closed || s.done) {
      photo.close();
      return;
    }
    s.photos = [...s.photos, photo];
    s.ready = false;
    s.remoteReady = partnerSlot === s.photos.length;
    s.count = 0;
    if (s.photos.length === s.template.slots.length) {
      s.done = true;
      cam?.wipe();
      clearTimeout(loop);
      timer = setTimeout(stop, 15000);
    } else {
      resize();
      if (s.automatic) ready();
    }
    publish();
  }
  async function shoot() {
    if (closed) return;
    const blob = await encode(canvas, "image/jpeg", 0.97);
    if (closed) return;
    // Commit locally before a fast guest can acknowledge the next pose.
    const photo = await createImageBitmap(blob);
    try {
      if (!closed) await transport!.image("photo", blob);
    } catch (error) {
      photo.close();
      throw error;
    }
    accept(photo);
  }
  function tick(n: number) {
    s.count = n;
    publish();
    transport?.send({ kind: "tick", n });
    timer = setTimeout(
      () => (n > 1 ? tick(n - 1) : void shoot().catch(() => fail())),
      1000
    );
  }
  function maybeStart() {
    if (
      host &&
      !s.busy &&
      !s.done &&
      !closed &&
      s.ready &&
      s.remoteReady &&
      !s.count
    )
      tick(3);
  }
  function message(text: string) {
    try {
      const msg = z
        .object({
          kind: z.string(),
          slot: z.number().int().nonnegative().optional(),
          id: z.string().optional(),
          together: z.boolean().optional(),
          value: poseSchema.optional(),
          n: z.number().int().min(1).max(3).optional(),
        })
        .parse(JSON.parse(text));
      if (msg.kind === "setup" && !host && !configured) {
        const t = templates.find((t) => t.id === msg.id);
        if (!t) throw Error();
        s.template = t;
        s.together = !!msg.together;
        void setup().catch(() => fail());
      }
      if (msg.kind === "pose" && msg.value) other = msg.value;
      if (msg.kind === "front") hostFront = !host;
      if (msg.kind === "ready") {
        // Control messages can arrive while the last photo is still decoding.
        const slot = msg.slot ?? s.photos.length;
        if (
          slot < s.photos.length ||
          slot > s.photos.length + (s.count ? 1 : 0)
        )
          return;
        partnerSlot = slot;
        s.remoteReady = slot === s.photos.length;
        maybeStart();
      }
      if (msg.kind === "tick" && !host && s.ready && msg.n) s.count = msg.n;
      if (msg.kind === "received" && host && s.done) stop();
      publish();
    } catch {
      fail();
    }
  }
  async function receive(kind: string, blob: Blob) {
    if (closed || s.done) return;
    const image = await createImageBitmap(blob);
    if (closed || s.done) {
      image.close();
      return;
    }
    if (kind === "frame") {
      lastFrame = Date.now();
      peer?.close();
      peer = image;
      if (!s.connected && ownFrame) {
        paint();
        s.connected = true;
        s.busy = false;
        publish();
      }
    } else if (kind === "photo" && !host && s.ready && s.count) {
      accept(image);
      if (s.done) transport?.send({ kind: "received" });
    } else if (kind === "backdrop") {
      bg?.close();
      bg = image;
      s.bg = "shared";
      publish();
      if (host && s.together) await transport!.image("backdrop", blob);
    } else image.close();
  }
  async function start() {
    publish();
    cam = await camera(() => fail());
    if (closed) {
      cam.wipe();
      return;
    }

    disconnect = connect(
      invitation,
      (url) => {
        s.link = url;
        publish();
      },
      (channel) => {
        dc = channel;
        transport = wire(channel, receive, message, () => fail());
        if (host) {
          transport.send({ kind: "setup", id: selected.id, together: mode });
          void setup().catch(() => fail());
        }
      },
      () => fail(s.connected)
    );
  }
  void start().catch(() => fail());
  async function background(value: string, file?: File, share = false) {
    if (s.busy || s.count || closed || s.done) return;
    s.invalidBackground = false;
    s.busy = true;
    publish();
    try {
      if (value !== "shared") {
        const next =
          value === "real" || value === "blur"
            ? null
            : await scenery(value, file);
        if (closed || s.done) {
          next?.close();
          return;
        }
        bg?.close();
        bg = next;
        s.bg = value;
      }
      if (share || s.together) {
        if (bg) {
          const source = surface(bg.width, bg.height);
          source.getContext("2d")!.drawImage(bg, 0, 0);
          const blob = await encode(source, "image/jpeg", 0.94);
          source.width = 0;
          await transport?.image("backdrop", blob);
        }
      }
    } catch {
      s.invalidBackground = true;
    } finally {
      s.busy = false;
      publish();
      maybeStart();
    }
  }
  function ready() {
    if (!s.connected || s.ready || s.busy || s.done || closed) return;
    s.ready = true;
    transport?.send({ kind: "ready", slot: s.photos.length });
    publish();
    maybeStart();
  }
  return {
    dispose,
    background,
    ready,
    automatic(value: boolean) {
      s.automatic = value;
      publish();
    },
    deviceId: () => cam?.deviceId(),
    async switchDevice(id: string) {
      if (!cam || s.busy || s.ready || s.count || closed || s.done) return;
      s.busy = true;
      publish();
      try {
        await cam.switchDevice(id);
      } finally {
        s.busy = false;
        publish();
      }
    },
    move(value: Pose) {
      s.position = poseSchema.parse(value);
      transport?.send({ kind: "pose", value });
      publish();
    },
    front() {
      hostFront = host;
      transport?.send({ kind: "front" });
      paint();
    },
  };
}
