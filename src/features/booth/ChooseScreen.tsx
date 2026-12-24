"use client";

import { ImagineWordmark } from "@/components/ornaments/ImagineWordmark";
import Link from "next/link";
import { useState } from "react";
import { copy } from "@/lib/copy";
import { Button } from "@/components/Button";
import type { ClientTemplate } from "@/features/templates/schema";
import {
  Sunburst,
  SpotlightBeams,
  GrainOverlay,
  FiligreeCorners,
  MarqueeStrip,
  ScallopedValance,
  SideDrape,
} from "@/components/ornaments/TheatreOrnaments";
import {
  groupFrames,
  previewFrames,
  previewLimit,
  typeSchema,
  type FrameType,
} from "@/features/templates/recognition";
import { FramePreview } from "./FramePreview";

type LoadState = "loading" | "ready" | "empty" | "error";
const t = copy.s1;
export function ChooseScreen({
  loadState,
  templates,
  selectedId,
  onSelect,
  onNext,
  onRetry,
  onBack,
}: {
  loadState: LoadState;
  templates: ClientTemplate[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onNext: () => void;
  onRetry: () => void;
  onBack?: () => void;
}) {
  const [filter, setFilter] = useState("all");
  const [failed, setFailedIds] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<Partial<Record<FrameType, boolean>>>(
    {}
  );
  const { counts, groups } = groupFrames(templates, filter);
  const visible = Array.from(groups.values()).flat();
  const labels = copy.recognition;
  const selected = visible.find(
    (frame) => frame.id === selectedId && !failed.includes(frame.id)
  );
  function changeFilter(value: string) {
    setFilter(value);
    setExpanded({});
  }
  const backStyle = "action action-tertiary";
  return (
    <main className="frame-gallery relative isolate min-h-dvh bg-paper text-ink font-body">
      <div
        aria-hidden
        className="fixed inset-0 overflow-hidden -z-10 pointer-events-none"
      >
        <Sunburst className="opacity-50" />
        <SpotlightBeams />
        <GrainOverlay />
        <SideDrape side="left" />
        <SideDrape side="right" />
      </div>
      <div className="frame-width">
        <ScallopedValance />
        <header className="flex items-center justify-between gap-3 py-2">
          {onBack ? (
            <button className={backStyle} onClick={onBack}>
              {copy.mode.back}
            </button>
          ) : (
            <Link className={backStyle} href="/mode">
              {copy.mode.back}
            </Link>
          )}
          <h1 className="font-display text-2xl sm:text-3xl text-gold font-semibold">
            {t.header}
          </h1>
          <ImagineWordmark />
        </header>
        <MarqueeStrip count={14} className="px-2" />
        {loadState === "ready" && (
          <>
            <div className="frame-bar">
              <label className="frame-filter">
                <span className="text-ink-2 text-sm">{t.slotFilter}</span>
                <span className="relative">
                  <select
                    value={filter}
                    onChange={(e) => changeFilter(e.target.value)}
                  >
                    <option value="all">{t.allFrames}</option>
                    {Array.from(counts)
                      .sort(([a], [b]) => a - b)
                      .map(([n, count]) => (
                        <option key={n} value={n}>
                          {t.photoCount(n)} · {t.frameCount(count)}
                        </option>
                      ))}
                  </select>
                  <svg
                    aria-hidden
                    viewBox="0 0 16 10"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-4 pointer-events-none text-brass"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <path d="M1 1l7 7 7-7" />
                  </svg>
                </span>
              </label>
              {filter !== "all" && (
                <button
                  className="action action-tertiary action-compact"
                  onClick={() => {
                    changeFilter("all");
                  }}
                >
                  {labels.reset}
                </button>
              )}
              <span role="status" className="font-mono text-xs text-ink-2">
                {t.frameCount(visible.length)}
              </span>
            </div>
            {typeSchema.options.map((key) => {
              const frames = groups.get(key);
              if (!frames) return null;
              const open = !!expanded[key];
              const shown = open ? frames : previewFrames(frames, selectedId);
              return (
                <section
                  key={key}
                  className="frame-collection"
                  aria-labelledby={`title-${key}`}
                >
                  <div className="frame-collection-heading">
                    <h2
                      id={`title-${key}`}
                      className="font-display text-xl text-gold"
                    >
                      {labels.types[key]}{" "}
                      <span className="font-body text-sm text-ink-2">
                        · {t.designs(frames.length)}
                      </span>
                    </h2>
                    {frames.length > previewLimit && (
                      <button
                        type="button"
                        className="action action-tertiary action-compact"
                        aria-expanded={open}
                        aria-controls={`frames-${key}`}
                        onClick={() =>
                          setExpanded((previous) => ({
                            ...previous,
                            [key]: !open,
                          }))
                        }
                      >
                        {open
                          ? t.collapseDesigns
                          : t.expandDesigns(frames.length)}
                      </button>
                    )}
                  </div>
                  <div className="frame-grid" id={`frames-${key}`}>
                    {shown.map((template) => {
                      const active = selected?.id === template.id;
                      const broken = failed.includes(template.id);
                      return (
                        <button
                          key={template.id}
                          type="button"
                          aria-pressed={active}
                          disabled={broken}
                          onClick={() => onSelect(template.id)}
                          className="frame-ticket"
                        >
                          <span className="frame-window">
                            <FiligreeCorners size={23} inset="inset-1" />
                            {broken ? (
                              <span className="text-xs text-center">
                                {t.unavailable}
                              </span>
                            ) : (
                              <FramePreview
                                template={template}
                                onError={() =>
                                  setFailedIds((ids) => [...ids, template.id])
                                }
                              />
                            )}
                            {active && (
                              <span className="frame-check">
                                <svg
                                  aria-hidden
                                  viewBox="0 0 24 24"
                                  width="22"
                                  height="22"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.5"
                                >
                                  <path d="m5 12 5 5 9-10" />
                                </svg>
                              </span>
                            )}
                          </span>
                          <span className="frame-caption">
                            <span className="font-mono text-sm break-words min-w-0">
                              {template.name}
                            </span>
                            <span className="text-xs text-brass whitespace-nowrap">
                              {t.photoCount(template.slots.length)}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </>
        )}
        {loadState === "loading" && (
          <div role="status" className="frame-grid mt-6">
            <span className="sr-only">{t.loading}</span>
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <span
                key={i}
                className="frame-window border border-brass/40 motion-safe:animate-pulse"
              >
                <span className="w-1/3 h-full bg-brass/20" />
              </span>
            ))}
          </div>
        )}
        {(loadState === "empty" ||
          loadState === "error" ||
          (loadState === "ready" && !visible.length)) && (
          <div className="relative text-center p-8 my-8 border border-brass bg-paper-2">
            <FiligreeCorners size={30} />
            <p role="status">
              {loadState === "error"
                ? t.error
                : loadState === "empty"
                  ? t.empty
                  : t.noMatch}
            </p>
            {loadState === "error" && (
              <Button className="mt-4" variant="secondary" onClick={onRetry}>
                {t.retry}
              </Button>
            )}
          </div>
        )}
      </div>
      <footer className="frame-footer">
        <div className="frame-width flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-ink-2">
              {selected ? t.selected : t.pick}
            </p>
            {selected && (
              <p className="truncate font-display text-lg text-gold">
                {selected.name}
              </p>
            )}
          </div>
          <Button
            disabled={!selected || loadState !== "ready"}
            className="shrink-0 sm:min-w-48"
            onClick={onNext}
          >
            {onBack ? t.use : t.next}
          </Button>
        </div>
      </footer>
    </main>
  );
}
