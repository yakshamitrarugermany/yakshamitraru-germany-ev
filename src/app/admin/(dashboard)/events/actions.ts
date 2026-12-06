"use server";

import { auth } from "@/lib/auth";
import {
  deleteCloudinaryAssets,
  validateServerCloudinaryAsset,
} from "@/lib/cloudinary";
import { MAX_EVENT_PHOTOS, MAX_EVENT_VIDEOS } from "@/lib/cloudinary-utils";
import { logDbError } from "@/lib/db-error";
import {
  isValidHttpUrl,
  normalizeEventArtists,
  parseCalendarDateToUtcDate,
  parseEventVideoUrl,
} from "@/lib/events-utils";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { eventFormSchema, type EventFormValues } from "./schema";

export type EventActionResult =
  | { success: true; id?: string; slug?: string }
  | {
      success: false;
      error: string;
      fieldErrors?: Partial<Record<keyof EventFormValues, string>>;
    };

async function requireAdminSession() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session || session.user.role !== "ADMIN") {
    return null;
  }
  return session;
}

async function resolveUniqueSlug(
  baseSlug: string,
  excludeId?: string,
): Promise<string> {
  let candidate = baseSlug;
  let suffix = 2;

  while (true) {
    const existing = await prisma.event.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });

    if (!existing || (excludeId && existing.id === excludeId)) {
      return candidate;
    }

    candidate = `${baseSlug}-${suffix}`;
    suffix += 1;
  }
}

function isSlugUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: string; meta?: { target?: unknown } };
  if (err.code !== "P2002") return false;
  const target = err.meta?.target;
  if (Array.isArray(target)) return target.includes("slug");
  if (typeof target === "string") return target.includes("slug");
  return true;
}

