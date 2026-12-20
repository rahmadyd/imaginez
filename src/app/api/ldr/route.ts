import { getCloudflareContext } from "@opennextjs/cloudflare";
import { z } from "zod";
import { Room } from "@/features/ldr/room";
const key = z.string().uuid();
const schema = z
  .object({
    id: key,
    key,
    invite: key.optional(),
    action: z.enum(["create", "join", "answer", "poll", "close"]),
    sdp: z.string().max(32000).startsWith("v=0").optional(),
  })
  .strict();
const dev = new Map<string, Room>();
type Binding = {
  idFromName(id: string): unknown;
  get(id: unknown): Pick<Room, "exchange">;
};
export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null, { status: 415 });
  if (Number(req.headers.get("content-length")) > 36000)
    return new Response(null, { status: 413 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const { id, ...msg } = parsed.data;
  let room: Pick<Room, "exchange">;
  if (process.env.NODE_ENV === "development") {
    if (!dev.has(id) && msg.action === "create") {
      dev.set(id, new Room());
      setTimeout(() => dev.delete(id), 300000);
    }
    room = dev.get(id) ?? new Room();
  } else {
    const { LDR_ROOM } = getCloudflareContext().env as unknown as {
      LDR_ROOM: Binding;
    };
    room = LDR_ROOM.get(LDR_ROOM.idFromName(id));
  }
  const result = await room.exchange(msg);
  if (
    process.env.NODE_ENV === "development" &&
    msg.action === "close" &&
    result.changed
  )
    dev.delete(id);
  return Response.json(
    { sdp: result.sdp },
    { status: result.status, headers: { "Cache-Control": "no-store" } }
  );
}
