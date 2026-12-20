import { z } from "zod";

const legacy = z.tuple([z.string().uuid(), z.string().uuid()]);

// Keep the UUID format expected by the existing room API.
function uuid(bytes: Uint8Array) {
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
    ""
  );
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}

export async function resolveInvitation(fragment: string) {
  if (fragment.includes("/")) {
    const [id, invite] = legacy.parse(fragment.split("/"));
    return { id, invite, fragment };
  }
  const token =
    fragment ||
    btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))))
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .slice(0, 22);
  if (!/^[A-Za-z0-9_-]{21}[AQgw]$/.test(token))
    throw new Error("Invalid invitation");
  // Both browsers derive the same room and access token locally. The seed stays in the fragment.
  const digest = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token))
  );
  return {
    id: uuid(digest.slice(0, 16)),
    invite: uuid(digest.slice(16)),
    fragment: token,
  };
}