function extractFieldErrors(
  issues: { path: PropertyKey[]; message: string }[],
): Partial<Record<keyof EventFormValues, string>> {
  const fieldErrors: Partial<Record<keyof EventFormValues, string>> = {};
  for (const issue of issues) {
    const key = issue.path[0] as keyof EventFormValues | undefined;
    if (key && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

function validateEventImagesOnServer(
  data: EventFormValues,
): EventActionResult | null {
  const hasCover = Boolean(data.coverImageUrl || data.coverImagePublicId);

  if (data.status === "PUBLISHED" && !hasCover) {
    return {
      success: false,
      error: "A cover image is required to save an event as Published.",
      fieldErrors: {
        coverImageUrl:
          "A cover image is required to save an event as Published.",
      },
    };
  }

  if (hasCover) {
    if (
      !validateServerCloudinaryAsset(
        data.coverImageUrl,
        data.coverImagePublicId,
      )
    ) {
      return {
        success: false,
        error: "Invalid cover image URL or asset ID.",
        fieldErrors: {
          coverImageUrl:
            "Cover image must be uploaded through Cloudinary in the events folder.",
        },
      };
    }
  }

  if (data.photos.length > MAX_EVENT_PHOTOS) {
    return {
      success: false,
      error: `You can add at most ${MAX_EVENT_PHOTOS} event photos.`,
      fieldErrors: {
        photos: `You can add at most ${MAX_EVENT_PHOTOS} event photos`,
      },
    };
  }

  const seenPhotoIds = new Set<string>();
  for (const photo of data.photos) {
    if (!validateServerCloudinaryAsset(photo.url, photo.publicId)) {
      return {
        success: false,
        error: "One or more event photos have an invalid image URL or asset ID.",
        fieldErrors: {
          photos:
            "Every event photo must be uploaded through Cloudinary in the events folder.",
        },
      };
    }
    if (seenPhotoIds.has(photo.publicId)) {
      return {
        success: false,
        error: "Duplicate event photos are not allowed.",
        fieldErrors: {
          photos: "Duplicate event photos were detected. Please remove duplicates.",
        },
      };
    }
    seenPhotoIds.add(photo.publicId);
  }

  if (data.videos.length > MAX_EVENT_VIDEOS) {
    return {
      success: false,
      error: `You can add at most ${MAX_EVENT_VIDEOS} event videos.`,
      fieldErrors: {
        videos: `You can add at most ${MAX_EVENT_VIDEOS} event videos`,
      },
    };
  }

  for (const video of data.videos) {
    if (!parseEventVideoUrl(video.url)) {
      return {
        success: false,
        error: "One or more event videos have an invalid YouTube or Instagram link.",
        fieldErrors: {
          videos: "Every video must use a valid YouTube or Instagram link.",
        },
      };
    }
    if (
      !validateServerCloudinaryAsset(video.thumbnailUrl, video.thumbnailPublicId)
    ) {
      return {
        success: false,
        error:
          "One or more event video thumbnails have an invalid image URL or asset ID.",
        fieldErrors: {
          videos:
            "Every video thumbnail must be uploaded through Cloudinary in the events folder.",
        },
      };
    }
  }

  for (const artist of data.artists) {
    const hasRolePhoto = Boolean(
      artist.rolePhotoUrl || artist.rolePhotoPublicId,
    );
    if (hasRolePhoto) {
      if (
        !validateServerCloudinaryAsset(
          artist.rolePhotoUrl ?? "",
          artist.rolePhotoPublicId ?? "",
        )
      ) {
        return {
          success: false,
          error:
            "One or more artist role photos have an invalid image URL or asset ID.",
          fieldErrors: {
            artists:
              "Every artist role photo must be uploaded through Cloudinary in the events folder.",
          },
        };
      }
    }
  }

  return null;
}

export async function createEventAction(
  rawInput: EventFormValues,
): Promise<EventActionResult> {
  const session = await requireAdminSession();
  if (!session) {
    return { success: false, error: "Unauthorized. Admin session required." };
  }

  const parsed = eventFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the highlighted fields and try again.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  const data = parsed.data;
  const startDate = parseCalendarDateToUtcDate(data.startDate);

  if (!startDate) {
    return {
      success: false,
      error: "Please enter a valid event date.",
      fieldErrors: { startDate: "Please enter a valid event date" },
    };
  }

  if (data.reservationUrl && !isValidHttpUrl(data.reservationUrl)) {
    return {
      success: false,
      error: "Please check the highlighted fields and try again.",
      fieldErrors: {
        reservationUrl: "Please enter a valid http:// or https:// URL",
      },
    };
  }

  const imageValidationError = validateEventImagesOnServer(data);
  if (imageValidationError) {
    return imageValidationError;
  }

  const artists = normalizeEventArtists(data.artists);
  const hasCover = Boolean(data.coverImageUrl && data.coverImagePublicId);

  try {
    let finalSlug = data.slug;
    if (data.slugManuallyEdited) {
      const existing = await prisma.event.findUnique({
        where: { slug: finalSlug },
        select: { id: true },
      });
      if (existing) {
        return {
          success: false,
          error: "Please check the highlighted fields and try again.",
          fieldErrors: {
            slug: "This page link is already taken. Please choose a different one.",
          },
        };
      }
    } else {
      finalSlug = await resolveUniqueSlug(finalSlug);
    }

    const created = await prisma.$transaction(async (tx) => {
      const event = await tx.event.create({
        data: {
          title: data.title,
          yakshaganaTitle: data.yakshaganaTitle || null,
          organisedBy: data.organisedBy || null,
          slug: finalSlug,
          description: data.description,
          eventType: data.eventType,
          startDate,
          timeText: data.timeText || null,
          reservationUrl: data.reservationUrl || null,
          venueName: data.venueName || null,
          address: data.address || null,
          city: data.city || null,
          country: data.country || "Germany",
          bookingRequired: data.bookingRequired,
          status: data.status,
          coverImageUrl: hasCover ? data.coverImageUrl : null,
          coverImagePublicId: hasCover ? data.coverImagePublicId : null,
          coverImageAlt: hasCover ? data.coverImageAlt || null : null,
          createdById: session.user.id,
        },
        select: { id: true, slug: true },
      });

      if (artists.length > 0) {
        const requestedArtistIds = Array.from(
          new Set(
            artists
              .map((artist) => artist.artistId)
              .filter((id): id is string => Boolean(id)),
          ),
        );
        const validArtistRows =
          requestedArtistIds.length > 0
            ? await tx.artist.findMany({
                where: { id: { in: requestedArtistIds } },
                select: { id: true },
              })
            : [];
        const validArtistIdSet = new Set(validArtistRows.map((row) => row.id));

        await tx.eventArtist.createMany({
          data: artists.map((artist, index) => ({
            eventId: event.id,
            artistId:
              artist.artistId && validArtistIdSet.has(artist.artistId)
                ? artist.artistId
                : null,
            name: artist.name,
            role: artist.role,
            rolePhotoUrl: artist.rolePhotoUrl ?? null,
            rolePhotoPublicId: artist.rolePhotoPublicId ?? null,
            rolePhotoAlt: artist.rolePhotoAlt ?? null,
            sortOrder: index + 1,
          })),
        });
      }

      if (data.photos.length > 0) {
        await tx.media.createMany({
          data: data.photos.map((photo, index) => ({
            type: "PHOTO",
            eventId: event.id,
            cloudinaryUrl: photo.url,
            cloudinaryPublicId: photo.publicId,
            altText: photo.altText || null,
            title: photo.caption || null,
            sortOrder: index + 1,
            uploadedById: session.user.id,
          })),
        });
      }

      if (data.videos.length > 0) {
        await tx.media.createMany({
          data: data.videos.map((video, index) => {
            const parsedVideo = parseEventVideoUrl(video.url)!;
            return {
              type: "VIDEO",
              eventId: event.id,
              embedUrl: parsedVideo.normalizedUrl,
              embedProvider:
                parsedVideo.provider === "youtube" ? "YOUTUBE" : null,
              cloudinaryUrl: video.thumbnailUrl,
              cloudinaryPublicId: video.thumbnailPublicId,
              title: video.title || null,
              altText: video.altText || null,
              sortOrder: index + 1,
              uploadedById: session.user.id,
            };
          }),
        });
      }

      return event;
    });

    revalidatePath("/");
    revalidatePath("/admin/events");
    revalidatePath("/events");
    revalidatePath(`/events/${created.slug}`);
    revalidatePath("/artists", "layout");

    return { success: true, id: created.id, slug: created.slug };
  } catch (err) {
    if (isSlugUniqueViolation(err)) {
      return {
        success: false,
        error: "Please check the highlighted fields and try again.",
        fieldErrors: {
          slug: "This page link is already taken. Please choose a different one.",
        },
      };
    }
    logDbError("admin/events/create", "Failed to create event.", err);
    return {
      success: false,
      error: "Could not save the event right now. Please try again.",
    };
  }
}

export async function updateEventAction(
  eventId: string,
  rawInput: EventFormValues,
): Promise<EventActionResult> {
  const session = await requireAdminSession();
  if (!session) {
    return { success: false, error: "Unauthorized. Admin session required." };
  }

  if (!eventId || typeof eventId !== "string") {
    return { success: false, error: "Invalid event ID." };
  }

  let existing;
  try {
    existing = await prisma.event.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        slug: true,
        coverImagePublicId: true,
        artists: {
          select: {
            rolePhotoPublicId: true,
          },
        },
        media: {
          select: {
            id: true,
            type: true,
            cloudinaryPublicId: true,
          },
        },
      },
    });
  } catch (err) {
    logDbError(
      "admin/events/update",
      "Failed to load existing event before update.",
      err,
    );
    return {
      success: false,
      error: "Could not update the event right now. Please try again.",
    };
  }

  if (!existing) {
    return { success: false, error: "Event not found." };
  }

  const parsed = eventFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the highlighted fields and try again.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  const data = parsed.data;
  const startDate = parseCalendarDateToUtcDate(data.startDate);

  if (!startDate) {
    return {
      success: false,
      error: "Please enter a valid event date.",
      fieldErrors: { startDate: "Please enter a valid event date" },
    };
  }

  if (data.reservationUrl && !isValidHttpUrl(data.reservationUrl)) {
    return {
      success: false,
      error: "Please check the highlighted fields and try again.",
      fieldErrors: {
        reservationUrl: "Please enter a valid http:// or https:// URL",
      },
    };
  }

  const imageValidationError = validateEventImagesOnServer(data);
  if (imageValidationError) {
    return imageValidationError;
  }

  const artists = normalizeEventArtists(data.artists);
  const hasCover = Boolean(data.coverImageUrl && data.coverImagePublicId);

  const existingPhotoRows = existing.media.filter(
    (row) => row.type === "PHOTO",
  );
  const existingVideoRows = existing.media.filter(
    (row) => row.type === "VIDEO",
  );

  const existingPhotoByPublicId = new Map<string, string>();
  for (const row of existingPhotoRows) {
    if (row.cloudinaryPublicId) {
      existingPhotoByPublicId.set(row.cloudinaryPublicId, row.id);
    }
  }

  const incomingPhotoPublicIds = new Set(data.photos.map((p) => p.publicId));
  const removedPhotoIds = existingPhotoRows
    .filter(
      (row) =>
        !row.cloudinaryPublicId ||
        !incomingPhotoPublicIds.has(row.cloudinaryPublicId),
    )
    .map((row) => row.id);

  const existingVideoIdSet = new Set(existingVideoRows.map((row) => row.id));
  const incomingVideoIds = new Set(
    data.videos
      .map((video) => video.id)
      .filter((id): id is string => Boolean(id && existingVideoIdSet.has(id))),
  );
  const removedVideoIds = existingVideoRows
    .filter((row) => !incomingVideoIds.has(row.id))
    .map((row) => row.id);
  const removedMediaIds = [...removedPhotoIds, ...removedVideoIds];

  try {
    let finalSlug = data.slug;
    if (data.slugManuallyEdited !== false) {
      const slugOwner = await prisma.event.findUnique({
        where: { slug: finalSlug },
        select: { id: true },
      });
      if (slugOwner && slugOwner.id !== eventId) {
        return {
          success: false,
          error: "Please check the highlighted fields and try again.",
          fieldErrors: {
            slug: "This page link is already taken. Please choose a different one.",
          },
        };
      }
    } else {
      finalSlug = await resolveUniqueSlug(finalSlug, eventId);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const event = await tx.event.update({
        where: { id: eventId },
        data: {
          title: data.title,
          yakshaganaTitle: data.yakshaganaTitle || null,
          organisedBy: data.organisedBy || null,
          slug: finalSlug,
          description: data.description,
          eventType: data.eventType,
          startDate,
          timeText: data.timeText || null,
          reservationUrl: data.reservationUrl || null,
          venueName: data.venueName || null,
          address: data.address || null,
          city: data.city || null,
          country: data.country || "Germany",
          bookingRequired: data.bookingRequired,
          status: data.status,
          coverImageUrl: hasCover ? data.coverImageUrl : null,
          coverImagePublicId: hasCover ? data.coverImagePublicId : null,
          coverImageAlt: hasCover ? data.coverImageAlt || null : null,
        },
        select: { id: true, slug: true },
      });

      await tx.eventArtist.deleteMany({
        where: { eventId },
      });

      if (artists.length > 0) {
        const requestedArtistIds = Array.from(
          new Set(
            artists
              .map((artist) => artist.artistId)
              .filter((id): id is string => Boolean(id)),
          ),
        );
        const validArtistRows =
          requestedArtistIds.length > 0
            ? await tx.artist.findMany({
                where: { id: { in: requestedArtistIds } },
                select: { id: true },
              })
            : [];
        const validArtistIdSet = new Set(validArtistRows.map((row) => row.id));

        await tx.eventArtist.createMany({
          data: artists.map((artist, index) => ({
            eventId,
            artistId:
              artist.artistId && validArtistIdSet.has(artist.artistId)
                ? artist.artistId
                : null,
            name: artist.name,
            role: artist.role,
            rolePhotoUrl: artist.rolePhotoUrl ?? null,
            rolePhotoPublicId: artist.rolePhotoPublicId ?? null,
            rolePhotoAlt: artist.rolePhotoAlt ?? null,
            sortOrder: index + 1,
          })),
        });
      }

      if (removedMediaIds.length > 0) {
        await tx.media.deleteMany({
          where: { id: { in: removedMediaIds } },
        });
      }

      for (let index = 0; index < data.photos.length; index += 1) {
        const photo = data.photos[index];
        const existingMediaId = existingPhotoByPublicId.get(photo.publicId);

        if (existingMediaId) {
          await tx.media.update({
            where: { id: existingMediaId },
            data: {
              cloudinaryUrl: photo.url,
              altText: photo.altText || null,
              title: photo.caption || null,
              sortOrder: index + 1,
            },
          });
        } else {
          await tx.media.create({
            data: {
              type: "PHOTO",
              eventId,
              cloudinaryUrl: photo.url,
              cloudinaryPublicId: photo.publicId,
              altText: photo.altText || null,
              title: photo.caption || null,
              sortOrder: index + 1,
              uploadedById: session.user.id,
            },
          });
        }
      }

      for (let index = 0; index < data.videos.length; index += 1) {
        const video = data.videos[index];
        const parsedVideo = parseEventVideoUrl(video.url)!;
        const existingVideoId =
          video.id && existingVideoIdSet.has(video.id) ? video.id : null;

        if (existingVideoId) {
          await tx.media.update({
            where: { id: existingVideoId },
            data: {
              embedUrl: parsedVideo.normalizedUrl,
              embedProvider:
                parsedVideo.provider === "youtube" ? "YOUTUBE" : null,
              cloudinaryUrl: video.thumbnailUrl,
              cloudinaryPublicId: video.thumbnailPublicId,
              title: video.title || null,
              altText: video.altText || null,
              sortOrder: index + 1,
            },
          });
        } else {
          await tx.media.create({
            data: {
              type: "VIDEO",
              eventId,
              embedUrl: parsedVideo.normalizedUrl,
              embedProvider:
                parsedVideo.provider === "youtube" ? "YOUTUBE" : null,
              cloudinaryUrl: video.thumbnailUrl,
              cloudinaryPublicId: video.thumbnailPublicId,
              title: video.title || null,
              altText: video.altText || null,
              sortOrder: index + 1,
              uploadedById: session.user.id,
            },
          });
        }
      }

      return event;
    });

    const retainedPublicIds = new Set<string>(incomingPhotoPublicIds);
    for (const video of data.videos) {
      retainedPublicIds.add(video.thumbnailPublicId);
    }
    for (const artist of artists) {
      if (artist.rolePhotoPublicId) {
        retainedPublicIds.add(artist.rolePhotoPublicId);
      }
    }
    if (hasCover) {
      retainedPublicIds.add(data.coverImagePublicId);
    }

    const publicIdsToDelete: string[] = [];
    if (
      existing.coverImagePublicId &&
      !retainedPublicIds.has(existing.coverImagePublicId)
    ) {
      publicIdsToDelete.push(existing.coverImagePublicId);
    }
    for (const row of existing.media) {
      if (
        row.cloudinaryPublicId &&
        !retainedPublicIds.has(row.cloudinaryPublicId)
      ) {
        publicIdsToDelete.push(row.cloudinaryPublicId);
      }
    }
    for (const row of existing.artists) {
      if (
        row.rolePhotoPublicId &&
        !retainedPublicIds.has(row.rolePhotoPublicId)
      ) {
        publicIdsToDelete.push(row.rolePhotoPublicId);
      }
    }

    if (publicIdsToDelete.length > 0) {
      await deleteCloudinaryAssets(publicIdsToDelete);
    }

    revalidatePath("/");
    revalidatePath("/admin/events");
    revalidatePath(`/admin/events/${eventId}/edit`);
    revalidatePath("/events");
    revalidatePath(`/events/${existing.slug}`);
    if (updated.slug !== existing.slug) {
      revalidatePath(`/events/${updated.slug}`);
    }
    revalidatePath("/artists", "layout");

    return { success: true, id: updated.id, slug: updated.slug };
  } catch (err) {
    if (isSlugUniqueViolation(err)) {
      return {
        success: false,
        error: "Please check the highlighted fields and try again.",
        fieldErrors: {
          slug: "This page link is already taken. Please choose a different one.",
        },
      };
    }
    logDbError("admin/events/update", "Failed to update event.", err);
    return {
      success: false,
      error: "Could not update the event right now. Please try again.",
    };
  }
}

