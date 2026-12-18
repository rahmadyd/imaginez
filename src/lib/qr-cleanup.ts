import type { SupabaseClient } from "@supabase/supabase-js";

export const bucket = "qr-private";
type RecordKey = {id: string; storage_key: string; expires_at: string};

export async function purge(db: SupabaseClient, row: RecordKey, legacyBucket = "templates") {
  if (Date.parse(row.expires_at) > Date.now()) throw new Error("QR still active");
  const old = row.storage_key.startsWith("shares/");
  if (!/^(shares|qr)\/[a-f0-9]{16,64}\.(png|jpg)$/.test(row.storage_key)) throw new Error("Invalid QR key");
  const {error} = await db.storage.from(old ? legacyBucket : bucket).remove([row.storage_key]);
  if (error) throw new Error("QR storage cleanup failed");
  const result = await db.from("photo_shares").delete().eq("id", row.id);
  if (result.error) throw new Error("QR metadata cleanup failed");
}

export async function sweep(db: SupabaseClient, legacyBucket: string) {
  const {data,error} = await db.from("photo_shares").select("id,storage_key,expires_at")
    .lte("expires_at", new Date().toISOString()).order("expires_at").limit(100);
  if (error) throw new Error("QR cleanup query failed");
  const results = await Promise.allSettled(data.map(row => purge(db, row, legacyBucket)));
  if (results.some(r => r.status === "rejected")) throw new Error("QR cleanup pending");
}
