"use client";

import { useEffect, useMemo, useState } from "react";
import {detectSlotsFromImage,pngSize} from "@/features/admin/recognize";
import {shape} from "@/features/templates/recognition";
import { copy } from "@/lib/copy";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { AdminTemplate } from "@/features/templates/schema";
import { TrendChart } from "@/features/admin/TrendChart";
import { currentView, viewUrl, framePage } from "@/features/admin/navigation";
import { Button } from "@/components/Button";
import {
  getEmptyAnalytics,
  type DashboardAnalytics,
  type DateRangeKey,
} from "@/features/admin/analytics";

const t = copy.admin;
const number = (value: number) => value.toLocaleString("id-ID");
export default function AdminPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<AdminTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [range, setRange] = useState<DateRangeKey>("7d");
  const [analyticsData, setAnalyticsData] = useState<DashboardAnalytics | null>(
    null
  );
  const [analyticsConfigured, setAnalyticsConfigured] = useState(false);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const view = currentView("/admin", useSearchParams().get("view"));
  const [query, search] = useState("");
  const [status, filter] = useState("all");
  const [page, go] = useState(1);
  const [saving, save] = useState(false);
  const results = framePage(templates, query, status, page);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/templates", { cache: "no-store" });
        if (!res.ok) throw new Error("Gagal memuat");
        const data = await res.json();
        if (!cancelled) setTemplates(data.templates ?? []);
      } catch {
        if (!cancelled) setError(t.loadFailed);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setAnalyticsLoading(true);
      try {
        const res = await fetch(
          `/api/admin/analytics?range=${encodeURIComponent(range)}`,
          { cache: "no-store" }
        );
        if (!res.ok) throw new Error("fail");
        const data = (await res.json()) as {
          configured?: boolean;
          analytics?: DashboardAnalytics | null;
        };
        if (cancelled) return;
        setAnalyticsConfigured(data.configured === true && !!data.analytics);
        setAnalyticsData(data.analytics ?? null);
      } catch {
        if (cancelled) return;
        setAnalyticsConfigured(false);
        setAnalyticsData(null);
      } finally {
        if (!cancelled) setAnalyticsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [range, templates]);

  const reload = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/templates", { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal memuat");
      const data = await res.json();
      setTemplates(data.templates ?? []);
    } catch {
      setError(t.loadFailed);
    } finally {
      setLoading(false);
    }
  };

  async function change(url: string, options: RequestInit) {
    if (saving) return;
    save(true);
    try {
      const res = await fetch(url, options);
      if (!res.ok) throw Error();
      await reload();
    } catch {
      setError(t.changeFailed);
    } finally {
      save(false);
    }
  }
  function togglePublish(item: AdminTemplate) {
    const next = !(item.isActive ?? item.published);
    return change("/api/admin/templates/" + item.id, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: next, isActive: next }),
    });
  }
  function remove(item: AdminTemplate) {
    if (confirm(t.removeConfirm(item.name)))
      void change("/api/admin/templates/" + item.id, { method: "DELETE" });
  }
  function onDrop(target: string, source = dragId) {
    if (!source || source === target) return;
    const ids = templates.map((item) => item.id);
    const from = ids.indexOf(source),
      to = ids.indexOf(target);
    if (from < 0 || to < 0) return;
    ids.splice(from, 1);
    ids.splice(to, 0, source);
    setDragId(null);
    void change("/api/admin/templates/reorder", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    });
  }
  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const canvas=await pngSize(file).catch(()=>null);
      if(!canvas){alert(copy.recognition.invalid);return}
      const slots=await detectSlotsFromImage(file).catch((error:unknown)=>{
        if(error instanceof Error && error.message===copy.recognition.invalid)return null;
        return [];
      });
      if(!slots){alert(copy.recognition.invalid);return}

      const form = new FormData();
      form.append("file", file);
      form.append(
        "meta",
        JSON.stringify({
          name: file.name.replace(/\.png$/i, "") || t.unknown,
          canvas, slots,
          frameType:shape(canvas).frameType,
          detectionMode:slots.length?"automatic":"manual",
          photoPosition:slots.length?"behind":"front",
          background: "#ffffff",
          published: false,
          isActive: false,
        })
      );
      const res = await fetch("/api/admin/templates", {
        method: "POST",
        body: form,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data.error || t.uploadFailed);
        return;
      }
      router.push(`/admin/templates/${data.id}`);
    } catch {
      setError(t.uploadFailed);
    } finally {
      setUploading(false);
    }
  };

  const emptyAnalytics = useMemo(
    () => getEmptyAnalytics(range, templates),
    [range, templates]
  );
  const analytics =
    analyticsConfigured && analyticsData ? analyticsData : emptyAnalytics;
  const tracked = analyticsConfigured && analyticsData;
  const k = analytics.kpis;
  const busy = loading || saving;
  const live = templates.filter(
    (item) => item.isActive ?? item.published
  ).length;
  const usage = new Map(
    analytics.topTemplates.map((row) => [row.id, row.usageCount])
  );
  const metrics = [
    [
      t.visitors,
      number(k.visitors),
      analytics.source.visitors === "tracked"
        ? trend(k.visitorsTrendPct)
        : t.noData,
    ],
    [t.sessions, number(k.sessions), t.conversion(k.conversionRatePct)],
    [
      t.exports,
      number(k.downloads + k.shares),
      t.split(number(k.downloads), number(k.shares)),
    ],
    [t.live, number(live), t.of(templates.length)],
  ];
  return (
    <main className="admin-page">
      <header className="admin-heading">
        <h1>{t[view]}</h1>
        {view === "frames" ? (
          <label className="action action-primary admin-upload">
            {uploading ? t.uploading : t.upload}
            <input
              className="sr-only"
              type="file"
              accept="image/png"
              onChange={onUpload}
              disabled={uploading || busy}
            />
          </label>
        ) : (
          <div className="admin-period" role="group" aria-label={t.range}>
            {(
              [
                ["today", t.today],
                ["7d", t.week],
                ["30d", t.month],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                aria-pressed={range === key}
                onClick={() => setRange(key)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </header>
      <div key={view} className="admin-scroll">
        {error && (
          <p role="alert">
            {error} <button className="action action-tertiary" onClick={reload}>{t.retry}</button>
          </p>
        )}
        {view !== "frames" && analyticsLoading && (
          <p role="status">{copy.common.loading}</p>
        )}
        {view !== "frames" && !analyticsLoading && !tracked && (
          <p role="status">{t.noTrack}</p>
        )}
        {view === "overview" && (
          <>
            <dl className="admin-kpis">
              {metrics.map(([title, value, note]) => (
                <div key={title}>
                  <dt>{title}</dt>
                  <dd>{value}</dd>
                  <dd>{note}</dd>
                </div>
              ))}
            </dl>
            <div className="admin-overview">
              <section className="admin-panel">
                <h2>{t.trend}</h2>
                <div className="admin-legend">
                  <span>{t.visitors}</span>
                  <span>{t.sessions}</span>
                </div>
                <TrendChart data={analytics.trend} />
                <div className="admin-total">
                  <span>{t.exports}</span>
                  <span>
                    {tracked ? trend(k.downloadsSharesTrendPct) : "—"}
                  </span>
                </div>
              </section>
              <section className="admin-panel">
                <h2>{t.top}</h2>
                {analytics.topTemplates.length === 0 && <p>{t.noData}</p>}
                {analytics.topTemplates.slice(0, 5).map((item, i) => (
                  <div className="admin-ranking" key={item.id}>
                    <span>{i + 1}</span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.overlayUrl} width={32} height={40} alt="" />
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between gap-2">
                        <span className="truncate">{item.name}</span>
                        <span className="shrink-0 text-ink-2">
                          {t.times(item.usageCount)}
                        </span>
                      </div>
                      <meter
                        min={0}
                        max={1}
                        value={item.share}
                        aria-label={item.name}
                      />
                    </div>
                  </div>
                ))}
                <Link href={viewUrl("frames")}>{t.manage} →</Link>
              </section>
            </div>
          </>
        )}
        {view === "locations" && (
          <section className="admin-panel">
            <p>{t.locationNote}</p>
            {analytics.topLocations.length === 0 && <p>{t.noData}</p>}
            {analytics.topLocations.slice(0, 5).map((item, i) => (
              <div className="admin-ranking" key={item.city}>
                <span>{i + 1}</span>
                <div className="flex-1">
                  <div className="flex justify-between">
                    <strong>{item.city}</strong>
                    {t.views(item.count)}
                  </div>
                  <meter
                    min={0}
                    max={1}
                    value={item.share}
                    aria-label={item.city}
                  />
                </div>
              </div>
            ))}
          </section>
        )}
        {view === "activity" && (
          <section className="admin-panel">
            <p>{t.activityNote}</p>
            {analytics.activity.length === 0 ? (
              <p>{t.noData}</p>
            ) : (
              <table className="admin-log">
                <thead>
                  <tr>
                    {[t.id, t.frame, t.filter, t.method, t.time].map(
                      (label) => (
                        <th key={label}>{label}</th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody>
                  {analytics.activity.map((a, i) => (
                    <tr key={i}>
                      {[
                        a.id,
                        a.templateName,
                        a.filter,
                        a.exportMethod,
                        a.timestamp,
                      ].map((value, j) => (
                        <td
                          key={j}
                          data-label={
                            [t.id, t.frame, t.filter, t.method, t.time][j]
                          }
                        >
                          {value}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        )}
        {view === "frames" && (
          <>
            <div className="admin-tools">
              <input
                type="search"
                aria-label={t.search}
                placeholder={t.search}
                value={query}
                onChange={(e) => {
                  search(e.target.value);
                  go(1);
                }}
              />
              <select
                aria-label={t.status}
                value={status}
                onChange={(e) => {
                  filter(e.target.value);
                  go(1);
                }}
              >
                <option value="all">{t.all}</option>
                <option value="active">{t.active}</option>
                <option value="hidden">{t.hidden}</option>
              </select>
              <span role="status">
                {loading ? copy.common.loading : t.total(results.total)}
              </span>
            </div>
            {results.pages > 1 && (
              <div className="admin-pages">
                <Button
                  variant="secondary"
                  disabled={results.current === 1}
                  onClick={() => go(results.current - 1)}
                >
                  {t.previous}
                </Button>
                <span>{t.page(results.current, results.pages)}</span>
                <Button
                  variant="secondary"
                  disabled={results.current === results.pages}
                  onClick={() => go(results.current + 1)}
                >
                  {t.next}
                </Button>
              </div>
            )}
            <p>
              {t.format} {t.order}
            </p>
            <div className="admin-panel">
              {!loading && !results.total && (
                <p>{templates.length ? t.empty : t.noFrames}</p>
              )}
              {results.items.map((item) => {
                const active = item.isActive ?? item.published;
                return (
                  <div
                    key={item.id}
                    className="admin-row"
                    draggable={!busy}
                    onDragStart={() => setDragId(item.id)}
                    onDragEnd={() => setDragId(null)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => onDrop(item.id)}
                  >
                    <select
                      className="admin-position"
                      aria-label={t.position(item.name)}
                      disabled={busy}
                      value={item.id}
                      onChange={(e) => onDrop(e.target.value, item.id)}
                    >
                      {templates.map((target, index) => (
                        <option key={target.id} value={target.id}>
                          {index + 1}
                        </option>
                      ))}
                    </select>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      draggable={false}
                      alt=""
                      width={40}
                      height={50}
                      src={"/api/templates/" + item.id + "/overlay"}
                    />
                    <div className="min-w-0">
                      <strong className="block truncate">{item.name}</strong>
                      <small>
                        {copy.s1.photoCount(item.slots.length)} ·{" "}
                        {item.canvas.w} × {item.canvas.h}
                      </small>
                    </div>
                    <span>
                      {t.times(usage.get(item.id) ?? item.usageCount ?? 0)}
                    </span>
                    <button
                      className="admin-switch"
                      role="switch"
                      aria-label={t.active + " " + item.name}
                      aria-checked={active}
                      disabled={busy || (!active && (!item.slots.length || item.slots.some(s => s.review)))}
                      onClick={() => togglePublish(item)}
                    >
                      {active ? t.active : t.hidden}
                    </button>
                    <div className="flex items-center gap-3">
                      <Link className="action action-tertiary" href={"/admin/templates/" + item.id}>{t.edit}</Link>
                      <button className="action action-tertiary" disabled={busy} onClick={() => remove(item)}>
                        {t.remove}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
function trend(value: number) {
  return (value >= 0 ? "↑ " : "↓ ") + Math.abs(value) + "%";
}
