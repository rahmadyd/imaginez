import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { ShareRecord } from "@/lib/share-store";
import { NextRequest, NextResponse } from "next/server";
import { randomToken, sanitizeName } from "@/lib/share";
import { insertShareRecord, uploadShareObject } from "@/lib/share-store";
import { purge } from "@/lib/qr-cleanup";
import { getSupabase, isSupabaseConfigured } from "@/lib/db";

const MAX_BYTES = 12 * 1024 * 1024;
const TTL_MS = 5 * 60 * 1000;

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Share tidak tersedia." }, { status: 503 });
  }
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "File diperlukan." }, { status: 400 });
  if (!/^image\/(png|jpeg)$/.test(file.type)) return NextResponse.json({ error: "Format tidak didukung." }, { status: 400 });
  if (file.size <= 0 || file.size > MAX_BYTES) return NextResponse.json({ error: "Ukuran file tidak valid." }, { status: 400 });

  const buf = Buffer.from(await file.arrayBuffer());
  const id = randomToken(16);
  const ext = file.type === "image/jpeg" ? "jpg" : "png";
  const storageKey = `qr/${id}.${ext}`;
  const expiresAt = new Date(Date.now() + TTL_MS).toISOString();
  const createdAt = new Date().toISOString();
  const contentType = file.type;

  try {
    const { env } = getCloudflareContext();
    const alarms = (env as unknown as { QR_EXPIRY: {
      idFromName(name: string): unknown;
      get(key: unknown): {schedule(record: ShareRecord): Promise<void>};
    }}).QR_EXPIRY;
    const record = { id, storage_key: storageKey, content_type: contentType, expires_at: expiresAt, created_at: createdAt };
    // Reserve cleanup before writing bytes, even if the upload response is lost.
    await insertShareRecord(record);
    await alarms.get(alarms.idFromName(id)).schedule(record);
    await uploadShareObject(storageKey, buf, contentType);
    if (Date.now() >= Date.parse(expiresAt)) {
      // A slow write may have completed after the original alarm.
      await purge(getSupabase(), record);
      throw new Error("Expired");
    }
  } catch {
    return NextResponse.json({ error: "Gagal membuat tautan." }, { status: 500 });
  }

  const origin = req.nextUrl.origin;
  return NextResponse.json({
    id,
    url: `${origin}/share/${id}`,
    expiresAt,
    filename: sanitizeName(file.name || `photobooth.${ext}`),
  }, { status: 201 });
}