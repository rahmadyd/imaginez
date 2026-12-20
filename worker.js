import app from "./.open-next/worker.js";
import { DurableObject } from "cloudflare:workers";
import { Room } from "./src/features/ldr/room";

export class LdrRoom extends DurableObject {
  async exchange(message) {
    return this.ctx.blockConcurrencyWhile(async () => {
      const room = new Room(await this.ctx.storage.get("session"));
      const result = room.exchange(message);
      if (result.changed) {
        if (room.session) {
          await this.ctx.storage.setAlarm(room.session.until);
          await this.ctx.storage.put("session", room.session);
        } else await this.ctx.storage.deleteAll();
      }
      return result;
    });
  }
  async alarm() {
    await this.ctx.storage.deleteAll();
  }
}
export default app;
