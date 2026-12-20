import { getBucket, getSupabase, isSupabaseConfigured } from "@/lib/db";
import { getOverlay, putOverlay, deleteOverlay } from "@/lib/templates-repo";
import { readdir } from "node:fs/promises";
import path from "node:path";

export const valid = /^[a-f0-9-]{36}_[a-zA-Z0-9-]{1,48}\.png$/;
export async function list() {
  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabase()
      .storage.from(getBucket())
      .list("ldr", { limit: 1000 });
    if (error) throw error;
    return data.map((row) => row.name).filter((name) => valid.test(name));
  }
  // Workers without Supabase still offer the built-in scenes, without a filesystem.
  if (process.env.NODE_ENV === "production") return [];
  const files = await readdir(
    path.join(process.env.IMAGINEZ_DATA_DIR || "data", "overlays")
  ).catch(() => [] as string[]);
  return files
    .filter((n) => n.startsWith("ldr_"))
    .map((n) => n.slice(4))
    .filter((n) => valid.test(n));
}
export const load = (id: string) => getOverlay("ldr/" + id);
export async function save(name: string, file: Buffer) {
  const id = crypto.randomUUID() + "_" + name.replace(/ +/g, "-") + ".png";
  if (!valid.test(id)) throw Error();
  await putOverlay("ldr/" + id, file);
}
export async function remove(id: string) {
  if (!valid.test(id)) throw Error();
  if (!isSupabaseConfigured()) return deleteOverlay("ldr/" + id);
  const { error } = await getSupabase()
    .storage.from(getBucket())
    .remove(["ldr/" + id]);
  if (error) throw error;
}
