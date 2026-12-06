import {
  isValidCloudinaryPublicId,
  MAX_EVENT_PHOTOS,
  MAX_EVENT_VIDEO_URL_LENGTH,
  MAX_EVENT_VIDEOS,
  MAX_IMAGE_ALT_LENGTH,
  MAX_IMAGE_CAPTION_LENGTH,
} from "@/lib/cloudinary-utils";
import {
  EVENT_TYPE_VALUES,
  isValidHttpUrl,
  MAX_EVENT_ARTIST_NAME_LENGTH,
  MAX_EVENT_ARTIST_ROLE_LENGTH,
  MAX_EVENT_ARTISTS,
  MAX_EVENT_RESERVATION_URL_LENGTH,
  MAX_EVENT_TIME_TEXT_LENGTH,
  parseCalendarDateToUtcDate,
  parseEventVideoUrl,
  POST_STATUS_VALUES,
  SLUG_REGEX,
} from "@/lib/events-utils";
import { z } from "zod";

export const eventArtistSchema = z
  .object({
    artistId: z.string().trim().optional(),
    name: z
      .string()
      .trim()
      .min(1, "Artist name is required")
      .max(
        MAX_EVENT_ARTIST_NAME_LENGTH,
        `Artist name must be at most ${MAX_EVENT_ARTIST_NAME_LENGTH} characters`,
      ),
    role: z
      .string()
      .trim()
      .max(
        MAX_EVENT_ARTIST_ROLE_LENGTH,
        `Role must be at most ${MAX_EVENT_ARTIST_ROLE_LENGTH} characters`,
      ),
    rolePhotoUrl: z.string().trim().optional(),
    rolePhotoPublicId: z.string().trim().optional(),
    rolePhotoAlt: z
      .string()
      .trim()
      .max(
        MAX_IMAGE_ALT_LENGTH,
        `Alt text must be at most ${MAX_IMAGE_ALT_LENGTH} characters`,
      )
      .optional(),
  })
  .superRefine((data, ctx) => {
    const hasUrl = Boolean(data.rolePhotoUrl);
    const hasPublicId = Boolean(data.rolePhotoPublicId);
    if (hasUrl !== hasPublicId) {
      ctx.addIssue({
        code: "custom",
        path: ["rolePhotoUrl"],
        message:
          "Role photo metadata is incomplete. Please upload the photo again.",
      });
    } else if (
      hasUrl &&
      hasPublicId &&
      !isValidCloudinaryPublicId(data.rolePhotoPublicId!)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["rolePhotoUrl"],
        message: "Role photo must be uploaded via Cloudinary.",
      });
    }
  });

export const eventPhotoSchema = z.object({
  id: z.string().optional(),
  url: z.string().trim().min(1, "Photo URL is required"),
  publicId: z
    .string()
    .trim()
    .min(1, "Photo asset ID is required")
    .refine(
      (val) => isValidCloudinaryPublicId(val),
      "Invalid Cloudinary asset reference",
    ),
  altText: z
    .string()
    .trim()
    .max(
      MAX_IMAGE_ALT_LENGTH,
      `Alt text must be at most ${MAX_IMAGE_ALT_LENGTH} characters`,
    ),
  caption: z
    .string()
    .trim()
    .max(
      MAX_IMAGE_CAPTION_LENGTH,
      `Caption must be at most ${MAX_IMAGE_CAPTION_LENGTH} characters`,
    ),
});

export const eventVideoSchema = z.object({
  id: z.string().optional(),
  url: z
    .string()
    .trim()
    .min(1, "Video link is required")
    .max(
      MAX_EVENT_VIDEO_URL_LENGTH,
      `Video link must be at most ${MAX_EVENT_VIDEO_URL_LENGTH} characters`,
    )
    .refine(
      (val) => parseEventVideoUrl(val) !== null,
      "Please enter a valid YouTube or Instagram video link",
    ),
  thumbnailUrl: z.string().trim().min(1, "Thumbnail image is required"),
  thumbnailPublicId: z
    .string()
    .trim()
    .min(1, "Thumbnail image asset ID is required")
    .refine(
      (val) => isValidCloudinaryPublicId(val),
      "Invalid Cloudinary asset reference",
    ),
  title: z
    .string()
    .trim()
    .max(
      MAX_IMAGE_CAPTION_LENGTH,
      `Title must be at most ${MAX_IMAGE_CAPTION_LENGTH} characters`,
    ),
  altText: z
    .string()
    .trim()
    .max(
      MAX_IMAGE_ALT_LENGTH,
      `Alt text must be at most ${MAX_IMAGE_ALT_LENGTH} characters`,
    ),
});

