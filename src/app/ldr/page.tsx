"use client";
import { ImagineWordmark } from "@/components/ornaments/ImagineWordmark";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { copy } from "@/lib/copy";
import { Dialog } from "@/components/Dialog";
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
import { StyleDialog } from "@/features/ldr/StyleDialog";
import { DoneScreen } from "@/features/booth/DoneScreen";
import { ReviewScreen } from "@/features/booth/ReviewScreen";

import { GalleryEditor } from "@/features/ldr/GalleryEditor";
const t = copy.ldr;
export default function LdrPage() {
  const [gallery, setGallery] = useState(false);
  const [editing, edit] = useState(false);
  const [devices, listDevices] = useState<MediaDeviceInfo[] | null>(null);
  const [activeCamera, selectCamera] = useState<string>();
  const [deviceError, reportDeviceError] = useState(false);
  const [design, setDesign] = useState<ClientTemplate | null>(null);
  const [choosing, choose] = useState(false);
  const [nextId, selectNext] = useState<string | null>(null);
  const [confirmNext, confirm] = useState(false);
  const [finished, finish] = useState(false);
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
  const [step, stage] = useState<"loading" | "style" | "frame" | "consent">(
    "loading"
  );
  const drag = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const hash = location.hash.slice(1);
    const frame = requestAnimationFrame(() => {
      invite(hash);
      stage(hash ? "consent" : "style");
    });
    fetchPublishedTemplates()
      .then((list) => {
        if (!list.length) throw Error();

        setTemplates(list);
      })
      .catch(() => show(t.error));
    function leave() {
      client.current?.dispose();
      client.current = null;
      set(null);
    }
    window.addEventListener("pagehide", leave);
    return () => {
      cancelAnimationFrame(frame);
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
  // Backgrounds are only used after joining. Keep the initial gallery request independent.
  const joined = !!s;
  useEffect(() => {
    if (!joined) return;
    fetch("/api/backgrounds")
      .then((r) => r.json())
      .then(setImages)
      .catch(() => setImages([]));
  }, [joined]);
  async function chooseCamera() {
    reportDeviceError(false);
    selectCamera(client.current?.deviceId());
    try {
      listDevices(
        (await navigator.mediaDevices.enumerateDevices()).filter(
          (d) => d.kind === "videoinput" && d.deviceId
        )
      );
    } catch {
      reportDeviceError(true);
      listDevices([]);
    }
  }
  function join() {
    if (!canvas.current || !templates[index] || client.current) return;
    client.current = session(
      canvas.current,
      invitation,
      templates,
      templates[index],
      mode,
      (view) => {
        if (!view.done) setDesign(null);
        if (view.proposal || !view.done || !view.connected) {
          choose(false);
          confirm(false);
        }
        set(view);
      },
      (lost) => {
        set(null);
        show(lost ? t.lost : t.error);
      },
      gallery
    );
  }
  function exit() {
    client.current?.dispose();
    window.location.replace("/");
  }
  if (finished) return <DoneScreen onAgain={exit} />;
  const proposal = s?.proposal;
  const next = templates.find((item) => item.id === nextId);
  const current = design ?? s?.template;
  const compatible = templates.filter(
    (item) => item.slots.length === s?.photos.length
  );
  const canReuse =
    next && next.id !== current?.id && next.slots.length === s?.photos.length;
  const review =
    s?.done &&
    (choosing && !proposal ? (
      <ChooseScreen
        loadState="ready"
        templates={(s.connected ? templates : compatible).filter(
          (item) => item.id !== current?.id
        )}
        selectedId={nextId}
        onSelect={selectNext}
        onBack={() => choose(false)}
        onRetry={() => choose(false)}
        onNext={() => {
          choose(false);
          confirm(true);
        }}
      />
    ) : (
      <ReviewScreen
        key={current?.id}
        template={design ?? s.template}
        photos={s.photos}
        onDone={() => {
          client.current?.dispose();
          client.current = null;
          set(null);
          finish(true);
        }}
      >
        {proposal ? (
          <>
            <p role="status" className="text-center text-sm">
              {s.restarting
                ? copy.s3.switching
                : proposal.mine
                  ? t.waitingNext
                  : t.offer}
            </p>
            <strong className="text-center text-gold">
              {proposal.template.name}
            </strong>
            {!proposal.mine && !s.restarting && (
              <>
                <p className="text-sm text-ink-2">{t.nextNote}</p>
                <Button onClick={() => client.current?.acceptRound()}>
                  {t.acceptNext}
                </Button>
              </>
            )}
            <Button
              variant="secondary"
              onClick={() => client.current?.cancelRound()}
            >
              {proposal.mine || s.restarting ? t.cancelNext : t.later}
            </Button>
          </>
        ) : (
          <>
            {!s.connected && <p role="status">{t.disconnected}</p>}
            {s.retryError && <p role="alert">{t.retryCamera}</p>}
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                disabled={!s.canContinue}
                onClick={() => {
                  selectNext(current?.id ?? null);
                  confirm(true);
                }}
              >
                {copy.s4.retake}
              </Button>
              <Button
                variant="secondary"
                disabled={(s.connected ? templates : compatible).length < 2}
                onClick={() => {
                  selectNext(null);
                  choose(true);
                }}
              >
                {t.changeFrame}
              </Button>
            </div>
            <Dialog
              open={confirmNext && !!next}
              title={nextId === current?.id ? t.sameFrame : t.changeFrame}
              onClose={() => confirm(false)}
            >
              <div className="grid gap-3">
                <strong>{next?.name}</strong>
                {canReuse && (
                  <>
                    <p className="text-sm text-ink-2">{t.localDesign}</p>
                    <Button
                      onClick={() => {
                        setDesign(next);
                        confirm(false);
                      }}
                    >
                      {t.reuse}
                    </Button>
                  </>
                )}
                {s.connected && (
                  <>
                    {next && next.slots.length !== s.photos.length && (
                      <p className="text-sm">
                        {t.differentCount(next.slots.length, s.photos.length)}
                      </p>
                    )}
                    <p className="text-sm text-ink-2">{t.nextNote}</p>
                    <Button
                      disabled={!s.canContinue}
                      variant={canReuse ? "secondary" : "primary"}
                      onClick={() => {
                        confirm(false);
                        if (next) client.current?.propose(next.id);
                      }}
                    >
                      {t.propose}
                    </Button>
                  </>
                )}
              </div>
            </Dialog>
          </>
        )}
      </ReviewScreen>
    ));
  if (!error && !s && step !== "consent")
    return (
      <>
        <ChooseScreen
          loadState={templates.length ? "ready" : "loading"}
          templates={templates}
          selectedId={draft}
          onSelect={setDraft}
          onBack={() => stage("style")}
          onNext={() => {
            select(templates.findIndex((item) => item.id === draft));
            stage("consent");
          }}
          onRetry={() => window.location.reload()}
        />
        {step === "style" && (
          <StyleDialog
            pick={(value) => {
              toggle(value);
              stage("frame");
            }}
          />
        )}
      </>
    );
  return (
    <>
      {review}
      <div hidden={!!s?.done}>
        <main
          className={
            "ldr duo-stage " + (s?.connected && !s.done ? "duo-live" : "")
          }
        >
          <div className="absolute inset-0 pointer-events-none overflow-hidden -z-10">
            <Sunburst className="opacity-50" />
            <SpotlightBeams />
            <GrainOverlay />
            <ScallopedValance className="duo-curtain absolute inset-x-0 top-0" />
          </div>
          <header className="flex justify-between items-center">
            <Link href="/" className="font-display text-xl text-gold">
              <ImagineWordmark />
            </Link>
            {s?.connected && !s.done && (
              <h1>{s.together ? t.together : t.side}</h1>
            )}
            {s ? (
              <button className="action action-tertiary" onClick={exit}>
                {t.leave}
              </button>
            ) : (
              <button
                className="action action-tertiary"
                onClick={() =>
                  invitation || error
                    ? window.location.replace("/mode")
                    : stage("frame")
                }
              >
                {copy.mode.back}
              </button>
            )}
          </header>
          {error ? (
            <div className="ldr-panel">
              <p role="alert">{error}</p>
              <a className="action action-secondary" href="/ldr">
                {t.again}
              </a>
            </div>
          ) : (
            !s?.connected && (
              <section className="ldr-panel duo-lobby relative">
                <FiligreeCorners size={28} />
                <div className="duo-intro">
                  <MarqueeStrip count={10} className="px-4" />
                  <p className="text-brass">
                    {invitation ? t.title : mode ? t.together : t.side}
                  </p>
                  <h1>
                    {s
                      ? s.link
                        ? t.awaitPartner
                        : t.connecting
                      : invitation
                        ? t.joinTitle
                        : t.prepare}
                  </h1>
                  <TheatreDivider className="w-full max-w-xs" />
                </div>
                {!s ? (
                  <div className="duo-instructions">
                    <div className="flex justify-center gap-2">
                      {[false, true].map((value) => (
                        <button
                          key={String(value)}
                          className="action action-compact"
                          aria-pressed={gallery === value}
                          onClick={() => setGallery(value)}
                        >
                          {value ? t.gallery : t.camera}
                        </button>
                      ))}
                    </div>
                    <strong>{gallery ? t.galleryNote : t.cameraNote}</strong>
                    <p>{t.consent}</p>
                    <Button onClick={join} disabled={!templates.length}>
                      {invitation ? t.join : t.start}
                    </Button>
                  </div>
                ) : (
                  <div className="duo-instructions">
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
                              .catch(() =>
                                document.querySelector("input")?.select()
                              )
                          }
                        >
                          {copied ? t.copied : t.link}
                        </Button>
                      </>
                    )}
                  </div>
                )}
              </section>
            )
          )}
          <div className="duo-content" hidden={!s?.connected || s.done}>
            <div className="duo-layout">
              <section className="duo-view">
                {s?.connected && (
                  <>
                    <div className="duo-camera">
                      <button
                        className="action action-compact"
                        disabled={s.ready || s.busy}
                        onClick={async () => {
                          if (!s.gallery) return chooseCamera();
                          try {
                            await client.current?.switchDevice();
                            reportDeviceError(false);
                          } catch {
                            reportDeviceError(true);
                            listDevices([]);
                          }
                        }}
                      >
                        {s.gallery ? t.camera : copy.s3.chooseCamera}
                      </button>
                      <button
                        className="action action-compact"
                        disabled={s.ready || s.busy}
                        aria-pressed={s.gallery}
                        onClick={() => edit(true)}
                      >
                        {s.gallery && !s.needsPhoto ? t.changePhoto : t.gallery}
                      </button>
                      {[false, true].map((auto) => (
                        <button
                          key={String(auto)}
                          className="action action-compact"
                          aria-pressed={s.automatic === auto}
                          onClick={() => client.current?.automatic(auto)}
                        >
                          {auto ? copy.s3.auto : copy.s3.manual}
                        </button>
                      ))}
                    </div>
                    {editing && (
                      <GalleryEditor
                        aspect={s.aspect}
                        close={() => edit(false)}
                        apply={(photo) => {
                          if (client.current) client.current.usePhoto(photo);
                          else photo.close();
                          edit(false);
                        }}
                      />
                    )}
                    <Dialog
                      open={devices !== null}
                      title={copy.s3.chooseCamera}
                      onClose={() => listDevices(null)}
                    >
                      <div className="grid gap-2 max-h-[var(--review-options-height)] overflow-auto">
                        {deviceError ? (
                          <p role="alert">{t.deviceError}</p>
                        ) : (
                          !devices?.length && <p>{copy.s3.noCamera}</p>
                        )}
                        {devices?.map((d, i) => (
                          <button
                            key={d.deviceId}
                            className="action action-choice"
                            disabled={s.busy}
                            aria-pressed={activeCamera === d.deviceId}
                            onClick={async () => {
                              try {
                                if (activeCamera !== d.deviceId)
                                  await client.current?.switchDevice(
                                    d.deviceId
                                  );
                                listDevices(null);
                              } catch {
                                reportDeviceError(true);
                              }
                            }}
                          >
                            {d.label || t.device(i + 1)}
                          </button>
                        ))}
                      </div>
                    </Dialog>
                  </>
                )}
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
                      {t.progress(s.photos.length + 1, s.template.slots.length)}{" "}
                      · {s.remoteReady ? t.partnerReady : t.both}
                      <span className="duo-hint">
                        {s.automatic ? t.autoInfo : t.manualInfo}
                      </span>
                    </p>
                    <Button
                      disabled={s.ready || s.busy}
                      onClick={() =>
                        s.needsPhoto ? edit(true) : client.current?.ready()
                      }
                    >
                      {s.count
                        ? t.shooting
                        : s.busy
                          ? copy.common.loading
                          : s.needsPhoto
                            ? t.pickPhoto
                            : s.ready
                              ? t.other
                              : t.ready}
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
                              <output>
                                {Math.round(s.position[k] * 100)}%
                              </output>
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
                          <button
                            className="action action-secondary action-compact"
                            onClick={() => client.current?.front()}
                          >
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
                            client.current?.background(
                              "shared",
                              undefined,
                              true
                            )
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
        </main>
      </div>
    </>
  );
}
