import {
  AdminArtistsManager,
  type AdminArtistRow,
} from "@/components/admin/AdminArtistsManager";
import { AdminFlashToast } from "@/components/admin/AdminFlashToast";
import { Button } from "@/components/ui/button";
import { logDbError } from "@/lib/db-error";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/require-admin";
import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Artists",
};

export default async function AdminArtistsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string | string[] }>;
}) {
  await requireAdmin();

  const resolved = await searchParams;
  const savedFlag = Array.isArray(resolved.saved)
    ? resolved.saved[0]
    : resolved.saved;

  let dbArtists;
  try {
    dbArtists = await prisma.artist.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        mainRole: true,
        shortDescription: true,
        photoUrl: true,
        photoAlt: true,
        featured: true,
        sortOrder: true,
        _count: {
          select: { eventArtists: true },
        },
      },
    });
  } catch (err) {
    logDbError("admin/artists", "Failed to load artists from database.", err);
    throw new Error("Database unavailable");
  }

  const rows: AdminArtistRow[] = dbArtists.map((artist) => ({
    id: artist.id,
    name: artist.name,
    slug: artist.slug,
    mainRole: artist.mainRole,
    shortDescription: artist.shortDescription,
    photoUrl: artist.photoUrl,
    photoAlt: artist.photoAlt,
    featured: artist.featured,
    sortOrder: artist.sortOrder,
    eventCount: artist._count.eventArtists,
  }));

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-ink-soft">Admin / Artists</p>
          <h2 className="mt-1 font-serif text-3xl text-forest-deep">Artists</h2>
        </div>

        <Button asChild variant="forest">
          <Link href="/admin/artists/new">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add artist
          </Link>
        </Button>
      </div>

      {savedFlag === "created" && (
        <AdminFlashToast
          message="Artist added."
          toastId="admin-artist-saved"
          clearParam="saved"
        />
      )}
      {savedFlag === "updated" && (
        <AdminFlashToast
          message="Artist saved."
          toastId="admin-artist-saved"
          clearParam="saved"
        />
      )}

      <AdminArtistsManager artists={rows} />
    </section>
  );
}