export const eventFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Event name must be at least 3 characters")
      .max(120, "Event name must be at most 120 characters"),
    yakshaganaTitle: z
      .string()
      .trim()
      .max(160, "Yakshagana title must be at most 160 characters"),
    organisedBy: z
      .string()
      .trim()
      .max(160, "Organised by must be at most 160 characters"),
    artists: z
      .array(eventArtistSchema)
      .max(
        MAX_EVENT_ARTISTS,
        `You can add at most ${MAX_EVENT_ARTISTS} artists`,
      ),
    slug: z
      .string()
      .trim()
      .min(1, "Page link is required")
      .max(160, "Page link must be at most 160 characters")
      .regex(
        SLUG_REGEX,
        "Page link must contain only lowercase letters, numbers, and single hyphens",
      ),
    slugManuallyEdited: z.boolean().optional(),
    description: z
      .string()
      .trim()
      .min(1, "Description is required")
      .max(5000, "Description must be at most 5000 characters"),
    eventType: z.enum(EVENT_TYPE_VALUES),
    startDate: z
      .string()
      .trim()
      .min(1, "Event date is required")
      .refine(
        (val) => parseCalendarDateToUtcDate(val) !== null,
        "Please enter a valid event date",
      ),
    timeText: z
      .string()
      .trim()
      .max(
        MAX_EVENT_TIME_TEXT_LENGTH,
        `Time must be at most ${MAX_EVENT_TIME_TEXT_LENGTH} characters`,
      ),
    reservationUrl: z
      .string()
      .trim()
      .max(
        MAX_EVENT_RESERVATION_URL_LENGTH,
        `Reserve seats link must be at most ${MAX_EVENT_RESERVATION_URL_LENGTH} characters`,
      )
      .refine(
        (val) => val === "" || isValidHttpUrl(val),
        "Please enter a valid http:// or https:// URL",
      ),
    venueName: z
      .string()
      .trim()
      .max(200, "Venue name must be at most 200 characters"),
    address: z
      .string()
      .trim()
      .max(300, "Address must be at most 300 characters"),
    city: z.string().trim().max(120, "City must be at most 120 characters"),
    country: z
      .string()
      .trim()
      .min(1, "Country is required")
      .max(120, "Country must be at most 120 characters"),
    bookingRequired: z.boolean(),
    status: z.enum(POST_STATUS_VALUES),
    coverImageUrl: z.string().trim(),
    coverImagePublicId: z.string().trim(),
    coverImageAlt: z
      .string()
      .trim()
      .max(
        MAX_IMAGE_ALT_LENGTH,
        `Alt text must be at most ${MAX_IMAGE_ALT_LENGTH} characters`,
      ),
    photos: z
      .array(eventPhotoSchema)
      .max(
        MAX_EVENT_PHOTOS,
        `You can add at most ${MAX_EVENT_PHOTOS} event photos`,
      ),
    videos: z
      .array(eventVideoSchema)
      .max(
        MAX_EVENT_VIDEOS,
        `You can add at most ${MAX_EVENT_VIDEOS} event videos`,
      ),
  })
  .superRefine((data, ctx) => {
    const hasCoverUrl = data.coverImageUrl.length > 0;
    const hasCoverPublicId = data.coverImagePublicId.length > 0;

    if (hasCoverUrl !== hasCoverPublicId) {
      ctx.addIssue({
        code: "custom",
        path: ["coverImageUrl"],
        message:
          "Cover image metadata is incomplete. Please upload the cover image again.",
      });
    } else if (hasCoverUrl && hasCoverPublicId) {
      if (!isValidCloudinaryPublicId(data.coverImagePublicId)) {
        ctx.addIssue({
          code: "custom",
          path: ["coverImageUrl"],
          message: "Cover image must be uploaded via Cloudinary.",
        });
      }
    }

    if (data.status === "PUBLISHED" && (!hasCoverUrl || !hasCoverPublicId)) {
      ctx.addIssue({
        code: "custom",
        path: ["coverImageUrl"],
        message: "A cover image is required to save an event as Published.",
      });
    }
  });

export type EventPhotoFormValue = z.infer<typeof eventPhotoSchema>;
export type EventVideoFormValue = z.infer<typeof eventVideoSchema>;
export type EventFormValues = z.infer<typeof eventFormSchema>;
