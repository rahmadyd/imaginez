// A frame is sent atomically in ordered 16 KiB parts, including on browsers with small SCTP limits.
export function wire(
  dc: RTCDataChannel,
  received: (type: string, data: Blob) => Promise<void>,
  control: (text: string) => void,
  fail: () => void
) {
  let chunks: ArrayBuffer[] = [],
    length = 0,
    type = "";
  let queue = Promise.resolve();
  let pending = 0,
    disposed = false;
  dc.onmessage = ({ data }) => {
    if (typeof data === "string") {
      if (data.length > 4096) return fail();
      if (data.startsWith("@")) {
        if (type || !/^@(frame|photo|backdrop)$/.test(data)) return fail();
        type = data.slice(1);
      } else if (data === "!" && type) {
        const blob = new Blob(chunks),
          kind = type;
        type = "";
        chunks = [];
        length = 0;
        // Under load, drop stale preview frames before decoding. Never skip a capture.
        if (kind === "frame" && pending >= 2) return;
        if (pending >= 8) return fail();
        pending++;
        queue = queue
          .then(() => (disposed ? undefined : received(kind, blob)))
          .catch(fail)
          .finally(() => {
            pending--;
          });
      } else control(data);
    } else if (
      type &&
      data instanceof ArrayBuffer &&
      (length += data.byteLength) <= 8388608
    )
      chunks.push(data);
    else fail();
  };
  return {
    send(obj: object) {
      if (dc.readyState === "open") dc.send(JSON.stringify(obj));
    },
    async image(kind: string, blob: Blob) {
      const data = await blob.arrayBuffer();
      if (dc.readyState !== "open") return;
      dc.send("@" + kind);
      for (let i = 0; i < data.byteLength; i += 16384)
        dc.send(data.slice(i, i + 16384));
      dc.send("!");
    },
    wipe() {
      disposed = true;
      chunks = [];
      dc.onmessage = null;
      dc.close();
    },
  };
}
