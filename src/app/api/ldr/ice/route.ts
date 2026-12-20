import { checkRateLimit } from "@/lib/rate-limit";
export async function GET(req: Request) {
  if (req.headers.get("sec-fetch-site") !== "same-origin")
    return new Response(null, { status: 403 });
  const source = req.headers.get("cf-connecting-ip") ?? "local";
  if (!checkRateLimit("turn:" + source, 30, 60000).ok)
    return new Response(null, { status: 429 });
  const id = process.env.CLOUDFLARE_TURN_KEY_ID;
  const token = process.env.CLOUDFLARE_TURN_TOKEN;
  if (id && token) {
    const response = await fetch(
      "https://rtc.live.cloudflare.com/v1/turn/keys/" +
        encodeURIComponent(id) +
        "/credentials/generate-ice-servers",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ttl: 1800 }),
        cache: "no-store",
      }
    ).catch(() => null);
    if (response?.ok)
      return Response.json(await response.json(), {
        headers: { "Cache-Control": "no-store" },
      });
  }
  return Response.json({});
}
