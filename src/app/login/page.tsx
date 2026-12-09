"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button, Card, Divider, Badge, CameraIcon } from "@/components/ornaments/TheatreOrnaments";
import { resolveLoginTarget } from "@/lib/next-path";

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<main className="min-h-[100dvh] flex items-center justify-center bg-[var(--bg)]" />}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const sp = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Gagal masuk.");
        return;
      }
      window.location.assign(resolveLoginTarget(sp.get("next")));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-[100dvh] flex items-center justify-center p-6 bg-[var(--bg)] bg-pattern-dots">
      <Card variant="default" className="w-full max-w-[380px] p-8" style={{ borderRadius: "var(--radius-lg)" }}>
        <div className="flex flex-col items-center gap-6">
          {/* Header */}
          <div className="flex flex-col items-center gap-2 text-center">
            <Badge variant="secondary">ADMIN LOGIN</Badge>
            <div className="relative w-14 h-14 rounded-[var(--radius-lg)] flex items-center justify-center" style={{ background: "var(--primary)", border: "var(--border)" }}>
              <CameraIcon size={26} strokeWidth={2.5} className="text-[var(--ink)]" />
            </div>
            <h1 className="font-display uppercase text-[28px] text-[var(--ink)]">Admin</h1>
          </div>

          <Divider className="w-full" />

          <form onSubmit={submit} className="w-full flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-body text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input"
                style={{ background: "var(--surface)", borderColor: "var(--ink)" }}
                autoComplete="email"
                placeholder="admin@example.com"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-body text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">Kata sandi</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input"
                style={{ background: "var(--surface)", borderColor: "var(--ink)" }}
                autoComplete="current-password"
                placeholder="••••••••"
              />
            </label>
            {error && (
              <div className="p-3 rounded-[var(--radius)]" style={{ background: "var(--error-soft)", border: "var(--border)", borderColor: "var(--error)" }}>
                <p className="font-body text-[13px] text-[var(--error)]">{error}</p>
              </div>
            )}
            <Button disabled={loading || !email || !password} variant="primary" className="w-full" style={{ height: "52px" }}>
              {loading ? "Memproses..." : "Masuk"}
            </Button>
            <Link href="/" className="font-body text-[12px] text-[var(--muted)] hover:text-[var(--ink)] transition-colors underline-offset-2 hover:underline text-center">
              Kembali ke beranda
            </Link>
          </form>
        </div>
      </Card>
    </main>
  );
}