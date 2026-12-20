import { isAdminRequest } from "@/lib/auth";
import { save, remove, valid } from "@/features/ldr/backgrounds";
import { validatePngBuffer } from "@/lib/png";

export async function POST(req: Request) {
  if (!(await isAdminRequest())) return new Response(null, { status: 401 });
  const form = await req.formData();
  const name = String(form.get("name") ?? "").trim();
  const file = form.get("file");
  if (
    !(file instanceof File) ||
    file.size > 8388608 ||
    !/^[a-zA-Z0-9 -]{1,48}$/.test(name)
  )
    return new Response(null, { status: 400 });
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!validatePngBuffer(bytes, false).ok)
    return new Response(null, { status: 400 });
  await save(name, bytes);
  return new Response(null, { status: 201 });
}
export async function DELETE(req: Request) {
  if (!(await isAdminRequest())) return new Response(null, { status: 401 });
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!valid.test(id)) return new Response(null, { status: 400 });
  await remove(id);
  return new Response(null, { status: 204 });
}
