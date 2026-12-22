import { NextRequest, NextResponse } from "next/server";
import { listAllTemplates, createTemplate, putOverlay, deleteOverlay } from "@/lib/templates-repo";
import { validatePngBuffer } from "@/lib/png";
import { isAdminRequest } from "@/lib/auth";
import { z } from "zod";

import {slotSchema} from "@/features/templates/schema";
import {recognitionFields} from "@/features/templates/recognition";
const metaSchema = z.object({
  ...recognitionFields,
  name: z.string().min(1),
  canvas: z.object({ w: z.number().int().positive().max(6000), h: z.number().int().positive().max(6000) }),
  slots: z.array(slotSchema),
  background: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default("#ffffff"),
  bleed: z.number().int().nonnegative().default(0),
  photoPosition: z.enum(["behind", "front"]).default("behind"),
  published: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export async function GET() {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const templates = await listAllTemplates();
  return NextResponse.json({ templates });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const form = await req.formData();
  const file = form.get("file");
  const metaRaw = form.get("meta");
  if (!(file instanceof File)) return NextResponse.json({ error: "File PNG diperlukan." }, { status: 400 });
  if (file.type && file.type !== "image/png") return NextResponse.json({ error: "File harus PNG." }, { status: 400 });
  if(file.size>8*1024*1024)return NextResponse.json({error:"Ukuran file maksimal 8 MB."},{status:400});
  const buf = Buffer.from(await file.arrayBuffer());
  const valid = validatePngBuffer(buf,false);
  if (!valid.ok) return NextResponse.json({ error: valid.error }, { status: 400 });

  let meta: z.infer<typeof metaSchema>;
  try {
    meta = metaSchema.parse(metaRaw ? JSON.parse(String(metaRaw)) : {});
  } catch (e) {
    return NextResponse.json({ error: "Metadata tidak valid.", detail: String(e) }, { status: 400 });
  }
  if(meta.canvas.w!==valid.width||meta.canvas.h!==valid.height)return NextResponse.json({error:"Ukuran kanvas harus sesuai dengan PNG."},{status:400});
  if((meta.isActive||meta.published)&&(!meta.slots.length||meta.slots.some(s=>s.review)))return NextResponse.json({error:"Periksa area foto sebelum publikasi."},{status:400});
  for (const s of meta.slots) {
    if (s.x + s.w > valid.width || s.y + s.h > valid.height) {
      return NextResponse.json({ error: "Semua slot harus berada dalam batas canvas." }, { status: 400 });
    }
  }

  const id = crypto.randomUUID();
  const overlayKey = `${id}.png`;
  try {
    await putOverlay(overlayKey, buf);

    const now = new Date().toISOString();
    const all = await listAllTemplates();
    await createTemplate({
      id,
      name: meta.name,
      canvas: meta.canvas,
      slots: meta.slots, frameType:meta.frameType,detectionMode:meta.detectionMode,
      overlayKey,
      bleed: meta.bleed ?? 0,
      background: meta.background,
      photoPosition: meta.photoPosition ?? "behind",
      published: meta.published ?? false,
      isActive: meta.isActive ?? meta.published ?? false,
      usageCount: 0,
      sort: all.length,
      createdAt: now,
      updatedAt: now,
    });
  } catch (e) {
    try { await deleteOverlay(overlayKey); } catch { /* ignore */ }
    const detail = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: "Gagal menyimpan template.", detail }, { status: 500 });
  }
  return NextResponse.json({ id, ok: true }, { status: 201 });
}
