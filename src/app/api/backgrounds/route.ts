import { valid, list, load } from "@/features/ldr/backgrounds";
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id)
    return Response.json(await list(), {
      headers: { "Cache-Control": "no-store" },
    });
  const data = valid.test(id) ? await load(id) : null;
  return data
    ? new Response(new Uint8Array(data), {
        headers: { "Content-Type": "image/png" },
      })
    : new Response(null, { status: 404 });
}
