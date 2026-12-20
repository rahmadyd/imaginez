import { copy } from "@/lib/copy";
import type { TrendPoint } from "./analytics";
const t = copy.admin;
export function TrendChart({ data }: { data: TrendPoint[] }) {
  const w = 720;
  const h = 240;
  const padL = 36;
  const padR = 12;
  const padT = 16;
  const padB = 28;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const maxY = Math.max(
    1,
    ...data.map((d) => Math.max(d.visitors, d.sessions))
  );
  const yMax = Math.ceil((maxY * 1.15) / 4) * 4;
  const x = (i: number) =>
    padL + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const y = (v: number) => padT + innerH - (v / yMax) * innerH;

  const line = (key: "visitors" | "sessions") =>
    data
      .map(
        (d, i) =>
          `${i === 0 ? "M" : "L"} ${x(i).toFixed(2)} ${y(d[key]).toFixed(2)}`
      )
      .join(" ");
  const area = (key: "visitors" | "sessions") => {
    if (!data.length) return "";
    const top = data
      .map(
        (d, i) =>
          `${i === 0 ? "M" : "L"} ${x(i).toFixed(2)} ${y(d[key]).toFixed(2)}`
      )
      .join(" ");
    return `${top} L ${x(data.length - 1).toFixed(2)} ${(padT + innerH).toFixed(2)} L ${x(0).toFixed(2)} ${(padT + innerH).toFixed(2)} Z`;
  };

  const yTicks = 4;
  const tickVals = Array.from({ length: yTicks + 1 }, (_, i) =>
    Math.round((yMax / yTicks) * i)
  );
  const xStep = Math.max(1, Math.ceil(data.length / 6));

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-auto block"
        role="img"
        aria-label={t.trend}
      >
        <defs>
          <linearGradient id="gradVisitors" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--gold)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--gold)" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="gradSessions" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor="var(--admin-series)"
              stopOpacity="0.35"
            />
            <stop
              offset="100%"
              stopColor="var(--admin-series)"
              stopOpacity="0.03"
            />
          </linearGradient>
        </defs>

        {tickVals.map((tv) => {
          const yy = y(tv);
          return (
            <g key={tv}>
              <line
                x1={padL}
                y1={yy}
                x2={w - padR}
                y2={yy}
                stroke="var(--brass)"
                strokeOpacity="0.15"
                strokeWidth="1"
              />
              <text
                x={padL - 6}
                y={yy + 4}
                textAnchor="end"
                fontSize="10"
                fill="var(--ink-2)"
                fontFamily="ui-monospace, monospace"
              >
                {tv}
              </text>
            </g>
          );
        })}

        <path d={area("visitors")} fill="url(#gradVisitors)" />
        <path d={area("sessions")} fill="url(#gradSessions)" />
        <path
          d={line("visitors")}
          fill="none"
          stroke="var(--gold)"
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          d={line("sessions")}
          fill="none"
          stroke="var(--admin-series)"
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {data.map((d, i) => (
          <g key={`${d.label}-${i}`}>
            <circle
              cx={x(i)}
              cy={y(d.visitors)}
              r="3"
              fill="var(--gold)"
              stroke="var(--paper)"
              strokeWidth="1"
            >
              <title>{`${d.label}: ${d.visitors} ${t.visitors}`}</title>
            </circle>
            <circle
              cx={x(i)}
              cy={y(d.sessions)}
              r="3"
              fill="var(--admin-series)"
              stroke="var(--ink)"
              strokeWidth="0.8"
            >
              <title>{`${d.label}: ${d.sessions} ${t.sessions}`}</title>
            </circle>
            {i % xStep === 0 && (
              <text
                x={x(i)}
                y={h - 8}
                textAnchor="middle"
                fontSize="10"
                fill="var(--ink-2)"
                fontFamily="ui-monospace, monospace"
              >
                {d.label}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}
