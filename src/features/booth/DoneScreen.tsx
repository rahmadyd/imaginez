"use client";

import { copy } from "@/lib/copy";
import { Button } from "@/components/Button";
import { Sunburst, GrainOverlay, FiligreeCorners, TheatreDivider, MarqueeStrip } from "@/components/ornaments/TheatreOrnaments";

export function DoneScreen({ onAgain }: { onAgain: () => void }) {
  return (
    <main className="min-h-[100dvh] bg-paper text-ink flex items-center justify-center p-6 relative overflow-hidden">
      <Sunburst className="opacity-50" />
      <GrainOverlay />
      <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse 50% 35% at 50% 50%, rgba(212,175,55,0.07) 0%, transparent 70%)" }} />
      <div className="relative text-center flex flex-col items-center gap-4 max-w-lg lg:max-w-xl border border-brass/50 p-[2px] bg-paper-2/30">
        <FiligreeCorners size={30} inset="inset-1" />
        <div className="border border-brass/30 px-8 py-10 flex flex-col items-center gap-4 bg-paper-2/50 relative">
          <MarqueeStrip count={8} className="w-full" />
          <h1 className="font-display text-3xl font-semibold text-gold">{copy.s5.title}</h1>
          <TheatreDivider className="w-full max-w-[220px]" />
          <p className="font-body text-sm text-ink-2">{copy.s5.note}</p>
          <Button onClick={onAgain} className="mt-2">{copy.s5.again}</Button>
        </div>
      </div>
    </main>
  );
}
