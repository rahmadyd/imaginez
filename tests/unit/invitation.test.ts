import { expect, it } from "vitest";
import { z } from "zod";
import { resolveInvitation } from "../../src/features/ldr/invitation";

it("uses one short URL-safe invitation for both browsers", async () => {
  const host = await resolveInvitation("");
  expect(host.fragment).toMatch(/^[a-zA-Z0-9_-]{22}$/);
  expect(await resolveInvitation(host.fragment)).toEqual(host);
  expect(z.string().uuid().parse(host.id)).not.toBe(
    z.string().uuid().parse(host.invite)
  );
  expect((await resolveInvitation("")).id).not.toBe(host.id);
});

it("accepts old invitations and rejects incomplete ones", async () => {
  const id = crypto.randomUUID(),
    invite = crypto.randomUUID();
  const fragment = id + "/" + invite;
  expect(await resolveInvitation(fragment)).toEqual({ id, invite, fragment });
  await expect(resolveInvitation("short")).rejects.toThrow();
  await expect(resolveInvitation(id + "/")).rejects.toThrow();
});
