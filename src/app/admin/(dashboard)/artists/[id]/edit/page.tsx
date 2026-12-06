import { AdminArtistForm } from "@/components/admin/AdminArtistForm";
import { logDbError } from "@/lib/db-error";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/require-admin";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "Edit Artist",
};

export default async function EditAdminArtistPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();

  const { id } = await params;

  let artist;
  try {
    artist = await prisma.artist.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        slug: true,
        mainRole: true,
        shortDescription: true,
        bio: true,
        featured: true,
        photoUrl: true,
        photoPublicId: true,
        photoAlt: true,
      },
    });
  } catch (err) {
    logDbError(
      "admin/artists/edit",
      "Failed to load artist from database.",
      err,
    );
    throw new Error("Database unavailable");
  }

  if (!artist) {
    notFound();
  }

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
          Edit Artist
        </h2>
      </div>

      <AdminArtistForm
        mode="edit"
        artistId={artist.id}
        defaultValues={{
          name: artist.name,
          slug: artist.slug,
          slugManuallyEdited: true,
          mainRole: artist.mainRole,
          shortDescription: artist.shortDescription ?? "",
          bio: artist.bio ?? "",
          featured: artist.featured,
          photoUrl: artist.photoUrl ?? "",
          photoPublicId: artist.photoPublicId ?? "",
          photoAlt: artist.photoAlt ?? "",
        }}
      />
    </section>
  );
}
