import type { ClientTemplate } from "./schema";

// The picker and compositor must request exactly the same public asset.
export function overlayUrl(
  template: Pick<ClientTemplate, "id" | "updatedAt">,
  base = false
) {
  const params = new URLSearchParams();
  if (base) params.set("layer", "base");
  if (template.updatedAt) params.set("v", template.updatedAt);
  const query = params.toString();
  return (
    "/api/templates/" +
    encodeURIComponent(template.id) +
    "/overlay" +
    (query ? "?" + query : "")
  );
}
