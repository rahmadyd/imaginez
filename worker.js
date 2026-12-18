import app from "./.open-next/worker.js";
import { DurableObject } from "cloudflare:workers";
import { createClient } from "@supabase/supabase-js";
import { purge, sweep } from "./src/lib/qr-cleanup";

function database(env) {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } });
}

export class QrExpiry extends DurableObject {
  async schedule(record) {
    await this.ctx.storage.put("record", record);
    await this.ctx.storage.setAlarm(Date.parse(record.expires_at));
  }

  async alarm() {
    const record = await this.ctx.storage.get("record");
    if (!record) return;
    await purge(database(this.env), record);
    await this.ctx.storage.deleteAll();
  }
}

const worker = {
  ...app,
  async scheduled(event, env) {
    await sweep(database(env), env.SUPABASE_STORAGE_BUCKET || "templates");
  },
};

export default worker;
