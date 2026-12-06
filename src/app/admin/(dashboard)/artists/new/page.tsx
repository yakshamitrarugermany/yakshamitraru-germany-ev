import { AdminArtistForm } from "@/components/admin/AdminArtistForm";
import { requireAdmin } from "@/lib/require-admin";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Add Artist",
};

export default async function NewAdminArtistPage() {
  await requireAdmin();

  return (
    <section className="space-y-6 max-w-3xl">
      <div>
        <Link
          href="/admin/artists"
          className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-forest-deep transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to artists
        </Link>
        <p className="eyebrow text-ink-soft mt-4">Admin / Artists</p>
        <h2 className="mt-1 font-serif text-3xl text-forest-deep">
          Add Artist
        </h2>
      </div>

      <AdminArtistForm mode="create" />
    </section>
  );
}
