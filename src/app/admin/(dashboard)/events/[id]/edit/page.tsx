import { AdminEventForm } from "@/components/admin/AdminEventForm";
import { isRealEventCoverImage } from "@/lib/cloudinary-utils";
import { logDbError } from "@/lib/db-error";
import { calendarDateToInput } from "@/lib/events-utils";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/require-admin";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "Edit Event",
};

export default async function EditAdminEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();

  const { id } = await params;

  let event;
  let artistOptions: Array<{ id: string; name: string; mainRole: string }> = [];
  try {
    [event, artistOptions] = await Promise.all([
      prisma.event.findUnique({
        where: { id },
        select: {
          id: true,
          title: true,
          yakshaganaTitle: true,
          organisedBy: true,
          artists: {
            orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
            select: {
              artistId: true,
              name: true,
              role: true,
              rolePhotoUrl: true,
              rolePhotoPublicId: true,
              rolePhotoAlt: true,
            },
          },
          slug: true,
          description: true,
          eventType: true,
          startDate: true,
          timeText: true,
          reservationUrl: true,
          venueName: true,
          address: true,
          city: true,
          country: true,
          bookingRequired: true,
          status: true,
          coverImageUrl: true,
          coverImagePublicId: true,
          coverImageAlt: true,
          media: {
            orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
            select: {
              id: true,
              type: true,
              cloudinaryUrl: true,
              cloudinaryPublicId: true,
              embedUrl: true,
              altText: true,
              title: true,
            },
          },
        },
      }),
      prisma.artist
        .findMany({
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          select: {
            id: true,
            name: true,
            mainRole: true,
          },
        })
        .catch(() => []),
    ]);
  } catch (err) {
    logDbError(
      "admin/events/edit",
      "Failed to load event from database.",
      err,
    );
    throw new Error("Database unavailable");
  }

  if (!event) {
    notFound();
  }

  const hasManagedCover =
    isRealEventCoverImage(event.coverImageUrl) &&
    Boolean(event.coverImagePublicId?.trim());

  const photos = event.media
    .filter(
      (item): item is typeof item & {
        cloudinaryUrl: string;
        cloudinaryPublicId: string;
      } =>
        item.type === "PHOTO" &&
        Boolean(item.cloudinaryUrl && item.cloudinaryPublicId),
    )
    .map((item) => ({
      id: item.id,
      url: item.cloudinaryUrl,
      publicId: item.cloudinaryPublicId,
      altText: item.altText ?? "",
      caption: item.title ?? "",
    }));

  const videos = event.media
    .filter(
      (item): item is typeof item & {
        embedUrl: string;
        cloudinaryUrl: string;
        cloudinaryPublicId: string;
      } =>
        item.type === "VIDEO" &&
        Boolean(item.embedUrl && item.cloudinaryUrl && item.cloudinaryPublicId),
    )
    .map((item) => ({
      id: item.id,
      url: item.embedUrl,
      thumbnailUrl: item.cloudinaryUrl,
      thumbnailPublicId: item.cloudinaryPublicId,
      title: item.title ?? "",
      altText: item.altText ?? "",
    }));

  return (
    <section className="space-y-6 max-w-3xl">
      <div>
        <Link
          href="/admin/events"
          className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-forest-deep transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to events
        </Link>
        <p className="eyebrow text-ink-soft mt-4">Admin / Events</p>
        <h2 className="mt-1 font-serif text-3xl text-forest-deep">
          Edit Event
        </h2>
      </div>

      <AdminEventForm
        mode="edit"
        eventId={event.id}
        artistOptions={artistOptions}
        defaultValues={{
          title: event.title,
          yakshaganaTitle: event.yakshaganaTitle ?? "",
          organisedBy: event.organisedBy ?? "",
          artists: event.artists.map((artist) => ({
            artistId: artist.artistId ?? "",
            name: artist.name,
            role: artist.role ?? "",
            rolePhotoUrl: artist.rolePhotoUrl ?? "",
            rolePhotoPublicId: artist.rolePhotoPublicId ?? "",
            rolePhotoAlt: artist.rolePhotoAlt ?? "",
          })),
          slug: event.slug,
          slugManuallyEdited: true,
          description: event.description,
          eventType: event.eventType,
          startDate: calendarDateToInput(event.startDate),
          timeText: event.timeText ?? "",
          reservationUrl: event.reservationUrl ?? "",
          venueName: event.venueName ?? "",
          address: event.address ?? "",
          city: event.city ?? "",
          country: event.country,
          bookingRequired: event.bookingRequired,
          status: event.status,
          coverImageUrl: hasManagedCover ? (event.coverImageUrl ?? "") : "",
          coverImagePublicId: hasManagedCover
            ? (event.coverImagePublicId ?? "")
            : "",
          coverImageAlt: hasManagedCover ? (event.coverImageAlt ?? "") : "",
          photos,
          videos,
        }}
      />
    </section>
  );
}
