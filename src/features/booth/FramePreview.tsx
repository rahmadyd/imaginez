import { overlayUrl } from "@/features/templates/overlay-url";
import type { ClientTemplate } from "@/features/templates/schema";

export function FramePreview({
  template,
  onError,
}: {
  template: ClientTemplate;
  onError: () => void;
}) {
  const { canvas, slots, photoPosition } = template;
  const portraits = (
    <svg
      aria-hidden
      viewBox={["0 0", canvas.w, canvas.h].join(" ")}
      className="absolute inset-0 w-full h-full"
    >
      {slots.map(({ x, y, w, h, rotate, radius }, i) => (
        <g
          key={i}
          transform={
            "rotate(" +
            (rotate || 0) +
            " " +
            (x + w / 2) +
            " " +
            (y + h / 2) +
            ")"
          }
        >
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            rx={radius || 0}
            fill={i % 2 ? "var(--frame-sepia)" : "var(--frame-cream)"}
          />
          <svg
            x={x}
            y={y}
            width={w}
            height={h}
            viewBox="0 0 100 100"
            preserveAspectRatio="xMidYMax meet"
          >
            <g
              fill="var(--frame-portrait)"
              transform={i % 2 ? "translate(100 0) scale(-1 1)" : undefined}
            >
              <path d="M10 100Q12 78 33 74Q45 70 42 57H59Q56 70 66 74Q87 78 90 100Z" />
              <ellipse cx="50" cy="44" rx="18" ry="23" />
              <path d="M32 54Q19 19 50 15Q75 13 70 49L56 31L32 54Z" />
            </g>
          </svg>
        </g>
      ))}
    </svg>
  );
  return (
    <span
      aria-hidden
      className="frame-print"
      style={{
        aspectRatio: canvas.w / canvas.h,
        width: "min(100cqw, " + (100 * canvas.w) / canvas.h + "cqh)",
        backgroundColor: template.background,
      }}
    >
      {photoPosition !== "front" && portraits}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={overlayUrl(template)}
        alt=""
        width={canvas.w}
        height={canvas.h}
        decoding="async"
        className="absolute inset-0 w-full h-full"
        onError={onError}
      />
      {photoPosition === "front" && portraits}
    </span>
  );
}
