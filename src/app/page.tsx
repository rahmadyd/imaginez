"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { copy } from "@/lib/copy";
import { Button, Card, Divider, MarqueeText, CameraIcon, ChevronRightIcon } from "@/components/ornaments/TheatreOrnaments";
import { trackEvent } from "@/lib/track-client";

const PAGE_VIEW_KEY = "pb_page_view_tracked";

export default function Home() {
  const router = useRouter();
  const [entering, setEntering] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(PAGE_VIEW_KEY)) return;
      sessionStorage.setItem(PAGE_VIEW_KEY, "1");
      trackEvent({ event_type: "page_view" });
    } catch {
      trackEvent({ event_type: "page_view" });
    }
  }, []);

  const enter = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      router.push("/booth");
      return;
    }
    setEntering(true);
    window.setTimeout(() => router.push("/booth"), 250);
  };

  return (
    <main className="min-h-[100dvh] w-full flex items-center justify-center px-6 bg-[var(--bg)] bg-pattern-dots">
      <div 
        className="relative z-10 w-full max-w-[480px] flex flex-col items-center gap-6"
        style={{ 
          opacity: entering ? 0 : 1, 
          transform: entering ? "translateY(16px)" : "none",
          transition: "opacity 250ms var(--ease), transform 250ms var(--ease)",
        }}
      >
        {/* Marquee header */}
        <MarqueeText className="w-full mb-4" />

        {/* Card */}
        <Card variant="default" className="w-full p-8" style={{ borderRadius: "var(--radius-lg)" }}>
          <div className="flex flex-col items-center gap-6 text-center">
            {/* Logo */}
            <div className="flex flex-col items-center gap-2">
              <span className="w-16 h-16 rounded-[var(--radius)] flex items-center justify-center" style={{ background: "var(--primary)", border: "var(--border)", boxShadow: "var(--shadow-sm)" }}>
                <CameraIcon size={30} strokeWidth={2.5} className="text-[var(--ink)]" />
              </span>
              <span className="font-display uppercase" style={{ fontSize: "clamp(40px, 10vw, 72px)", lineHeight: 1.1 }}>
                IMAGINE Z
              </span>
              <p className="font-body text-[16px] text-[var(--muted)] max-w-[280px]">
                {copy.s0.subtitle}
              </p>
            </div>

            <Divider className="w-full" />

            <p className="font-mono text-[12px] text-[var(--muted)] uppercase tracking-[0.1em]">
              {copy.s0.note}
            </p>

            {/* CTA */}
            <Button onClick={enter} variant="primary" className="w-full" style={{ height: "56px", fontSize: "16px" }}>
              MASUK
              <ChevronRightIcon size={18} strokeWidth={2.5} className="ml-1" />
            </Button>

            <Link 
              href="/privasi" 
              className="font-body text-[13px] text-[var(--muted)] hover:text-[var(--ink)] transition-colors underline-offset-2 hover:underline"
            >
              Privasi
            </Link>
          </div>
        </Card>
      </div>
    </main>
  );
}