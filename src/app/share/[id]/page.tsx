import { ImagineWordmark } from "@/components/ornaments/ImagineWordmark";
import { copy } from "@/lib/copy";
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
    <main className="min-h-[100dvh] bg-paper text-ink flex items-center justify-center p-6">
      <div className="w-full max-w-lg lg:max-w-xl border border-brass/60 bg-paper-2/40 p-6 flex flex-col gap-4 text-center">
        <h1 className="font-display text-2xl text-gold">{copy.s4.keepsake}</h1>
        {expired ? (
          <p className="font-body text-sm text-ink-2">Tautan ini sudah kedaluwarsa.</p>
        ) : (
          <>
            <p className="font-body text-sm text-ink-2">Unduh fotomu. Tautan berlaku sampai {expiresLabel} (5 menit sejak dibuat).</p>
            <a href={`/api/share/${id}`} className="action action-primary">{copy.s4.download}</a>
          </>
        )}
        <Link href="/" className="action action-tertiary">{copy.mode.back} <ImagineWordmark /></Link>
      </div>
    </main>
  );
}