"use client";

import { useEffect } from "react";
import { copy } from "@/lib/copy";
import { Card, Button, CloseIcon } from "@/components/ornaments/TheatreOrnaments";

export function Dialog({
  open,
  title,
  children,
  onClose,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}
      style={{ background: "var(--overlay)" }}>
      <Card variant="default" className="w-full max-w-md" style={{ borderRadius: "var(--radius-lg)" }}>
        <div className="flex items-center justify-between p-4 border-b border-[var(--ink)]">
          <h2 className="font-display text-[18px] text-[var(--ink)]">{title}</h2>
          <Button variant="ghost" onClick={onClose} aria-label={copy.common.close}>
            <CloseIcon size={20} strokeWidth={2.5} />
          </Button>
        </div>
        <div className="p-4">{children}</div>
      </Card>
    </div>
  );
}