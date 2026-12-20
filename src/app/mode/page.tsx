import { ImagineWordmark } from "@/components/ornaments/ImagineWordmark";
import { FrameWarmup } from "@/features/templates/FrameWarmup";
import Link from "next/link";
import { copy } from "@/lib/copy";
import {
  Sunburst,
  GrainOverlay,
  SpotlightBeams,
  ScallopedValance,
  MarqueeStrip,
  TheatreDivider,
  FiligreeCorners,
} from "@/components/ornaments/TheatreOrnaments";

export default function ModePage() {
  const m = copy.mode;
  return (
    <main className="relative isolate min-h-dvh bg-paper text-ink grid place-items-center px-5 pt-14 pb-4">
      <FrameWarmup />
      <Sunburst className="opacity-50" />
      <GrainOverlay />
      <SpotlightBeams />
      <ScallopedValance className="absolute inset-x-0 top-0" />
      <section className="relative w-full max-w-2xl lg:max-w-4xl text-center flex flex-col items-center gap-4">
        <ImagineWordmark variant="display" />
        <h1 className="font-display text-3xl sm:text-4xl">{m.title}</h1>
        <TheatreDivider className="max-w-xs" />
        <div className="grid sm:grid-cols-2 w-full gap-4">
          {[false, true].map((duo) => (
            <a
              key={String(duo)}
              href={duo ? "/ldr" : "/booth"}
              className="mode-ticket group relative grid place-items-center gap-3 border border-brass bg-paper-2 px-5 py-4 hover:bg-curtain focus-visible:outline-gold transition-colors motion-reduce:transition-none"
            >
              <FiligreeCorners size={32} />
              <MarqueeStrip count={9} className="w-full px-5" />
              <svg
                viewBox="0 0 120 86"
                aria-hidden
                className="w-24 sm:w-32 text-brass"
              >
                {(duo ? [-1, 1] : [0]).map((i) => (
                  <g
                    key={i}
                    transform={
                      "translate(" +
                      (60 + i * 22) +
                      " 42) rotate(" +
                      i * 10 +
                      ")"
                    }
                  >
                    <rect
                      x="-25"
                      y="-34"
                      width="50"
                      height="70"
                      fill="var(--ink)"
                    />
                    <rect
                      x="-22"
                      y="-31"
                      width="44"
                      height="54"
                      fill="var(--curtain)"
                    />
                    <circle cx="0" cy="-12" r="10" fill="var(--ink)" />
                    <path
                      d="M-18 22 Q-18 2 0 2 Q18 2 18 22Z"
                      fill="var(--ink)"
                    />
                    <path d="M-10 29H10" stroke="currentColor" />
                  </g>
                ))}
              </svg>
              <h2 className="text-2xl font-display text-gold">
                {duo ? m.duo : m.solo}
              </h2>
              <p className="text-sm lg:text-base text-ink-2 font-body">
                {duo ? m.duoNote : m.soloNote}
              </p>
              <span
                className="w-full border-t border-dashed border-brass/60 pt-2 text-gold text-xl"
                aria-hidden
              >
                →
              </span>
            </a>
          ))}
        </div>
        <Link
          className="action action-tertiary"
          href="/"
        >
          {m.back}
        </Link>
      </section>
    </main>
  );
}
