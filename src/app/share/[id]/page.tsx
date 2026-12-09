import Link from "next/link";
import { notFound } from "next/navigation";
import { getShareRecord } from "@/lib/share-store";

export const dynamic = "force-dynamic";

export default async function SharePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{16,64}$/i.test(id)) notFound();
  const rec = await getShareRecord(id);
  if (!rec) notFound();
  // eslint-disable-next-line react-hooks/purity
  const expired = new Date(rec.expires_at).getTime() <= Date.now();
  const jakartaExpires = new Date(new Date(rec.expires_at).getTime() + 7 * 60 * 60 * 1000);
  const expiresLabel = `${String(jakartaExpires.getUTCHours()).padStart(2, "0")}:${String(jakartaExpires.getUTCMinutes()).padStart(2, "0")}:${String(jakartaExpires.getUTCSeconds()).padStart(2, "0")} WIB`;
  return (
    <main className="min-h-[100dvh] text-[var(--ink)] flex items-center justify-center p-6 bg-[var(--bg)] bg-pattern-dots">
      <div className="card w-full max-w-[420px] p-6 flex flex-col gap-4 text-center">
        <h1 className="font-display uppercase text-2xl text-[var(--ink)]">Photo Keepsake</h1>
        {expired ? (
          <p className="font-body text-sm text-[var(--muted)]">Tautan ini sudah kedaluwarsa.</p>
        ) : (
          <>
            <p className="font-body text-sm text-[var(--muted)]">Unduh foto Anda. Tautan berlaku sampai {expiresLabel} (sekitar 5 menit).</p>
            <a href={`/api/share/${id}`} className="btn btn-primary w-full">
              Download Foto
            </a>
          </>
        )}
        <Link href="/" className="font-body text-xs uppercase tracking-[0.14em] text-[var(--muted)] underline underline-offset-4 hover:text-[var(--ink)]">
          Kembali ke imaginez
        </Link>
      </div>
    </main>
  );
}