export async function deleteEventAction(
  eventId: string,
): Promise<EventActionResult> {
  const session = await requireAdminSession();
  if (!session) {
    return { success: false, error: "Unauthorized. Admin session required." };
  }

  if (!eventId || typeof eventId !== "string") {
    return { success: false, error: "Invalid event ID." };
  }

  try {
    const existing = await prisma.event.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        slug: true,
        coverImagePublicId: true,
        artists: {
          select: {
            rolePhotoPublicId: true,
          },
        },
        media: {
          select: {
            id: true,
            cloudinaryPublicId: true,
          },
        },
      },
    });

    if (!existing) {
      return { success: false, error: "Event not found." };
    }

    await prisma.$transaction(async (tx) => {
      await tx.media.deleteMany({
        where: { eventId },
      });

      await tx.event.delete({
        where: { id: eventId },
      });
    });

    const publicIdsToDelete = [
      existing.coverImagePublicId,
      ...existing.media.map((row) => row.cloudinaryPublicId),
      ...existing.artists.map((row) => row.rolePhotoPublicId),
    ];

    await deleteCloudinaryAssets(publicIdsToDelete);

    revalidatePath("/");
    revalidatePath("/admin/events");
    revalidatePath("/events");
    revalidatePath(`/events/${existing.slug}`);
    revalidatePath("/artists", "layout");

    return { success: true, id: existing.id, slug: existing.slug };
  } catch (err) {
    logDbError("admin/events/delete", "Failed to delete event.", err);
    return {
      success: false,
      error: "Could not delete the event right now. Please try again.",
    };
  }
}
