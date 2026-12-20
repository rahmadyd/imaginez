import { resolveInvitation } from "./invitation";
import type { Signal } from "./room";
export function connect(
  invitation: string,
  onInvite: (url: string) => void,
  onOpen: (channel: RTCDataChannel) => void,
  fail: () => void
) {
  const host = !invitation;
  let room: Awaited<ReturnType<typeof resolveInvitation>> | undefined;
  const key = crypto.randomUUID();
  const iceServers: RTCIceServer[] = [
    { urls: "stun:stun.cloudflare.com:3478" },
  ];
  const pc = new RTCPeerConnection({ iceServers });
  const abort = new AbortController();
  let ended = false,
    connected = false;
  const timeout = setTimeout(fail, 300000);
  async function exchange(action: Signal["action"], sdp?: string) {
    if (!room) throw new Error("Missing invitation");
    const { id, invite } = room;
    const response = await fetch("/api/ldr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, id, key, invite, sdp }),
      signal: action === "close" ? undefined : abort.signal,
      keepalive: action === "close",
    });
    if (!response.ok) throw Error();
    return (await response.json()).sdp as string | undefined;
  }
  function channel(dc: RTCDataChannel) {
    dc.binaryType = "arraybuffer";
    dc.onopen = () => {
      if (ended || connected) return;
      connected = true;
      clearTimeout(timeout);
      onOpen(dc);
      if (host) void exchange("close").catch(() => {});
    };
    dc.onclose = () => {
      if (!ended) fail();
    };
  }
  pc.onconnectionstatechange = () => {
    if (!ended && pc.connectionState === "failed") fail();
  };
  async function describe() {
    await pc.setLocalDescription();
    if (pc.iceGatheringState !== "complete")
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, 4000);
        pc.onicegatheringstatechange = () => {
          if (pc.iceGatheringState === "complete") {
            clearTimeout(timer);
            resolve();
          }
        };
      });
    return pc.localDescription!.sdp;
  }
  async function start() {
    room = await resolveInvitation(invitation);
    if (ended) return;
    const relay: { iceServers?: RTCIceServer[] } = await fetch("/api/ldr/ice", {
      signal: abort.signal,
    }).then((r) => (r.ok ? r.json() : {}));
    if (relay.iceServers)
      pc.setConfiguration({
        iceServers: relay.iceServers
          .map((server) => ({
            ...server,
            urls: [server.urls].flat().filter((url) => !url.includes(":53")),
          }))
          .filter((server) => server.urls.length > 0),
      });
    if (host) {
      channel(pc.createDataChannel("studio"));
      await exchange("create", await describe());
      onInvite(location.origin + "/ldr#" + room.fragment);
      while (!ended) {
        await new Promise((r) => setTimeout(r, 1500));
        const sdp = await exchange("poll");
        if (sdp) {
          await pc.setRemoteDescription({ type: "answer", sdp });
          break;
        }
      }
    } else {
      pc.ondatachannel = (e) => channel(e.channel);
      const sdp = await exchange("join");
      await pc.setRemoteDescription({ type: "offer", sdp });
      await exchange("answer", await describe());
    }
  }
  void start().catch(() => {
    if (!ended) fail();
  });
  return () => {
    ended = true;
    clearTimeout(timeout);
    abort.abort();
    pc.close();
    if (room && !connected) void exchange("close").catch(() => {});
  };
}
