import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { bucket, purge, sweep } from "@/lib/qr-cleanup";

const row = {id:"a".repeat(32), storage_key:"qr/"+"a".repeat(32)+".png", expires_at:new Date(0).toISOString()};
function fakeStorage() {
  const remove = vi.fn().mockResolvedValue({error:null});
  const eq = vi.fn().mockResolvedValue({error:null});
  const from = vi.fn(() => ({remove}));
  const limit = vi.fn(async () => ({data:[row],error:null}));
  const db = {storage:{from}, from:()=>({
    delete:()=>({eq}),
    select:()=>({lte:()=>({order:()=>({limit})})}),
  })} as unknown as SupabaseClient;
  return {remove,eq,from,db};
}

describe("QR expiry", () => {
  it("keeps active photos until expiry", async () => {
    const {db,remove} = fakeStorage();
    await expect(purge(db,{...row,expires_at:new Date(Date.now()+300000).toISOString()})).rejects.toThrow();
    expect(remove).not.toHaveBeenCalled();
  });
  it("sweeps without downloads and retries storage errors before deleting metadata", async () => {
    const {db,remove,eq,from} = fakeStorage();
    remove.mockResolvedValueOnce({error:true});
    await expect(sweep(db,"templates")).rejects.toThrow();
    expect(eq).not.toHaveBeenCalled();
    await sweep(db,"templates");
    expect(from).toHaveBeenCalledWith(bucket);
    expect(remove).toHaveBeenCalledWith([row.storage_key]);
    expect(eq).toHaveBeenCalledWith("id",row.id);
  });
  it("restricts legacy cleanup to share objects", async () => {
    const {db,remove,from} = fakeStorage();
    await expect(purge(db,{...row,storage_key:"templates/foo.png"})).rejects.toThrow();
    expect(remove).not.toHaveBeenCalled();
    await purge(db,{...row,storage_key:"shares/"+row.id+".png"},"old");
    expect(from).toHaveBeenCalledWith("old");
  });
});
