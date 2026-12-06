"use server";

import type { Prisma } from "@/generated/prisma/client";
import { isValidLocalArtistPhotoPath } from "@/lib/artists-utils";
import { auth } from "@/lib/auth";
import {
  deleteCloudinaryAssets,
  validateServerCloudinaryAsset,
} from "@/lib/cloudinary";
import { logDbError } from "@/lib/db-error";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { artistFormSchema, type ArtistFormValues } from "./schema";

export type ArtistActionResult =
  | { success: true; id?: string; slug?: string }
  | {
      success: false;
      error: string;
      fieldErrors?: Partial<Record<keyof ArtistFormValues, string>>;
    };

export type MoveArtistActionResult =
  | { success: true; newPosition: number; total: number }
  | { success: false; error: string };

async function requireAdminSession() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session || session.user.role !== "ADMIN") {
    return null;
  }
  return session;
}

function revalidateArtistPaths(artistId?: string) {
  revalidatePath("/");
  revalidatePath("/artists", "layout");
  revalidatePath("/events", "layout");
  revalidatePath("/admin/artists");
  revalidatePath("/admin/events");
  if (artistId) {
    revalidatePath(`/admin/artists/${artistId}/edit`);
  }
}

function extractFieldErrors(
  issues: { path: PropertyKey[]; message: string }[],
): Partial<Record<keyof ArtistFormValues, string>> {
  const fieldErrors: Partial<Record<keyof ArtistFormValues, string>> = {};
  for (const issue of issues) {
    const key = issue.path[0] as keyof ArtistFormValues | undefined;
    if (key && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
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

async function resolveUniqueSlug(
  baseSlug: string,
  excludeId?: string,
): Promise<string> {
  let candidate = baseSlug;
  let suffix = 2;

  while (true) {
    const existing = await prisma.artist.findUnique({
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

function validateArtistPhotoOnServer(
  data: ArtistFormValues,
): ArtistActionResult | null {
  if (!data.photoUrl && !data.photoPublicId) {
    return null;
  }

  if (data.photoUrl && isValidLocalArtistPhotoPath(data.photoUrl)) {
    return null;
  }

  if (
    !validateServerCloudinaryAsset(data.photoUrl, data.photoPublicId, "artists")
  ) {
    return {
      success: false,
      error: "Invalid artist photo URL or asset ID.",
      fieldErrors: {
        photoUrl:
          "Artist photo must be uploaded through Cloudinary in the artists folder.",
      },
    };
  }

  return null;
}

async function renumberArtists(tx: Prisma.TransactionClient) {
  const remaining = await tx.artist.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: { id: true, sortOrder: true },
  });

  for (let i = 0; i < remaining.length; i += 1) {
    const desired = i + 1;
    if (remaining[i].sortOrder !== desired) {
      await tx.artist.update({
        where: { id: remaining[i].id },
        data: { sortOrder: desired },
      });
    }
  }
}

export async function createArtistAction(
  rawInput: ArtistFormValues,
): Promise<ArtistActionResult> {
  const session = await requireAdminSession();
  if (!session) {
    return { success: false, error: "Unauthorized. Admin session required." };
  }

  const parsed = artistFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the highlighted fields and try again.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  const data = parsed.data;
  const photoError = validateArtistPhotoOnServer(data);
  if (photoError) {
    return photoError;
  }

  const hasPhoto = Boolean(data.photoUrl);
  const isLocalPhoto = hasPhoto && isValidLocalArtistPhotoPath(data.photoUrl);

  try {
    let finalSlug = data.slug;
    if (data.slugManuallyEdited) {
      const existing = await prisma.artist.findUnique({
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
      if (data.featured) {
        await tx.artist.updateMany({
          where: { featured: true },
          data: { featured: false },
        });
      }

      const maxAgg = await tx.artist.aggregate({
        _max: { sortOrder: true },
      });
      const nextSortOrder = (maxAgg._max.sortOrder ?? 0) + 1;

      return tx.artist.create({
        data: {
          name: data.name,
          slug: finalSlug,
          mainRole: data.mainRole,
          shortDescription: data.shortDescription || null,
          bio: data.bio || null,
          featured: data.featured,
          sortOrder: nextSortOrder,
          photoUrl: hasPhoto ? data.photoUrl : null,
          photoPublicId: hasPhoto && !isLocalPhoto ? data.photoPublicId : null,
          photoAlt: hasPhoto ? data.photoAlt || data.name : null,
        },
        select: { id: true, slug: true },
      });
    });

    revalidateArtistPaths();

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
    logDbError("admin/artists/create", "Failed to create artist.", err);
    return {
      success: false,
      error: "Could not save the artist right now. Please try again.",
    };
  }
}

export async function updateArtistAction(
  artistId: string,
  rawInput: ArtistFormValues,
): Promise<ArtistActionResult> {
  const session = await requireAdminSession();
  if (!session) {
    return { success: false, error: "Unauthorized. Admin session required." };
  }

  if (!artistId || typeof artistId !== "string") {
    return { success: false, error: "Invalid artist ID." };
  }

  let existing;
  try {
    existing = await prisma.artist.findUnique({
      where: { id: artistId },
      select: {
        id: true,
        slug: true,
        photoPublicId: true,
      },
    });
  } catch (err) {
    logDbError(
      "admin/artists/update",
      "Failed to load existing artist before update.",
      err,
    );
    return {
      success: false,
      error: "Could not update the artist right now. Please try again.",
    };
  }

  if (!existing) {
    return { success: false, error: "Artist not found." };
  }

  const parsed = artistFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the highlighted fields and try again.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  const data = parsed.data;
  const photoError = validateArtistPhotoOnServer(data);
  if (photoError) {
    return photoError;
  }

  const hasPhoto = Boolean(data.photoUrl);
  const isLocalPhoto = hasPhoto && isValidLocalArtistPhotoPath(data.photoUrl);
  const nextPhotoPublicId =
    hasPhoto && !isLocalPhoto ? data.photoPublicId : null;

  try {
    let finalSlug = data.slug;
    if (data.slugManuallyEdited !== false) {
      const slugOwner = await prisma.artist.findUnique({
        where: { slug: finalSlug },
        select: { id: true },
      });
      if (slugOwner && slugOwner.id !== artistId) {
        return {
          success: false,
          error: "Please check the highlighted fields and try again.",
          fieldErrors: {
            slug: "This page link is already taken. Please choose a different one.",
          },
        };
      }
    } else {
      finalSlug = await resolveUniqueSlug(finalSlug, artistId);
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (data.featured) {
        await tx.artist.updateMany({
          where: {
            id: { not: artistId },
            featured: true,
          },
          data: { featured: false },
        });
      }

      return tx.artist.update({
        where: { id: artistId },
        data: {
          name: data.name,
          slug: finalSlug,
          mainRole: data.mainRole,
          shortDescription: data.shortDescription || null,
          bio: data.bio || null,
          featured: data.featured,
          photoUrl: hasPhoto ? data.photoUrl : null,
          photoPublicId: nextPhotoPublicId,
          photoAlt: hasPhoto ? data.photoAlt || data.name : null,
        },
        select: { id: true, slug: true },
      });
    });

    if (
      existing.photoPublicId &&
      existing.photoPublicId !== nextPhotoPublicId
    ) {
      await deleteCloudinaryAssets([existing.photoPublicId]);
    }

    revalidateArtistPaths(artistId);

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
    logDbError("admin/artists/update", "Failed to update artist.", err);
    return {
      success: false,
      error: "Could not update the artist right now. Please try again.",
    };
  }
}

export async function moveArtistAction(
  artistId: string,
  direction: "up" | "down",
): Promise<MoveArtistActionResult> {
  const session = await requireAdminSession();
  if (!session) {
    return { success: false, error: "Unauthorized. Admin session required." };
  }

  if (!artistId || typeof artistId !== "string") {
    return { success: false, error: "Invalid artist ID." };
  }

  if (direction !== "up" && direction !== "down") {
    return { success: false, error: "Invalid move direction." };
  }

  try {
    const outcome = await prisma.$transaction(async (tx) => {
      const rows = await tx.artist.findMany({
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
        select: { id: true },
      });

      const currentIndex = rows.findIndex((row) => row.id === artistId);
      if (currentIndex === -1) {
        return { found: false as const };
      }

      const targetIndex =
        direction === "up" ? currentIndex - 1 : currentIndex + 1;

      if (targetIndex < 0 || targetIndex >= rows.length) {
        return {
          found: true as const,
          newPosition: currentIndex + 1,
          total: rows.length,
        };
      }

      const reordered = [...rows];
      const [moved] = reordered.splice(currentIndex, 1);
      reordered.splice(targetIndex, 0, moved);

      for (let i = 0; i < reordered.length; i += 1) {
        await tx.artist.update({
          where: { id: reordered[i].id },
          data: { sortOrder: i + 1 },
        });
      }

      return {
        found: true as const,
        newPosition: targetIndex + 1,
        total: reordered.length,
      };
    });

    if (!outcome.found) {
      return { success: false, error: "Artist not found." };
    }

    revalidateArtistPaths();

    return {
      success: true,
      newPosition: outcome.newPosition,
      total: outcome.total,
    };
  } catch (err) {
    logDbError("admin/artists/move", "Failed to reorder artist.", err);
    return {
      success: false,
      error: "Could not reorder the artist right now. Please try again.",
    };
  }
}

export async function deleteArtistAction(
  artistId: string,
): Promise<ArtistActionResult> {
  const session = await requireAdminSession();
  if (!session) {
    return { success: false, error: "Unauthorized. Admin session required." };
  }

  if (!artistId || typeof artistId !== "string") {
    return { success: false, error: "Invalid artist ID." };
  }

  try {
    const existing = await prisma.$transaction(async (tx) => {
      const row = await tx.artist.findUnique({
        where: { id: artistId },
        select: { id: true, slug: true, photoPublicId: true },
      });

      if (!row) {
        return null;
      }

      await tx.artist.delete({
        where: { id: artistId },
      });

      await renumberArtists(tx);

      return row;
    });

    if (!existing) {
      return { success: false, error: "Artist not found." };
    }

    if (existing.photoPublicId) {
      await deleteCloudinaryAssets([existing.photoPublicId]);
    }

    revalidateArtistPaths(artistId);

    return { success: true, id: existing.id, slug: existing.slug };
  } catch (err) {
    logDbError("admin/artists/delete", "Failed to delete artist.", err);
    return {
      success: false,
      error: "Could not delete the artist right now. Please try again.",
    };
  }
}
