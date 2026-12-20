export type Signal = {
  action: "create" | "join" | "answer" | "poll" | "close";
  key: string;
  invite?: string;
  sdp?: string;
};
type Session = {
  host: string;
  invite: string;
  guest?: string;
  offer: string;
  answer?: string;
  until: number;
};
export class Room {
  constructor(public session?: Session) {}
  exchange(m: Signal): { status: number; changed?: boolean; sdp?: string } {
    const s = this.session;
    if (m.action === "create" && !s && m.sdp && m.invite) {
      this.session = {
        host: m.key,
        invite: m.invite,
        offer: m.sdp,
        until: Date.now() + 300000,
      };
      return { status: 201, changed: true };
    }
    if (!s || s.until <= Date.now()) return { status: 410 };
    if (
      m.action === "join" &&
      m.invite === s.invite &&
      !s.guest &&
      m.key !== s.host
    ) {
      s.guest = m.key;
      return { status: 200, changed: true, sdp: s.offer };
    }
    if (m.action === "answer" && m.key === s.guest && !s.answer && m.sdp) {
      s.answer = m.sdp;
      return { status: 200, changed: true };
    }
    if (m.action === "poll" && m.key === s.host)
      return { status: 200, sdp: s.answer };
    if (m.action === "close" && (m.key === s.host || m.key === s.guest)) {
      this.session = undefined;
      return { status: 200, changed: true };
    }
    return { status: 403 };
  }
}
