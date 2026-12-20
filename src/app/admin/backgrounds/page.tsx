"use client";

import { useState, useEffect } from "react";
import { copy } from "@/lib/copy";
import { Button } from "@/components/Button";
const t = copy.ldr;
export default function Backgrounds() {
  const [items, set] = useState<string[]>([]);
  const [status, show] = useState<string>(copy.common.loading);
  async function refresh() {
    try {
      const res = await fetch("/api/backgrounds");
      if (!res.ok) throw Error();
      set(await res.json());
      show("");
    } catch {
      show(copy.admin.backgroundError);
    }
  }
  useEffect(() => {
    void Promise.resolve().then(refresh);
  }, []);
  async function change(id?: string, form?: HTMLFormElement) {
    if (id && !confirm(t.confirm)) return;
    show(copy.common.loading);
    try {
      const res = await fetch(
        "/api/admin/backgrounds" + (id ? "?id=" + id : ""),
        {
          method: id ? "DELETE" : "POST",
          body: form ? new FormData(form) : undefined,
        }
      );
      if (!res.ok) throw Error();
      form?.reset();
      await refresh();
    } catch {
      show(t.failed);
    }
  }
  return (
    <main className="admin-page">
      <header className="admin-heading">
        <h1>{t.manage}</h1>
      </header>
      <div className="admin-scroll">
        <form
          className="admin-panel admin-bg"
          onSubmit={(e) => {
            e.preventDefault();
            void change(undefined, e.currentTarget);
          }}
        >
          <label>
            {t.name}
            <input
              name="name"
              required
              pattern={"[A-Za-z0-9 \\-]+"}
              maxLength={48}
            />
          </label>
          <label>
            {t.file}
            <input type="file" name="file" accept="image/png" required />
          </label>
          <Button type="submit" disabled={status === copy.common.loading}>
            {t.upload}
          </Button>
        </form>
        <p role="status">{status || (!items.length ? t.empty : "")}</p>
        <div className="grid gap-4 sm:grid-cols-3">
          {items.map((id) => (
            <article className="admin-panel admin-bg" key={id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={"/api/backgrounds?id=" + id}
                alt={id.slice(37, -4)}
                className="w-full aspect-video object-cover"
              />
              <p>{id.slice(37, -4)}</p>
              <button className="action action-tertiary" onClick={() => change(id)}>{t.remove}</button>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
