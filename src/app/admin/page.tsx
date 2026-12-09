"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AdminTemplate } from "@/features/templates/schema";
import { Card, Badge, Button, Divider, DragHandleIcon, Toggle } from "@/components/ornaments/TheatreOrnaments";
import { getEmptyAnalytics, type DashboardAnalytics, type DateRangeKey, type TrendPoint } from "@/features/admin/analytics";

export default function AdminPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<AdminTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [range, setRange] = useState<DateRangeKey>("7d");
  const [analyticsData, setAnalyticsData] = useState<DashboardAnalytics | null>(null);
  const [analyticsConfigured, setAnalyticsConfigured] = useState(false);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const uploaderRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/templates", { cache: "no-store" });
        if (!res.ok) throw new Error("Gagal memuat");
        const data = await res.json();
        if (!cancelled) setTemplates(data.templates ?? []);
      } catch {
        if (!cancelled) setError("Gagal memuat template.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setAnalyticsLoading(true);
      try {
        const res = await fetch(`/api/admin/analytics?range=${encodeURIComponent(range)}`, { cache: "no-store" });
        if (!res.ok) throw new Error("fail");
        const data = (await res.json()) as { configured?: boolean; analytics?: DashboardAnalytics | null };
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
    return () => { cancelled = true; };
  }, [range, templates]);

  const reload = async () => {
    setLoading(true); setError(null);
    try {
      const res = await fetch("/api/admin/templates", { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal memuat");
      const data = await res.json();
      setTemplates(data.templates ?? []);
    } catch {
      setError("Gagal memuat template.");
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.href = "/login";
  };

  const togglePublish = async (t: AdminTemplate) => {
    const next = !(t.isActive ?? t.published);
    await fetch(`/api/admin/templates/${t.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ published: next, isActive: next }) });
    await reload();
  };

  const remove = async (t: AdminTemplate) => {
    if (!confirm(`Hapus template "${t.name}"?`)) return;
    await fetch(`/api/admin/templates/${t.id}`, { method: "DELETE" });
    await reload();
  };

  const onDrop = async (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    const ids = templates.map(t => t.id);
    const from = ids.indexOf(dragId);
    const to = ids.indexOf(targetId);
    if (from < 0 || to < 0) return;
    ids.splice(from, 1);
    ids.splice(to, 0, dragId);
    setTemplates(prev => {
      const map = new Map(prev.map(p => [p.id, p]));
      return ids.map((id, i) => ({ ...map.get(id)!, sort: i }));
    });
    await fetch("/api/admin/templates/reorder", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }) });
    setDragId(null);
  };

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("meta", JSON.stringify({
        name: file.name.replace(/\.png$/i, "") || "Template",
        canvas: { w: 1200, h: 3600 },
        slots: [{ x: 100, y: 100, w: 1000, h: 500, rotate: 0 }],
        background: "#ffffff",
        published: false,
        isActive: false,
      }));
      const res = await fetch("/api/admin/templates", { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { alert(data.error || "Gagal unggah"); return; }
      router.push(`/admin/templates/${data.id}`);
    } finally {
      setUploading(false);
    }
  };

  const emptyAnalytics = useMemo(() => getEmptyAnalytics(range, templates), [range, templates]);
  const analytics = analyticsConfigured && analyticsData ? analyticsData : emptyAnalytics;
  const tracked = analyticsConfigured && analyticsData;
  const templateUsageById = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of analytics.topTemplates) map.set(t.id, t.usageCount);
    return map;
  }, [analytics.topTemplates]);

  return (
    <main className="min-h-[100dvh] p-4 flex flex-col items-center bg-[var(--bg)] bg-pattern-dots">
      <div className="w-full max-w-[1180px] flex flex-col gap-6">
        {/* Header */}
        <Card variant="default" className="p-4 flex items-start justify-between gap-4 flex-wrap" style={{ borderRadius: "var(--radius-lg)" }}>
          <div className="flex flex-col gap-2 min-w-[260px]">
            <Badge variant="secondary">BACKSTAGE</Badge>
            <div>
              <h1 className="font-display text-[32px] tracking-tight text-[var(--ink)]">Backstage Box Office</h1>
              <p className="font-body text-[14px] text-[var(--muted)]">Analytics & Stage Management</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-end gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <Link href="/" className="font-body text-[12px] text-[var(--muted)] hover:text-[var(--ink)] transition-colors underline-offset-2 hover:underline">Beranda</Link>
              <Button variant="ghost" onClick={logout} aria-label="Logout">
                <span className="font-body text-[12px]">?</span>
              </Button>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex rounded-[var(--radius-sm)] border border-[var(--ink)] bg-[var(--bg)] p-1">
                {([
                  ["today", "Today"],
                  ["7d", "7 Days"],
                  ["30d", "30 Days"],
                ] as const).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setRange(key)}
                    className={`px-3 py-1.5 rounded-[var(--radius-sm)] font-body text-[12px] font-medium transition-colors ${range === key ? "bg-[var(--primary)] text-[var(--ink)]" : "text-[var(--muted)] hover:text-[var(--ink)]"}`}
                  >{label}</button>
                ))}
              </div>
              <Button onClick={() => uploaderRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })} variant="primary">
                + Upload New Frame
              </Button>
            </div>
          </div>
        </Card>

        <Divider />

        {loading && <p className="font-mono text-[var(--muted)]">Memuat data dashboard...</p>}
        {error && <p className="font-mono text-[var(--error)] p-3 rounded-[var(--radius)]" style={{ background: "var(--error-soft)", border: "var(--border)", borderColor: "var(--error)" }}>{error}</p>}

        {/* KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <Card variant="default" className="p-6 flex flex-col gap-3" style={{ borderRadius: "var(--radius-lg)" }}>
            <p className="font-body text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">Total Web Visitors</p>
            <p className="font-display text-[36px] text-[var(--ink)]">{analytics.kpis.visitors.toLocaleString("en-GB")}</p>
            {analytics.source.visitors === "tracked" && <Badge variant="primary">{analytics.kpis.visitorsTrendPct >= 0 ? "?" : "?"} {Math.abs(analytics.kpis.visitorsTrendPct)}%</Badge>}
            <p className="font-body text-[12px] text-[var(--muted)] mt-auto">{analytics.source.visitors === "empty" ? "Belum ada data" : "Tracked"}</p>
          </Card>
          <Card variant="default" className="p-6 flex flex-col gap-3" style={{ borderRadius: "var(--radius-lg)" }}>
            <p className="font-body text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">Completed Photo Sessions</p>
            <p className="font-display text-[36px] text-[var(--ink)]">{analytics.kpis.sessions.toLocaleString("en-GB")}</p>
            <span className="font-mono text-[11px] text-[var(--muted)]">strips generated</span>
            <p className="font-body text-[12px] text-[var(--muted)] mt-auto">Conversion {analytics.kpis.conversionRatePct}% from visitors</p>
          </Card>
          <Card variant="default" className="p-6 flex flex-col gap-3" style={{ borderRadius: "var(--radius-lg)" }}>
            <p className="font-body text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">Downloads / Shares</p>
            <p className="font-display text-[36px] text-[var(--ink)]">{(analytics.kpis.downloads + analytics.kpis.shares).toLocaleString("en-GB")}</p>
            {analytics.source.downloads === "tracked" && <Badge variant="primary">{analytics.kpis.downloadsSharesTrendPct >= 0 ? "?" : "?"} {Math.abs(analytics.kpis.downloadsSharesTrendPct)}%</Badge>}
            <p className="font-body text-[12px] text-[var(--muted)] mt-auto">{analytics.kpis.downloads.toLocaleString("en-GB")} downloads &middot; {analytics.kpis.shares.toLocaleString("en-GB")} shares</p>
          </Card>
          <Card variant="default" className="p-6 flex flex-col gap-3" style={{ borderRadius: "var(--radius-lg)" }}>
            <p className="font-body text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">Most Popular Template</p>
            <p className="font-display text-[24px] truncate text-[var(--ink)]">{analytics.kpis.topTemplateName}</p>
            <Badge variant="primary">{analytics.kpis.topTemplateUsage.toLocaleString("en-GB")} uses</Badge>
            <p className="font-body text-[12px] text-[var(--muted)] mt-auto">{templates.length} templates in studio</p>
          </Card>
        </section>

        {/* Charts */}
        <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)] gap-4">
          <Card variant="default" className="p-6 flex flex-col gap-4" style={{ borderRadius: "var(--radius-lg)" }}>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h2 className="font-display text-[20px] text-[var(--ink)]">Traffic & Session Trends</h2>
                <p className="font-body text-[12px] text-[var(--muted)]">Web visitors vs. completed photo sessions</p>
              </div>
              <div className="flex items-center gap-3 font-body text-[11px] text-[var(--muted)]">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full" style={{ background: "var(--primary)" }} /> Visitors</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full" style={{ background: "var(--muted)" }} /> Sessions</span>
              </div>
            </div>
            <TrendChart data={analytics.trend} />
            <p className="font-mono text-[10px] text-[var(--muted)]">{tracked ? "Tracking data from booth events." : (analyticsLoading ? "Loading analytics..." : "Belum ada data tracking. Terapkan migrasi booth_events di Supabase agar pencatatan otomatis aktif.")}</p>
          </Card>

          <div className="grid grid-cols-1 gap-4 min-w-0">
            <Card variant="default" className="p-6 flex flex-col gap-4" style={{ borderRadius: "var(--radius-lg)" }}>
              <div>
                <h2 className="font-display text-[20px] text-[var(--ink)]">Top Performing Templates</h2>
                <p className="font-body text-[12px] text-[var(--muted)]">Most frequently used frames</p>
              </div>
              <div className="flex flex-col gap-2">
                {analytics.topTemplates.length === 0 && (
                  <p className="font-body text-[14px] text-[var(--muted)]">No template data yet.</p>
                )}
                {analytics.topTemplates.slice(0, 5).map((t, idx) => (
                  <div key={t.id} className="flex items-center gap-3 rounded-[var(--radius)] border border-[var(--ink)] bg-[var(--bg)] p-2">
                    <span className="font-mono text-[11px] font-bold text-[var(--ink)] w-6">{idx + 1}</span>
                    <img src={t.overlayUrl} alt={t.name} className="w-8 h-12 object-contain rounded border border-[var(--ink)] bg-[var(--surface)] shrink-0" width={32} height={48} loading="lazy" decoding="async" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-body text-[14px] font-medium text-[var(--ink)] truncate">{t.name}</p>
                        <span className="font-mono text-[11px] text-[var(--muted)] shrink-0">{t.usageCount} uses</span>
                      </div>
                      <div className="mt-1 h-2 w-full rounded-full bg-[var(--ink)] overflow-hidden">
                        <div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${Math.max(6, Math.round(t.share * 100))}%` }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card variant="default" className="p-6 flex flex-col gap-4" style={{ borderRadius: "var(--radius-lg)" }}>
              <div>
                <h2 className="font-display text-[20px] text-[var(--ink)]">Top 5 Lokasi Pengguna</h2>
                <p className="font-body text-[12px] text-[var(--muted)]">Kota di Indonesia, berdasarkan page view</p>
              </div>
              {analytics.topLocations.length === 0 ? (
                <p className="font-body text-[14px] text-[var(--muted)]">{tracked ? "Belum ada data lokasi page view pada rentang ini." : "Data lokasi akan muncul saat tracking page view aktif."}</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {analytics.topLocations.slice(0, 5).map((loc, idx) => (
                    <div key={`${loc.city}-${idx}`} className="flex items-center gap-3 rounded-[var(--radius)] border border-[var(--ink)] bg-[var(--bg)] p-2">
                      <span className="font-mono text-[11px] font-bold text-[var(--ink)] w-6">{idx + 1}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-body text-[14px] font-medium text-[var(--ink)] truncate">{loc.city}</p>
                          <span className="font-mono text-[11px] text-[var(--muted)] shrink-0">{loc.count} views</span>
                        </div>
                        <div className="mt-1 h-2 w-full rounded-full bg-[var(--ink)] overflow-hidden">
                          <div className="h-full rounded-full bg-[var(--secondary)]" style={{ width: `${Math.max(6, Math.round(loc.share * 100))}%` }} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <p className="font-mono text-[10px] text-[var(--muted)] mt-auto">Lokasi kasar sisi server (header geo), tanpa GPS/login/identitas pengguna.</p>
            </Card>
          </div>
        </section>

        {/* Template Studio + Manager */}
        <section ref={uploaderRef} className="grid grid-cols-1 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.55fr)] gap-4">
          <Card variant="default" className="p-6 flex flex-col gap-4" style={{ borderRadius: "var(--radius-lg)" }}>
            <div>
              <h2 className="font-display text-[20px] text-[var(--ink)]">Template Studio</h2>
              <p className="font-body text-[12px] text-[var(--muted)]">Upload a PNG frame and configure slots in the editor.</p>
            </div>
            <label className="group relative flex flex-col items-center justify-center gap-2 rounded-[var(--radius-lg)] border-2 border-dashed border-[var(--ink)] hover:border-[var(--primary)] bg-[var(--bg)] transition-colors min-h-[180px] p-6 cursor-pointer text-center">
              <span className="font-body text-[14px] font-medium text-[var(--ink)]">{uploading ? "Mengunggah..." : "Drop or select PNG frame"}</span>
              <span className="font-mono text-[11px] text-[var(--muted)]">Transparent PNG &middot; slot areas cut out &middot; opens editor on upload</span>
              <Button variant="primary" className="mt-2" disabled={uploading}>
                {uploading ? "Uploading..." : "Upload New Frame"}
              </Button>
              <input type="file" accept="image/png" className="hidden" onChange={onUpload} disabled={uploading} />
            </label>
          </Card>

          <Card variant="default" className="p-6 flex flex-col gap-4 min-w-0" style={{ borderRadius: "var(--radius-lg)" }}>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h2 className="font-display text-[20px] text-[var(--ink)]">Frame Manager</h2>
                <p className="font-body text-[12px] text-[var(--muted)]">Manage, reorder, and publish uploaded templates.</p>
              </div>
              <Badge variant="secondary">{templates.length} total</Badge>
            </div>
            {!loading && !error && templates.length === 0 && <p className="font-body text-[var(--muted)]">Belum ada template. Unggah PNG untuk mulai.</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {templates.map((t) => {
                const usage = templateUsageById.get(t.id) ?? t.usageCount ?? 0;
                const active = t.isActive ?? t.published;
                return (
                  <div key={t.id}
                    draggable
                    onDragStart={() => setDragId(t.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => onDrop(t.id)}
                    className="relative rounded-[var(--radius-lg)] border border-[var(--ink)] bg-[var(--bg)] p-3 flex gap-3 hover:border-[var(--primary)]/50 transition-colors"
                  >
                    <DragHandleIcon size={16} strokeWidth={1.5} className="text-[var(--muted)] cursor-grab pt-1" />
                    <img src={`/api/templates/${t.id}/overlay`} alt={t.name} className="w-12 h-20 object-contain rounded border border-[var(--ink)] bg-[var(--surface)] shrink-0" width={48} height={80} loading="lazy" decoding="async" />
                    <div className="flex-1 min-w-0 flex flex-col gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-display font-bold text-[var(--ink)] text-[14px] truncate">{t.name}</p>
                        <Badge variant="primary">{usage} uses</Badge>
                      </div>
                      <p className="font-mono text-[11px] text-[var(--muted)]">{t.slots.length} slot &middot; {t.canvas.w}&times;{t.canvas.h}</p>
                      <div className="mt-auto flex items-center justify-between gap-2 flex-wrap pt-2">
                        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                          <span className="font-body text-[12px] text-[var(--muted)]">{active ? "Active" : "Hidden"}</span>
                          <Toggle checked={active} onChange={() => togglePublish(t)} />
                        </label>
                        <div className="flex items-center gap-3">
                          <Link href={`/admin/templates/${t.id}`} className="font-body text-[12px] font-semibold text-[var(--ink)] underline underline-offset-2">Edit</Link>
                          <Button variant="destructive" onClick={() => remove(t)}>Hapus</Button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </section>

        {/* Activity */}
        <section className="grid grid-cols-1 gap-4">
          <Card variant="default" className="p-6 flex flex-col gap-4" style={{ borderRadius: "var(--radius-lg)" }}>
            <div>
              <h2 className="font-display text-[20px] text-[var(--ink)]">Recent Box Office Activity</h2>
              <p className="font-body text-[12px] text-[var(--muted)]">Latest photo sessions and export actions</p>
            </div>
            <div className="overflow-auto">
              <table className="w-full min-w-[640px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--ink)] text-[var(--muted)]">
                    <th className="font-body text-[11px] uppercase tracking-[0.1em] font-semibold py-2 pr-3">Session ID</th>
                    <th className="font-body text-[11px] uppercase tracking-[0.1em] font-semibold py-2 pr-3">Template Used</th>
                    <th className="font-body text-[11px] uppercase tracking-[0.1em] font-semibold py-2 pr-3">Filter Selected</th>
                    <th className="font-body text-[11px] uppercase tracking-[0.1em] font-semibold py-2 pr-3">Export Method</th>
                    <th className="font-body text-[11px] uppercase tracking-[0.1em] font-semibold py-2">Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.activity.length === 0 ? (
                    <tr><td colSpan={5} className="py-3 font-body text-[14px] text-[var(--muted)]">{tracked ? "Belum ada aktivitas pada rentang ini." : "Belum ada aktivitas. Pencatatan otomatis berjalan setelah migrasi booth_events diterapkan."}</td></tr>
                  ) : analytics.activity.map((a) => (
                    <tr key={`${a.id}-${a.timestamp}`} className="border-b border-[var(--ink)]/50 last:border-b-0">
                      <td className="py-2.5 pr-3 font-mono text-[11px] text-[var(--ink)] font-medium">{a.id}</td>
                      <td className="py-2.5 pr-3 font-body text-[14px] text-[var(--ink)]">{a.templateName}</td>
                      <td className="py-2.5 pr-3 font-body text-[14px] text-[var(--muted)]">{a.filter}</td>
                      <td className="py-2.5 pr-3">
                        <Badge variant={a.exportMethod === "Download" || a.exportMethod === "Share" ? "primary" : "secondary"}>{a.exportMethod}</Badge>
                      </td>
                      <td className="py-2.5 font-mono text-[11px] text-[var(--muted)]">{a.timestamp}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </section>
      </div>
    </main>
  );
}

function TrendChart({ data }: { data: TrendPoint[] }) {
  const w = 720;
  const h = 240;
  const padL = 36;
  const padR = 12;
  const padT = 16;
  const padB = 28;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const maxY = Math.max(1, ...data.map((d) => Math.max(d.visitors, d.sessions)));
  const yMax = Math.ceil(maxY * 1.15);
  const x = (i: number) => padL + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const y = (v: number) => padT + innerH - (v / yMax) * innerH;

  const line = (key: "visitors" | "sessions") => data.map((d, i) => `${i === 0 ? "M" : "L"} ${x(i).toFixed(2)} ${y(d[key]).toFixed(2)}`).join(" ");
  const area = (key: "visitors" | "sessions") => {
    if (!data.length) return "";
    const top = data.map((d, i) => `${i === 0 ? "M" : "L"} ${x(i).toFixed(2)} ${y(d[key]).toFixed(2)}`).join(" ");
    return `${top} L ${x(data.length - 1).toFixed(2)} ${(padT + innerH).toFixed(2)} L ${x(0).toFixed(2)} ${(padT + innerH).toFixed(2)} Z`;
  };

  const yTicks = 4;
  const tickVals = Array.from({ length: yTicks + 1 }, (_, i) => Math.round((yMax / yTicks) * i));
  const xStep = Math.max(1, Math.ceil(data.length / 6));

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto block" role="img" aria-label="Traffic and session trends chart">
        <defs>
          <linearGradient id="gradVisitors" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.24" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="gradSessions" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--muted)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--muted)" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {tickVals.map((tv) => {
          const yy = y(tv);
          return (
            <g key={tv}>
              <line x1={padL} y1={yy} x2={w - padR} y2={yy} stroke="var(--ink)" strokeOpacity="0.45" strokeWidth="1" />
              <text x={padL - 6} y={yy + 4} textAnchor="end" fontSize="10" fill="var(--muted)" fontFamily="ui-monospace, monospace">{tv}</text>
            </g>
          );
        })}

        <path d={area("visitors")} fill="url(#gradVisitors)" />
        <path d={area("sessions")} fill="url(#gradSessions)" />
        <path d={line("visitors")} fill="none" stroke="var(--primary)" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
        <path d={line("sessions")} fill="none" stroke="var(--muted)" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />

        {data.map((d, i) => (
          <g key={`${d.label}-${i}`}>
            <circle cx={x(i)} cy={y(d.visitors)} r="3.5" fill="var(--primary)" stroke="var(--surface)" strokeWidth="1.2">
              <title>{`${d.label}: ${d.visitors} visitors`}</title>
            </circle>
            <circle cx={x(i)} cy={y(d.sessions)} r="3.5" fill="var(--muted)" stroke="var(--surface)" strokeWidth="1.2">
              <title>{`${d.label}: ${d.sessions} sessions`}</title>
            </circle>
            {i % xStep === 0 && (
              <text x={x(i)} y={h - 8} textAnchor="middle" fontSize="10" fill="var(--muted)" fontFamily="ui-monospace, monospace">{d.label}</text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}