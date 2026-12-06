import {
  ARTIST_SLUG_REGEX,
  isValidLocalArtistPhotoPath,
  MAX_ARTIST_BIO_LENGTH,
  MAX_ARTIST_NAME_LENGTH,
  MAX_ARTIST_ROLE_LENGTH,
  MAX_ARTIST_SHORT_DESCRIPTION_LENGTH,
  MAX_ARTIST_SLUG_LENGTH,
} from "@/lib/artists-utils";
import {
  CLOUDINARY_ARTISTS_PREFIX,
  isValidCloudinaryPublicId,
  MAX_IMAGE_ALT_LENGTH,
} from "@/lib/cloudinary-utils";
import { z } from "zod";

export const artistFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Artist name must be at least 2 characters")
      .max(
        MAX_ARTIST_NAME_LENGTH,
        `Artist name must be at most ${MAX_ARTIST_NAME_LENGTH} characters`,
      ),
    slug: z
      .string()
      .trim()
      .min(1, "Page link is required")
      .max(
        MAX_ARTIST_SLUG_LENGTH,
        `Page link must be at most ${MAX_ARTIST_SLUG_LENGTH} characters`,
      )
      .regex(
        ARTIST_SLUG_REGEX,
        "Page link must contain only lowercase letters, numbers, and single hyphens",
      ),
    slugManuallyEdited: z.boolean().optional(),
    mainRole: z
      .string()
      .trim()
      .min(2, "Main role must be at least 2 characters")
      .max(
        MAX_ARTIST_ROLE_LENGTH,
        `Main role must be at most ${MAX_ARTIST_ROLE_LENGTH} characters`,
      ),
    shortDescription: z
      .string()
      .trim()
      .max(
        MAX_ARTIST_SHORT_DESCRIPTION_LENGTH,
        `Short description must be at most ${MAX_ARTIST_SHORT_DESCRIPTION_LENGTH} characters`,
      ),
    bio: z
      .string()
      .trim()
      .max(
        MAX_ARTIST_BIO_LENGTH,
        `Full bio must be at most ${MAX_ARTIST_BIO_LENGTH} characters`,
      ),
    featured: z.boolean(),
    photoUrl: z.string().trim(),
    photoPublicId: z.string().trim(),
    photoAlt: z
      .string()
      .trim()
      .max(
        MAX_IMAGE_ALT_LENGTH,
        `Alt text must be at most ${MAX_IMAGE_ALT_LENGTH} characters`,
      ),
  })
  .superRefine((data, ctx) => {
    const hasPhotoUrl = data.photoUrl.length > 0;
    const hasPhotoPublicId = data.photoPublicId.length > 0;

    if (!hasPhotoUrl && hasPhotoPublicId) {
      ctx.addIssue({
        code: "custom",
        path: ["photoUrl"],
        message: "Photo metadata is incomplete. Please upload the photo again.",
      });
      return;
    }

    if (hasPhotoUrl) {
      const isLocal = isValidLocalArtistPhotoPath(data.photoUrl);
      if (isLocal) {
        return;
      }

      if (!hasPhotoPublicId) {
        ctx.addIssue({
          code: "custom",
          path: ["photoUrl"],
          message:
            "Photo metadata is incomplete. Please upload the photo again.",
        });
        return;
      }

      if (
        !isValidCloudinaryPublicId(
          data.photoPublicId,
          CLOUDINARY_ARTISTS_PREFIX,
        )
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["photoUrl"],
          message: "Artist photo must be uploaded via Cloudinary.",
        });
      }
    }
  });

export type ArtistFormValues = z.infer<typeof artistFormSchema>;
