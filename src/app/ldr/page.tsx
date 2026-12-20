"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { copy } from "@/lib/copy";
import { Button } from "@/components/Button";
import {
  MarqueeStrip,
  Sunburst,
  SpotlightBeams,
  GrainOverlay,
  ScallopedValance,
  FiligreeCorners,
  TheatreDivider,
} from "@/components/ornaments/TheatreOrnaments";
import { fetchPublishedTemplates } from "@/features/templates/client";
import type { ClientTemplate } from "@/features/templates/schema";
import { session, type View } from "@/features/ldr/session";
import { ChooseScreen } from "@/features/booth/ChooseScreen";
import { StripPreview } from "@/features/booth/StripPreview";
import { downloadBlob, exportBlob } from "@/features/compositor/render";

const t = copy.ldr;
export default function LdrPage() {
  const [panel, setPanel] = useState<"pose" | "scene">("pose");
  const canvas = useRef<HTMLCanvasElement>(null),
    client = useRef<ReturnType<typeof session> | null>(null);
  const [templates, setTemplates] = useState<ClientTemplate[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [invitation, invite] = useState("");
  const [draft, setDraft] = useState<string | null>(null);
  const [index, select] = useState(0),
    [mode, toggle] = useState(false);
  const [s, set] = useState<View | null>(null);
  const [error, show] = useState<string>("");
  const [copied, mark] = useState(false);
  const [strip, output] = useState<HTMLCanvasElement | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const hash = location.hash.slice(1);
    fetchPublishedTemplates()
      .then((list) => {
        if (!list.length) throw Error();
        invite(hash);
        setTemplates(list);
      })
      .catch(() => show(t.error));
    fetch("/api/backgrounds")
      .then((r) => r.json())
      .then(setImages)
      .catch(() => setImages([]));
    function leave() {
      client.current?.dispose();
      client.current = null;
      set(null);
      output(null);
    }
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      client.current?.dispose();
    };
  }, []);
  useEffect(() => {
    if (!s?.done) return;
    let timer: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        client.current?.dispose();
        window.location.replace("/");
      }, 300000);
    };
    reset();
    window.addEventListener("pointerdown", reset);
    window.addEventListener("keydown", reset);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", reset);
      window.removeEventListener("keydown", reset);
    };
  }, [s?.done]);
  function join() {
    if (!canvas.current || !templates[index] || client.current) return;
    client.current = session(
      canvas.current,
      invitation,
      templates,
      templates[index],
      mode,
      set,
      (lost) => {
        set(null);
        show(lost ? t.lost : t.error);
      }
    );
  }
  function exit() {
    client.current?.dispose();
    window.location.replace("/");
  }
  if (draft !== null && !s)
    return (
      <ChooseScreen
        loadState="ready"
        templates={templates}
        selectedId={draft}
        onSelect={setDraft}
        onBack={() => setDraft(null)}
        onNext={() => {
          select(templates.findIndex((item) => item.id === draft));
          setDraft(null);
        }}
        onRetry={() => window.location.reload()}
      />
    );
  return (
    <main
      className={"ldr duo-stage " + (s?.connected && !s.done ? "duo-live" : "")}
    >
      <div className="absolute inset-0 pointer-events-none overflow-hidden -z-10">
        <Sunburst className="opacity-50" />
        <SpotlightBeams />
        <GrainOverlay />
        <ScallopedValance className="duo-curtain absolute inset-x-0 top-0" />
      </div>
      <header className="flex justify-between items-center">
        <Link href="/" className="font-display text-xl text-gold">
          {copy.brand}
        </Link>
        {s?.connected && !s.done && <h1>{s.together ? t.together : t.side}</h1>}
        {s ? (
          <button className="action action-tertiary" onClick={exit}>{t.leave}</button>
        ) : (
          <Link className="action action-tertiary" href="/mode">{copy.mode.back}</Link>
        )}
      </header>
      {!s?.connected && (
        <>
          <h1>{t.title}</h1>
          <TheatreDivider className="mx-auto max-w-xs" />
        </>
      )}
      {error ? (
        <div className="ldr-panel">
          <p role="alert">{error}</p>
          <a className="action action-secondary" href="/ldr">{t.again}</a>
        </div>
      ) : (
        !s && (
          <section className="ldr-panel relative mx-auto max-w-xl">
            <FiligreeCorners size={28} />
            <MarqueeStrip count={12} className="px-4" />
            {!invitation && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  {[false, true].map((v) => (
                    <Button
                      key={String(v)}
                      aria-pressed={v === mode}
                      variant={v === mode ? "primary" : "secondary"}
                      onClick={() => toggle(v)}
                    >
                      {v ? t.together : t.side}
                    </Button>
                  ))}
                </div>
                <p>{mode ? t.hint : t.sideHint}</p>
                <button
                  type="button"
                  className="action action-choice"
                  disabled={!templates[index]}
                  onClick={() => setDraft(templates[index].id)}
                >
                  <span className="min-w-0">
                    <span className="block text-xs text-ink-2">
                      {t.frame}
                      {templates[index] &&
                        " · " +
                          copy.s1.photoCount(templates[index].slots.length)}
                    </span>
                    <span className="block truncate">
                      {templates[index]?.name ?? copy.common.loading}
                    </span>
                  </span>
                  <span className="shrink-0 text-brass underline underline-offset-4">
                    {copy.s1.change}
                  </span>
                </button>
              </>
            )}
            <p>{t.consent}</p>
            <Button onClick={join} disabled={!templates.length}>
              {invitation ? t.join : t.start}
            </Button>
          </section>
        )
      )}
      {s && !s.connected && (
        <section className="ldr-panel relative max-w-xl mx-auto">
          <FiligreeCorners size={28} />
          <MarqueeStrip count={12} className="px-4" />
          <p role="status">{s.link ? t.waiting : t.connecting}</p>
          {s.link && (
            <>
              <input
                aria-label={t.invite}
                readOnly
                value={s.link}
                onFocus={(e) => e.target.select()}
              />
              <Button
                onClick={() =>
                  navigator.clipboard
                    .writeText(s.link)
                    .then(() => mark(true))
                    .catch(() => document.querySelector("input")?.select())
                }
              >
                {copied ? t.copied : t.link}
              </Button>
            </>
          )}
        </section>
      )}
      <div className="duo-content" hidden={!s?.connected || s.done}>
        <div className="duo-layout">
          <section className="duo-view">
            <MarqueeStrip count={12} className="px-3" />
            <div className="duo-frame relative">
              <canvas
                ref={canvas}
                className="border border-brass"
                style={{ touchAction: s?.together ? "none" : "auto" }}
                onPointerDown={(e) => {
                  if (!s?.together || s.count) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  drag.current = {
                    x: s.position.x - e.clientX / rect.width,
                    y: s.position.y - e.clientY / rect.height,
                  };
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (!s || !drag.current || s.count) return;
                  const r = e.currentTarget.getBoundingClientRect(),
                    unit = (x: number) => Math.min(1, Math.max(0, x));
                  client.current?.move({
                    ...s.position,
                    x: unit(e.clientX / r.width + drag.current.x),
                    y: unit(e.clientY / r.height + drag.current.y),
                  });
                }}
                onLostPointerCapture={() => {
                  drag.current = null;
                }}
              />
              {!!s?.count && (
                <strong
                  role="status"
                  className="absolute inset-0 grid place-items-center text-7xl font-display text-gold"
                >
                  {s.count}
                </strong>
              )}
            </div>
            {s && !s.done && (
              <div className="duo-shutter">
                <p aria-live="polite" className="text-sm">
                  {t.progress(s.photos.length + 1, s.template.slots.length)} ·{" "}
                  {s.remoteReady ? t.partnerReady : t.both}
                </p>
                <Button
                  disabled={s.ready || s.busy}
                  onClick={() => client.current?.ready()}
                >
                  {s.busy ? t.preparing : s.ready ? t.other : t.ready}
                </Button>
              </div>
            )}
          </section>
          {s && (
            <fieldset
              className="ldr-panel duo-controls"
              disabled={s.busy || !!s.count}
            >
              {s.together && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    {(["pose", "scene"] as const).map((key) => (
                      <Button
                        key={key}
                        variant={panel === key ? "primary" : "secondary"}
                        aria-pressed={panel === key}
                        onClick={() => setPanel(key)}
                      >
                        {copy.mode[key]}
                      </Button>
                    ))}
                  </div>
                  <div hidden={panel !== "pose"}>
                    <div className="duo-tools">
                      <p className="text-ink-2 text-xs">{copy.mode.drag}</p>
                      {(["x", "y", "size"] as const).map((k) => (
                        <label key={k}>
                          {t[k]}{" "}
                          <output>{Math.round(s.position[k] * 100)}%</output>
                          <input
                            type="range"
                            min={k === "size" ? 0.4 : 0}
                            max={k === "size" ? 2 : 1}
                            step=".01"
                            value={s.position[k]}
                            onChange={(e) =>
                              client.current?.move({
                                ...s.position,
                                [k]: +e.target.value,
                              })
                            }
                          />
                        </label>
                      ))}
                      <button className="action action-secondary action-compact" onClick={() => client.current?.front()}>
                        {t.front}
                      </button>
                    </div>
                  </div>
                </>
              )}
              <div hidden={s.together && panel !== "scene"}>
                <div className="duo-tools">
                  <label>
                    {s.together ? t.shared : t.bg}
                    <select
                      value={s.bg.startsWith("#") ? "solid" : s.bg}
                      onChange={(e) =>
                        client.current?.background(
                          e.target.value === "solid"
                            ? getComputedStyle(document.documentElement)
                                .getPropertyValue("--booth-red")
                                .trim()
                            : e.target.value
                        )
                      }
                    >
                      {!s.together && (
                        <>
                          <option value="real">{t.real}</option>
                          <option value="blur">{t.blur}</option>
                        </>
                      )}
                      {(
                        [
                          "studio",
                          "curtain",
                          "sunset",
                          "city",
                          "retro",
                          "solid",
                        ] as const
                      ).map((k) => (
                        <option key={k} value={k}>
                          {t[k]}
                        </option>
                      ))}
                      {images.map((id) => (
                        <option value={id} key={id}>
                          {id.slice(37, -4)}
                        </option>
                      ))}
                      {s.bg === "shared" && (
                        <option value="shared">{t.shared}</option>
                      )}
                      {s.bg === "custom" && (
                        <option value="custom">{t.custom}</option>
                      )}
                    </select>
                  </label>
                  {s.bg.startsWith("#") && (
                    <input
                      type="color"
                      aria-label={t.solid}
                      value={s.bg}
                      onChange={(e) =>
                        client.current?.background(e.target.value)
                      }
                    />
                  )}
                  <label className="duo-upload action action-secondary action-compact">
                    <svg
                      aria-hidden
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    >
                      <path d="M3 17v4h18v-4M12 16V3m-6 6 6-6 6 6" />
                    </svg>
                    {copy.mode.upload}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void client.current?.background("custom", f);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <small>{t.local}</small>
                  {s.invalidBackground && (
                    <p role="alert">{t.invalidBackground}</p>
                  )}
                  {!s.together && s.bg !== "real" && s.bg !== "blur" && (
                    <button
                      className="action action-tertiary"
                      onClick={() =>
                        client.current?.background("shared", undefined, true)
                      }
                    >
                      {t.shareBg}
                    </button>
                  )}
                </div>
              </div>
            </fieldset>
          )}
        </div>
      </div>
      {s?.done && (
        <section className="ldr-panel duo-result relative mx-auto max-w-xl">
          <FiligreeCorners size={28} />
          <MarqueeStrip count={12} className="px-4" />
          <h1>{t.done}</h1>
          <Button
            disabled={!strip}
            onClick={async () => {
              if (strip)
                downloadBlob(await exportBlob(strip), "imaginez-ldr.png");
            }}
          >
            {t.download}
          </Button>
          <StripPreview
            template={s.template}
            photos={s.photos}
            onCanvas={output}
          />
        </section>
      )}
    </main>
  );
}
