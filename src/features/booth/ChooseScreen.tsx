"use client";

import { useMemo, useState } from "react";
import { copy } from "@/lib/copy";
import { Button } from "@/components/Button";
import type { ClientTemplate } from "@/features/templates/schema";
import { Sunburst, SpotlightBeams, GrainOverlay, FiligreeCorners, TheatreDivider, MarqueeStrip, ScallopedValance, SideDrape, RibbonBadge } from "@/components/ornaments/TheatreOrnaments";

type LoadState = "loading" | "ready" | "empty" | "error";
export function ChooseScreen({ loadState, templates, selectedId, onSelect, onNext, onRetry }: {
  loadState: LoadState; templates: ClientTemplate[]; selectedId: string | null;
  onSelect: (id: string) => void; onNext: () => void; onRetry: () => void;
}) {
  const slotOptions = useMemo(() => {
    const set = new Set(templates.map((t) => t.slots.length));
    return Array.from(set).sort((a, b) => a - b);
  }, [templates]);
  const [slotFilter, setSlotFilter] = useState<string>("all");
  const filtered = useMemo(() => {
    if (slotFilter === "all") return templates;
    const n = Number(slotFilter);
    return templates.filter((t) => t.slots.length === n);
  }, [templates, slotFilter]);

  return (
    <main className="min-h-[100dvh] bg-paper text-ink p-4 pb-28 flex justify-center relative overflow-hidden">
      <Sunburst className="opacity-70" />
      <SpotlightBeams />
      <GrainOverlay />
      <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse 60% 35% at 50% 20%, rgba(212,175,55,0.10) 0%, transparent 70%)" }} />
      <SideDrape side="left" />
      <SideDrape side="right" />
      <div className="relative w-full max-w-[560px] z-10">
        <ScallopedValance className="mb-2" />
        <header className="relative mb-4 p-[1px] border border-brass/60 bg-paper-2/30">
          <FiligreeCorners size={28} inset="inset-1" />
          <div className="border border-brass/30 px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex flex-col gap-2">
              <RibbonBadge>Babak I</RibbonBadge>
              <h1 className="font-display text-2xl font-semibold text-gold tracking-wide">{copy.s1.header}</h1>
            </div>
            <div className="hidden sm:flex flex-col items-end gap-2">
              <MarqueeStrip count={5} className="w-[90px]" />
              <span className="font-body text-[10px] uppercase tracking-[0.2em] text-ink-2">{copy.s1.gallery}</span>
            </div>
          </div>
        </header>
        <MarqueeStrip count={12} className="mb-2 px-1" />
        <TheatreDivider className="mb-4" />
        {loadState === "ready" && slotOptions.length > 1 && (
          <label className="mb-4 flex items-center gap-3 font-body text-xs uppercase tracking-[0.14em] text-ink-2">
            <span>{copy.s1.slotFilter}</span>
            <select
              value={slotFilter}
              onChange={(e) => setSlotFilter(e.target.value)}
              className="border border-brass/60 bg-paper-2 text-ink px-2 py-2 min-h-[40px]"
            >
              <option value="all">{copy.s1.allFrames}</option>
              {slotOptions.map((n) => (
                <option key={n} value={String(n)}>{copy.s1.photoCount(n)}</option>
              ))}
            </select>
          </label>
        )}
        {loadState === "loading" && (
          <div className="grid grid-cols-2 gap-3">
            {[0,1,2,3].map(i => <div key={i} className="aspect-[3/4] bg-paper-2 border border-brass/30 animate-pulse" />)}
          </div>
        )}
        {loadState === "empty" && <p className="font-body text-ink-2">{copy.s1.empty}</p>}
        {loadState === "error" && (
          <div className="flex flex-col gap-3">
            <p className="text-ink-2">{copy.s1.error}</p>
            <Button variant="secondary" onClick={onRetry}>{copy.s1.retry}</Button>
          </div>
        )}
            {loadState === "ready" && filtered.length === 0 && <p className="font-body text-ink-2">{copy.s1.noMatch}</p>}
        {loadState === "ready" && filtered.length > 0 && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {filtered.map(t => {
                const isSelected = t.id === selectedId;
                return (
                  <button key={t.id} onClick={() => onSelect(t.id)}
                    className={`relative text-left p-[1px] bg-paper-2 flex flex-col transition-colors ${isSelected ? "border border-gold" : "border border-brass/40 hover:border-brass/70"}`}>
                    <FiligreeCorners size={22} inset="inset-1" />
                    <div className={`relative flex flex-col gap-2 p-2 pb-7 border ${isSelected ? "border-gold/50" : "border-brass/20"}`}>
                      <div className="w-full bg-paper border border-brass/30 flex items-center justify-center overflow-hidden aspect-[3/4]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`/api/templates/${t.id}/overlay`} alt={`${t.name}, ${copy.s1.photoCount(t.slots.length)}`} className="w-full h-full object-contain" width={t.canvas?.w ?? 1200} height={t.canvas?.h ?? 3600} decoding="async" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-display text-sm text-ink truncate">{t.name}</p>
                        <p className="font-body text-[11px] uppercase tracking-[0.14em] text-ink-2">{copy.s1.photoCount(t.slots.length)}</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            <TheatreDivider className="mt-5 mb-2" />
            <MarqueeStrip count={10} className="px-2 opacity-80" />
          </>
        )}
      </div>
      <div className="fixed bottom-0 left-0 right-0 z-20 p-4 bg-paper border-t border-brass/40 flex justify-center" style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}>
        <div className="w-full max-w-[560px]"><Button className="w-full" disabled={!selectedId} onClick={onNext}>{copy.s1.next}</Button></div>
      </div>
    </main>
  );
}
