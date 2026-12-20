"use client";
import { ImagineWordmark } from "@/components/ornaments/ImagineWordmark";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { copy } from "@/lib/copy";
import { views, currentView, viewUrl } from "./navigation";
const t = copy.admin;
const symbols = {
  overview: "M3 3h7v10H3zM14 3h7v6h-7zM3 17h7v4H3zM14 13h7v8h-7z",
  frames: "M5 2h14v20H5zM8 5h8v5H8zM8 13h8v5H8z",
  backgrounds: "M2 4h20v16H2zM2 17l6-6 5 5 3-3 6 6M16 8h1v1h-1z",
  locations:
    "M12 22S4 15 4 10a8 8 0 1 1 16 0c0 5-8 12-8 12ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  activity: "M3 7v5h5M3 12a9 9 0 1 1 3 7M12 7v6l4 2",
};
export function AdminShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const view = currentView(path, useSearchParams().get("view"));
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/logout", { method: "POST" });
      if (!res.ok) throw Error();
      window.location.replace("/login");
    } catch {
      setBusy(false);
      alert(t.logoutFailed);
    }
  }
  return (
    <div className="admin-shell">
      <aside className="admin-rail">
        <div className="admin-brand">
          <Link href="/admin"><ImagineWordmark /></Link>
          <span>{t.studio}</span>
        </div>
        <nav aria-label={t.nav}>
          {views.map((v) => (
            <Link
              key={v}
              href={viewUrl(v)}
              aria-current={view === v ? "page" : undefined}
            >
              <svg
                aria-hidden
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
                strokeLinecap="round"
              >
                <path d={symbols[v]} />
              </svg>
              {t[v]}
            </Link>
          ))}
        </nav>
        <div className="admin-account">
          <Link href="/">{t.home} ↗</Link>
          <button disabled={busy} onClick={logout}>
            {t.logout}
          </button>
        </div>
      </aside>
      <div className="admin-work" key={path}>
        {children}
      </div>
    </div>
  );
}
