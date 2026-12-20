import { useEffect, useRef } from "react";
import { copy } from "@/lib/copy";
import {
  MarqueeStrip,
  FiligreeCorners,
} from "@/components/ornaments/TheatreOrnaments";

export function StyleDialog({ pick }: { pick: (together: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const t = copy.ldr;
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const back = () => window.location.replace("/mode");
  return (
    <dialog
      ref={ref}
      aria-labelledby="style-title"
      onCancel={back}
      className="style-dialog m-auto w-full max-w-xl bg-paper-2 text-ink border border-brass p-5 font-body"
    >
      <FiligreeCorners size={28} />
      <MarqueeStrip count={12} className="px-4" />
      <h1
        id="style-title"
        className="font-display text-3xl text-gold text-center my-5"
      >
        {t.choose}
      </h1>
      <div className="grid sm:grid-cols-2 gap-3">
        {[false, true].map((pair) => (
          <button
            key={String(pair)}
            className="style-option grid gap-3 items-center p-4 text-left border border-brass bg-paper hover:bg-curtain"
            onClick={() => pick(pair)}
            aria-label={pair ? t.together : t.side}
          >
            <svg
              viewBox="0 0 112 72"
              width="112"
              aria-hidden="true"
              className="text-brass mx-auto"
            >
              <rect
                x="1"
                y="1"
                width="110"
                height="70"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
              {!pair && (
                <path
                  d="M56 1V71"
                  stroke="currentColor"
                  strokeDasharray="4 3"
                />
              )}
              {[false, true].map((right) => (
                <g
                  key={String(right)}
                  transform={`translate(${56 + (right ? 1 : -1) * (pair ? 16 : 28)} ${pair && right ? 6 : 0})`}
                  fill={right ? "var(--brass)" : "var(--ink)"}
                >
                  <circle cy="24" r="11" />
                  <path d="M-20 61Q-20 39 0 39T20 61Z" />
                </g>
              ))}
            </svg>
            <span>
              <strong className="block text-gold text-lg">
                {pair ? t.together : t.side}
              </strong>
              <span className="text-sm">
                {pair ? t.sharedPose : t.separate}
              </span>
            </span>
          </button>
        ))}
      </div>
      <button className="action action-tertiary w-full mt-3" onClick={back}>
        {copy.mode.back}
      </button>
    </dialog>
  );
}
