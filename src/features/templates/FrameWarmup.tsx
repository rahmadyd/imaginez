"use client";

import { useEffect } from "react";
import { fetchPublishedTemplates } from "./client";
import { overlayUrl } from "./overlay-url";

export function FrameWarmup() {
  useEffect(() => {
    const { connection } = navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    };
    if (connection?.saveData || connection?.effectiveType?.includes("2g")) return;
    let active = true;
    // Both modes use the same public artwork. Limit speculative downloads
    // even if the admin publishes a much larger catalog.
    void fetchPublishedTemplates()
      .then((templates) => {
        if (!active) return;
        for (const template of templates.slice(0, 5)) {
          const image = new Image();
          image.fetchPriority = "low";
          image.src = overlayUrl(template);
        }
      })
      .catch(() => {
        // The picker retries independently and handles errors there.
      });
    return () => {
      active = false;
    };
  }, []);
  return null;
}
