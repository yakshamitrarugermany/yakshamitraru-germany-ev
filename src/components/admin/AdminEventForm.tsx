"use client";

import {
  createEventAction,
  updateEventAction,
} from "@/app/admin/(dashboard)/events/actions";
import {
  eventFormSchema,
  type EventFormValues,
} from "@/app/admin/(dashboard)/events/schema";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { CloudinaryImage } from "@/components/site/CloudinaryImage";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { showAdminErrorToast } from "@/lib/admin-toast";
import {
  MAX_EVENT_PHOTOS,
  MAX_EVENT_VIDEO_URL_LENGTH,
  MAX_EVENT_VIDEOS,
  MAX_IMAGE_ALT_LENGTH,
  MAX_IMAGE_CAPTION_LENGTH,
  type UploadedCloudinaryImage,
} from "@/lib/cloudinary-utils";
import {
  EVENT_ARTIST_ROLE_SUGGESTIONS,
  EVENT_TYPE_LABELS,
  EVENT_TYPE_VALUES,
  EVENT_VIDEO_PROVIDER_LABELS,
  getBerlinTodayDateString,
  MAX_EVENT_ARTIST_NAME_LENGTH,
  MAX_EVENT_ARTIST_ROLE_LENGTH,
  MAX_EVENT_ARTISTS,
  MAX_EVENT_RESERVATION_URL_LENGTH,
  MAX_EVENT_TIME_TEXT_LENGTH,
  parseCalendarDateToUtcDate,
  parseEventVideoUrl,
  POST_STATUS_LABELS,
  POST_STATUS_VALUES,
  slugifyEventTitle,
} from "@/lib/events-utils";
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowDown,
  ArrowUp,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Controller,
  useFieldArray,
  useForm,
  useWatch,
} from "react-hook-form";

export interface AdminEventArtistOption {
  id: string;
  name: string;
  mainRole: string;
}

interface AdminEventFormProps {
  mode: "create" | "edit";
  eventId?: string;
  defaultValues?: Partial<EventFormValues>;
  artistOptions?: AdminEventArtistOption[];
}

const GUEST_ARTIST_VALUE = "__guest__";

const inputClass =
  "w-full rounded-md border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-forest-deep focus:outline-none transition-colors";
const labelClass = "eyebrow text-ink-soft block mb-1.5";
const errorClass = "mt-1.5 text-xs text-crimson";
const helperClass = "mt-1.5 text-xs text-ink-soft";

const SITE_URL_PREFIX = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(
  /\/+$/,
  "",
);

export function AdminEventForm({
  mode,
  eventId,
  defaultValues,
  artistOptions = [],
}: AdminEventFormProps) {
  const router = useRouter();
  const [coverUploading, setCoverUploading] = useState(false);
  const [photosUploading, setPhotosUploading] = useState(false);
  const [videoUploadingMap, setVideoUploadingMap] = useState<
    Record<string, boolean>
  >({});
  const [artistPhotoUploadingMap, setArtistPhotoUploadingMap] = useState<
    Record<string, boolean>
  >({});

  const berlinTodayStr = useMemo(() => getBerlinTodayDateString(), []);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    setError,
    clearErrors,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      title: defaultValues?.title ?? "",
      yakshaganaTitle: defaultValues?.yakshaganaTitle ?? "",
      organisedBy: defaultValues?.organisedBy ?? "",
      artists: defaultValues?.artists ?? [],
      slug: defaultValues?.slug ?? "",
      slugManuallyEdited: defaultValues?.slugManuallyEdited ?? mode === "edit",
      description: defaultValues?.description ?? "",
      eventType: defaultValues?.eventType ?? "PERFORMANCE",
      startDate: defaultValues?.startDate ?? "",
      timeText: defaultValues?.timeText ?? "",
      reservationUrl: defaultValues?.reservationUrl ?? "",
      venueName: defaultValues?.venueName ?? "",
      address: defaultValues?.address ?? "",
      city: defaultValues?.city ?? "",
      country: defaultValues?.country ?? "Germany",
      bookingRequired: defaultValues?.bookingRequired ?? false,
      status: defaultValues?.status ?? "DRAFT",
      coverImageUrl: defaultValues?.coverImageUrl ?? "",
      coverImagePublicId: defaultValues?.coverImagePublicId ?? "",
      coverImageAlt: defaultValues?.coverImageAlt ?? "",
      photos: defaultValues?.photos ?? [],
      videos: defaultValues?.videos ?? [],
    },
  });

  const {
    fields: artistFields,
    append: appendArtist,
    remove: removeArtist,
    move: moveArtist,
  } = useFieldArray({
    control,
    name: "artists",
  });

  const {
    fields: photoFields,
    append: appendPhoto,
    remove: removePhoto,
    move: movePhoto,
  } = useFieldArray({
    control,
    name: "photos",
  });

  const {
    fields: videoFields,
    append: appendVideo,
    remove: removeVideo,
    move: moveVideo,
  } = useFieldArray({
    control,
    name: "videos",
  });

  const watchedDescription = useWatch({ control, name: "description" }) ?? "";
  const watchedSlug = useWatch({ control, name: "slug" }) ?? "";
  const watchedSlugManual = useWatch({ control, name: "slugManuallyEdited" });
  const watchedStartDate = useWatch({ control, name: "startDate" }) ?? "";
  const watchedStatus = useWatch({ control, name: "status" });
  const watchedCoverImageUrl =
    useWatch({ control, name: "coverImageUrl" }) ?? "";
  const watchedCoverImageAlt =
    useWatch({ control, name: "coverImageAlt" }) ?? "";
  const watchedArtists = useWatch({ control, name: "artists" }) ?? [];
  const watchedVideos = useWatch({ control, name: "videos" }) ?? [];

  const artistOptionById = useMemo(
    () => new Map(artistOptions.map((option) => [option.id, option])),
    [artistOptions],
  );

  const videosUploading = Object.values(videoUploadingMap).some(Boolean);
  const artistPhotosUploading = Object.values(artistPhotoUploadingMap).some(
    Boolean,
  );
  const isUploadingAny =
    coverUploading ||
    photosUploading ||
    videosUploading ||
    artistPhotosUploading;

  const titleRegistration = register("title");
  const slugRegistration = register("slug");

  const startDatePlacement = useMemo<"upcoming" | "past" | null>(() => {
    if (!watchedStartDate || !parseCalendarDateToUtcDate(watchedStartDate)) {
      return null;
    }
    return watchedStartDate >= berlinTodayStr ? "upcoming" : "past";
  }, [watchedStartDate, berlinTodayStr]);

  const pageLinkPreview = `${SITE_URL_PREFIX ? SITE_URL_PREFIX : ""}/events/${
    watchedSlug.trim() || "<page-link>"
  }`;

  async function onSubmit(values: EventFormValues) {
    try {
      const result =
        mode === "create"
          ? await createEventAction(values)
          : await updateEventAction(eventId!, values);

      if (result.success) {
        const flag = mode === "create" ? "created" : "updated";
        router.push(`/admin/events?saved=${flag}`);
        router.refresh();
        return;
      }

      let hasFieldErrors = false;
      if (result.fieldErrors) {
        for (const [field, message] of Object.entries(result.fieldErrors)) {
          if (message) {
            hasFieldErrors = true;
            setError(field as keyof EventFormValues, {
              type: "server",
              message,
            });
          }
        }
      }

      if (!hasFieldErrors) {
        showAdminErrorToast(result.error, "admin-event-save-error");
      }
    } catch {
      showAdminErrorToast(
        "Something went wrong while saving. Please try again.",
        "admin-event-save-error",
      );
    }
  }

  function handleRegenerateSlug() {
    const currentTitle = getValues("title");
    const generated = slugifyEventTitle(currentTitle);
    setValue("slug", generated, { shouldValidate: true, shouldDirty: true });
    setValue("slugManuallyEdited", false);
  }

  function handleCoverUploaded(images: UploadedCloudinaryImage[]) {
    const first = images[0];
    if (!first) return;
    // Update both fields before validating so superRefine never sees a half-updated pair.
    setValue("coverImageUrl", first.secure_url, {
      shouldDirty: true,
      shouldValidate: false,
    });
    setValue("coverImagePublicId", first.public_id, {
      shouldDirty: true,
      shouldValidate: false,
    });
    clearErrors(["coverImageUrl", "coverImagePublicId"]);
    void trigger(["coverImageUrl", "coverImagePublicId"]);
  }

  function handleRemoveCoverImage() {
    setValue("coverImageUrl", "", {
      shouldDirty: true,
      shouldValidate: false,
    });
    setValue("coverImagePublicId", "", {
      shouldDirty: true,
      shouldValidate: false,
    });
    setValue("coverImageAlt", "", {
      shouldDirty: true,
      shouldValidate: false,
    });
    clearErrors(["coverImageUrl", "coverImagePublicId", "coverImageAlt"]);
  }

  function handlePhotosUploaded(images: UploadedCloudinaryImage[]) {
    const remaining = Math.max(0, MAX_EVENT_PHOTOS - photoFields.length);
    for (const img of images.slice(0, remaining)) {
      appendPhoto(
        {
          url: img.secure_url,
          publicId: img.public_id,
          altText: "",
          caption: "",
        },
        { shouldFocus: false },
      );
    }
    clearErrors("photos");
  }

  function handleVideoThumbnailUploaded(
    index: number,
    images: UploadedCloudinaryImage[],
  ) {
    const first = images[0];
    if (!first) return;
    setValue(`videos.${index}.thumbnailUrl`, first.secure_url, {
      shouldDirty: true,
      shouldValidate: false,
    });
    setValue(`videos.${index}.thumbnailPublicId`, first.public_id, {
      shouldDirty: true,
      shouldValidate: false,
    });
    clearErrors([
      `videos.${index}.thumbnailUrl`,
      `videos.${index}.thumbnailPublicId`,
    ]);
    void trigger([
      `videos.${index}.thumbnailUrl`,
      `videos.${index}.thumbnailPublicId`,
    ]);
  }

  function handleRemoveVideoThumbnail(index: number) {
    setValue(`videos.${index}.thumbnailUrl`, "", {
      shouldDirty: true,
      shouldValidate: false,
    });
    setValue(`videos.${index}.thumbnailPublicId`, "", {
      shouldDirty: true,
      shouldValidate: false,
    });
    clearErrors([
      `videos.${index}.thumbnailUrl`,
      `videos.${index}.thumbnailPublicId`,
    ]);
  }

  function handleArtistRolePhotoUploaded(
    index: number,
    images: UploadedCloudinaryImage[],
  ) {
    const first = images[0];
    if (!first) return;
    setValue(`artists.${index}.rolePhotoUrl`, first.secure_url, {
      shouldDirty: true,
      shouldValidate: false,
    });
    setValue(`artists.${index}.rolePhotoPublicId`, first.public_id, {
      shouldDirty: true,
      shouldValidate: false,
    });
    clearErrors([
      `artists.${index}.rolePhotoUrl`,
      `artists.${index}.rolePhotoPublicId`,
    ]);
    void trigger([
      `artists.${index}.rolePhotoUrl`,
      `artists.${index}.rolePhotoPublicId`,
    ]);
  }

  function handleRemoveArtistRolePhoto(index: number) {
    setValue(`artists.${index}.rolePhotoUrl`, "", {
      shouldDirty: true,
      shouldValidate: false,
    });
    setValue(`artists.${index}.rolePhotoPublicId`, "", {
      shouldDirty: true,
      shouldValidate: false,
    });
    setValue(`artists.${index}.rolePhotoAlt`, "", {
      shouldDirty: true,
      shouldValidate: false,
    });
    clearErrors([
      `artists.${index}.rolePhotoUrl`,
      `artists.${index}.rolePhotoPublicId`,
      `artists.${index}.rolePhotoAlt`,
    ]);
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm space-y-8"
    >
      {/* Core details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <label htmlFor="event-title" className={labelClass}>
            Event name <span className="text-crimson">*</span>
          </label>
          <input
            id="event-title"
            type="text"
            placeholder="e.g. Diwali Yakshagana — Bonn"
            aria-invalid={errors.title ? true : undefined}
            aria-describedby={errors.title ? "event-title-error" : undefined}
            className={inputClass}
            {...titleRegistration}
            onChange={(e) => {
              titleRegistration.onChange(e);
              if (!getValues("slugManuallyEdited")) {
                setValue("slug", slugifyEventTitle(e.target.value), {
                  shouldDirty: true,
                });
              }
            }}
          />
          {errors.title && (
            <p id="event-title-error" className={errorClass}>
              {errors.title.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="event-yakshagana-title" className={labelClass}>
            Yakshagana title
          </label>
          <input
            id="event-yakshagana-title"
            type="text"
            placeholder="e.g. Vali Vadhe, Bhishma Vijaya"
            aria-invalid={errors.yakshaganaTitle ? true : undefined}
            aria-describedby="event-yakshagana-title-hint"
            className={inputClass}
            {...register("yakshaganaTitle")}
          />
          <p id="event-yakshagana-title-hint" className={helperClass}>
            Name of the Yakshagana play, if there is one
          </p>
          {errors.yakshaganaTitle && (
            <p className={errorClass}>{errors.yakshaganaTitle.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="event-organised-by" className={labelClass}>
            Organised by
          </label>
          <input
            id="event-organised-by"
            type="text"
            placeholder="e.g. Denmark Kannada Koota"
            aria-invalid={errors.organisedBy ? true : undefined}
            className={inputClass}
            {...register("organisedBy")}
          />
          {errors.organisedBy && (
            <p className={errorClass}>{errors.organisedBy.message}</p>
          )}
        </div>

        <div className="md:col-span-2">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label htmlFor="event-slug" className="eyebrow text-ink-soft">
              Page link <span className="text-crimson">*</span>
            </label>
            {watchedSlugManual && (
              <button
                type="button"
                onClick={handleRegenerateSlug}
                className="inline-flex items-center gap-1 text-xs text-ink-soft hover:text-forest-deep transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Generate from event name
              </button>
            )}
          </div>
          <input
            id="event-slug"
            type="text"
            placeholder="diwali-yakshagana-bonn"
            aria-invalid={errors.slug ? true : undefined}
            aria-describedby={
              errors.slug ? "event-slug-error" : "event-slug-hint"
            }
            className={`${inputClass} font-mono`}
            {...slugRegistration}
            onChange={(e) => {
              slugRegistration.onChange(e);
              setValue("slugManuallyEdited", true);
            }}
          />
          <p id="event-slug-hint" className={helperClass}>
            Preview:{" "}
            <span className="font-mono text-foreground">{pageLinkPreview}</span>
          </p>
          {errors.slug && (
            <p id="event-slug-error" className={errorClass}>
              {errors.slug.message}
            </p>
          )}
        </div>

        <div className="md:col-span-2">
          <div className="flex items-baseline justify-between gap-2 mb-1.5">
            <label htmlFor="event-description" className="eyebrow text-ink-soft">
              Description <span className="text-crimson">*</span>
            </label>
            <span
              className={`font-mono text-xs tabular-nums ${
                watchedDescription.length > 5000
                  ? "text-crimson"
                  : "text-ink-soft"
              }`}
            >
              {watchedDescription.length} / 5000
            </span>
          </div>
          <textarea
            id="event-description"
            rows={5}
            maxLength={5000}
            placeholder="Describe the performance, prasanga, programme, or workshop details…"
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={
              errors.description ? "event-description-error" : undefined
            }
            className={`${inputClass} resize-y`}
            {...register("description")}
          />
          {errors.description && (
            <p id="event-description-error" className={errorClass}>
              {errors.description.message}
            </p>
          )}
        </div>

        {/* Event Type */}
        <div>
          <label htmlFor="event-type" className={labelClass}>
            Event type <span className="text-crimson">*</span>
          </label>
          <Controller
            control={control}
            name="eventType"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(value) => {
                  if (value) field.onChange(value);
                }}
              >
                <SelectTrigger
                  id="event-type"
                  className="w-full h-10 bg-background px-3.5 text-sm"
                  aria-invalid={errors.eventType ? true : undefined}
                >
                  <SelectValue>
                    {EVENT_TYPE_LABELS[field.value]}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {EVENT_TYPE_VALUES.map((typeValue) => (
                    <SelectItem key={typeValue} value={typeValue}>
                      {EVENT_TYPE_LABELS[typeValue]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.eventType && (
            <p className={errorClass}>{errors.eventType.message}</p>
          )}
        </div>

        {/* Status */}
        <div>
          <label htmlFor="event-status" className={labelClass}>
            Status <span className="text-crimson">*</span>
          </label>
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(value) => {
                  if (value) field.onChange(value);
                }}
              >
                <SelectTrigger
                  id="event-status"
                  className="w-full h-10 bg-background px-3.5 text-sm"
                  aria-invalid={errors.status ? true : undefined}
                >
                  <SelectValue>{POST_STATUS_LABELS[field.value]}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {POST_STATUS_VALUES.map((statusValue) => (
                    <SelectItem key={statusValue} value={statusValue}>
                      {POST_STATUS_LABELS[statusValue]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <p className={helperClass}>
            Only Published events appear on the website
          </p>
          {errors.status && (
            <p className={errorClass}>{errors.status.message}</p>
          )}
        </div>
      </div>

      {/* Event date & time */}
      <div className="border-t border-border pt-6">
        <h3 className="font-serif text-xl text-forest-deep mb-4">
          Event date &amp; time
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="event-start-date" className={labelClass}>
              Date <span className="text-crimson">*</span>
            </label>
            <input
              id="event-start-date"
              type="date"
              required
              aria-invalid={errors.startDate ? true : undefined}
              aria-describedby={
                errors.startDate ? "event-start-date-error" : undefined
              }
              className={inputClass}
              {...register("startDate")}
            />
            {errors.startDate && (
              <p id="event-start-date-error" className={errorClass}>
                {errors.startDate.message}
              </p>
            )}
            {startDatePlacement && (
              <div className="mt-2">
                <span
                  role="status"
                  className={cn(
                    "inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium",
                    startDatePlacement === "upcoming"
                      ? "border-forest-deep/20 bg-forest-deep/10 text-forest-deep"
                      : "border-border bg-muted text-ink-soft",
                  )}
                >
                  {startDatePlacement === "upcoming"
                    ? "Will appear under Upcoming"
                    : "Will appear under Past"}
                </span>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="event-time-text" className={labelClass}>
              Time (optional)
            </label>
            <input
              id="event-time-text"
              type="text"
              maxLength={MAX_EVENT_TIME_TEXT_LENGTH}
              placeholder='e.g. from 14:00 or Doors 17:30, show 18:00'
              aria-invalid={errors.timeText ? true : undefined}
              aria-describedby={
                errors.timeText
                  ? "event-time-text-error"
                  : "event-time-text-hint"
              }
              className={inputClass}
              {...register("timeText")}
            />
            <p id="event-time-text-hint" className={helperClass}>
              Free text shown as written, for example &ldquo;from 14:00&rdquo;
              or &ldquo;Doors 17:30, show 18:00&rdquo;.
            </p>
            {errors.timeText && (
              <p id="event-time-text-error" className={errorClass}>
                {errors.timeText.message}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Artists (performing, or who performed) */}
      <div className="border-t border-border pt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
          <h3 className="font-serif text-xl text-forest-deep">
            Artists (performing, or who performed)
          </h3>
          <span className="font-mono text-xs tabular-nums text-ink-soft">
            {artistFields.length} / {MAX_EVENT_ARTISTS}
          </span>
        </div>
        <p className="text-xs text-ink-soft mb-4">
          Pick an existing ensemble artist or type a guest name, set their role
          in this event, and optionally upload a photo of them in that role.
          Order is the display order.
        </p>

        <datalist id="event-artist-role-suggestions">
          {EVENT_ARTIST_ROLE_SUGGESTIONS.map((suggestion) => (
            <option key={suggestion} value={suggestion} />
          ))}
        </datalist>

        {artistFields.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-background/60 px-4 py-5 text-sm text-ink-soft">
            No artists listed yet.
          </div>
        ) : (
          <div className="space-y-4">
            {artistFields.map((field, index) => {
              const currentArtist = watchedArtists[index];
              const selectedArtistId = currentArtist?.artistId?.trim() || "";
              const linkedOption = selectedArtistId
                ? artistOptionById.get(selectedArtistId)
                : undefined;
              const rolePhotoUrl = currentArtist?.rolePhotoUrl ?? "";
              const isRowUploading = Boolean(artistPhotoUploadingMap[field.id]);
              const nameError = errors.artists?.[index]?.name;
              const roleError = errors.artists?.[index]?.role;
              const rolePhotoError =
                errors.artists?.[index]?.rolePhotoUrl ||
                errors.artists?.[index]?.rolePhotoPublicId;

              return (
                <div
                  key={field.id}
                  className="rounded-xl border border-border bg-background/60 p-4 space-y-4"
                >
                  <input
                    type="hidden"
                    {...register(`artists.${index}.artistId`)}
                  />
                  <input
                    type="hidden"
                    {...register(`artists.${index}.rolePhotoUrl`)}
                  />
                  <input
                    type="hidden"
                    {...register(`artists.${index}.rolePhotoPublicId`)}
                  />
                  <input
                    type="hidden"
                    {...register(`artists.${index}.rolePhotoAlt`)}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-forest-deep/10 border border-forest-deep/20 px-2.5 py-0.5 font-mono text-xs font-medium text-forest-deep tabular-nums">
                      #{index + 1}
                    </span>

                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={index === 0 || isSubmitting}
                        onClick={() => moveArtist(index, index - 1)}
                        aria-label={`Move artist ${index + 1} up`}
                        title="Move up"
                      >
                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={
                          index === artistFields.length - 1 || isSubmitting
                        }
                        onClick={() => moveArtist(index, index + 1)}
                        aria-label={`Move artist ${index + 1} down`}
                        title="Move down"
                      >
                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={isSubmitting || isRowUploading}
                        onClick={() => {
                          setArtistPhotoUploadingMap((prev) => {
                            const next = { ...prev };
                            delete next[field.id];
                            return next;
                          });
                          removeArtist(index);
                        }}
                        aria-label={`Remove artist ${index + 1}`}
                        title="Remove artist"
                        className="text-crimson border-crimson/70 hover:bg-crimson/10 hover:text-crimson focus-visible:ring-crimson"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
                    {artistOptions.length > 0 && (
                      <div className="sm:col-span-2">
                        <label
                          htmlFor={`event-artist-select-${index}`}
                          className={labelClass}
                        >
                          Ensemble artist
                        </label>
                        <Select
                          value={
                            linkedOption
                              ? linkedOption.id
                              : GUEST_ARTIST_VALUE
                          }
                          disabled={isSubmitting}
                          onValueChange={(value) => {
                            if (!value || value === GUEST_ARTIST_VALUE) {
                              setValue(`artists.${index}.artistId`, "", {
                                shouldDirty: true,
                              });
                              return;
                            }
                            const chosen = artistOptionById.get(value);
                            if (!chosen) return;
                            setValue(`artists.${index}.artistId`, chosen.id, {
                              shouldDirty: true,
                            });
                            setValue(`artists.${index}.name`, chosen.name, {
                              shouldDirty: true,
                              shouldValidate: true,
                            });
                            clearErrors(`artists.${index}.name`);
                          }}
                        >
                          <SelectTrigger
                            id={`event-artist-select-${index}`}
                            className="w-full h-10 bg-background px-3.5 text-sm"
                          >
                            <SelectValue>
                              {linkedOption
                                ? `${linkedOption.name} (${linkedOption.mainRole})`
                                : "Guest / custom name"}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={GUEST_ARTIST_VALUE}>
                              Guest / custom name
                            </SelectItem>
                            {artistOptions.map((option) => (
                              <SelectItem key={option.id} value={option.id}>
                                {option.name} ({option.mainRole})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor={`event-artist-name-${index}`}
                        className={labelClass}
                      >
                        {linkedOption ? "Name (linked)" : "Guest name"}{" "}
                        <span className="text-crimson">*</span>
                      </label>
                      <input
                        id={`event-artist-name-${index}`}
                        type="text"
                        maxLength={MAX_EVENT_ARTIST_NAME_LENGTH}
                        readOnly={Boolean(linkedOption)}
                        placeholder="Artist name"
                        aria-invalid={nameError ? true : undefined}
                        className={cn(
                          inputClass,
                          linkedOption && "bg-muted/50 text-ink-soft",
                        )}
                        {...register(`artists.${index}.name`)}
                      />
                      {nameError && (
                        <p className={errorClass}>{nameError.message}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor={`event-artist-role-${index}`}
                        className={labelClass}
                      >
                        Role in this event
                      </label>
                      <input
                        id={`event-artist-role-${index}`}
                        type="text"
                        maxLength={MAX_EVENT_ARTIST_ROLE_LENGTH}
                        list="event-artist-role-suggestions"
                        placeholder="e.g. Krishna, Bhagavatha, Chende"
                        aria-invalid={roleError ? true : undefined}
                        className={inputClass}
                        {...register(`artists.${index}.role`)}
                      />
                      {roleError && (
                        <p className={errorClass}>{roleError.message}</p>
                      )}
                    </div>
                  </div>

                  {/* Optional role photo */}
                  <div className="border-t border-border/70 pt-3.5 space-y-2.5">
                    <span className={labelClass}>
                      Photo in this role (optional)
                    </span>

                    {!rolePhotoUrl ? (
                      <ImageUploader
                        compact
                        multiple={false}
                        maxFiles={1}
                        disabled={isSubmitting}
                        buttonLabel="Upload role photo"
                        ariaLabel={`Upload role photo for artist ${index + 1}`}
                        onUploadComplete={(imgs) =>
                          handleArtistRolePhotoUploaded(index, imgs)
                        }
                        onUploadingChange={(busy) =>
                          setArtistPhotoUploadingMap((prev) => ({
                            ...prev,
                            [field.id]: busy,
                          }))
                        }
                      />
                    ) : (
                      <div className="flex flex-wrap items-center gap-3.5">
                        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                          <CloudinaryImage
                            src={rolePhotoUrl}
                            alt={
                              currentArtist?.name
                                ? `${currentArtist.name}${currentArtist.role ? `, ${currentArtist.role}` : ""}`
                                : `Artist ${index + 1} role photo`
                            }
                            fill
                            sizes="80px"
                            className="object-cover"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <ImageUploader
                            compact
                            multiple={false}
                            maxFiles={1}
                            disabled={isSubmitting}
                            buttonLabel="Replace role photo"
                            ariaLabel={`Replace role photo for artist ${index + 1}`}
                            onUploadComplete={(imgs) =>
                              handleArtistRolePhotoUploaded(index, imgs)
                            }
                            onUploadingChange={(busy) =>
                              setArtistPhotoUploadingMap((prev) => ({
                                ...prev,
                                [field.id]: busy,
                              }))
                            }
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isSubmitting || isRowUploading}
                            onClick={() => handleRemoveArtistRolePhoto(index)}
                            className="min-h-10 sm:min-h-8 text-crimson border-crimson/70 hover:bg-crimson/10 hover:text-crimson focus-visible:ring-crimson"
                          >
                            <Trash2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Remove
                          </Button>
                        </div>
                      </div>
                    )}

                    {rolePhotoError && (
                      <p className={errorClass}>{rolePhotoError.message}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={artistFields.length >= MAX_EVENT_ARTISTS}
            onClick={() =>
              appendArtist({
                artistId: "",
                name: "",
                role: "",
                rolePhotoUrl: "",
                rolePhotoPublicId: "",
                rolePhotoAlt: "",
              })
            }
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add artist
          </Button>
          {artistFields.length >= MAX_EVENT_ARTISTS && (
            <span className="text-xs text-ink-soft">
              Maximum of {MAX_EVENT_ARTISTS} artists reached
            </span>
          )}
        </div>

        {(errors.artists?.message || errors.artists?.root?.message) && (
          <p className={errorClass}>
            {errors.artists?.message || errors.artists?.root?.message}
          </p>
        )}
      </div>

      {/* Location */}
      <div className="border-t border-border pt-6">
        <h3 className="font-serif text-xl text-forest-deep mb-4">Location</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="event-venue" className={labelClass}>
              Venue name
            </label>
            <input
              id="event-venue"
              type="text"
              placeholder="e.g. Kulturzentrum Bonn"
              className={inputClass}
              {...register("venueName")}
            />
            {errors.venueName && (
              <p className={errorClass}>{errors.venueName.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="event-address" className={labelClass}>
              Address
            </label>
            <input
              id="event-address"
              type="text"
              placeholder="Street and house number"
              className={inputClass}
              {...register("address")}
            />
            {errors.address && (
              <p className={errorClass}>{errors.address.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="event-city" className={labelClass}>
              City
            </label>
            <input
              id="event-city"
              type="text"
              placeholder="e.g. Bonn, Munich, Berlin"
              className={inputClass}
              {...register("city")}
            />
            {errors.city && (
              <p className={errorClass}>{errors.city.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="event-country" className={labelClass}>
              Country <span className="text-crimson">*</span>
            </label>
            <input
              id="event-country"
              type="text"
              placeholder="Germany"
              className={inputClass}
              {...register("country")}
            />
            {errors.country && (
              <p className={errorClass}>{errors.country.message}</p>
            )}
          </div>
        </div>
      </div>

      {/* Booking & reservations */}
      <div className="border-t border-border pt-6 space-y-6">
        <div>
          <label htmlFor="event-reservation-url" className={labelClass}>
            Reserve seats link
          </label>
          <input
            id="event-reservation-url"
            type="url"
            maxLength={MAX_EVENT_RESERVATION_URL_LENGTH}
            placeholder="https://example.com/tickets"
            aria-invalid={errors.reservationUrl ? true : undefined}
            aria-describedby={
              errors.reservationUrl
                ? "event-reservation-url-error"
                : "event-reservation-url-hint"
            }
            className={inputClass}
            {...register("reservationUrl")}
          />
          <p id="event-reservation-url-hint" className={helperClass}>
            Where visitors can reserve seats, for example a ticket page
          </p>
          {errors.reservationUrl && (
            <p id="event-reservation-url-error" className={errorClass}>
              {errors.reservationUrl.message}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <label
              htmlFor="event-booking-required"
              className="text-sm font-medium text-foreground block"
            >
              Booking required
            </label>
            <p className="text-xs text-ink-soft mt-0.5">
              Indicate whether attendees need to reserve seats or register in
              advance.
            </p>
          </div>
          <Controller
            control={control}
            name="bookingRequired"
            render={({ field }) => (
              <Switch
                id="event-booking-required"
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(checked)}
              />
            )}
          />
        </div>
      </div>

      {/* Cover image */}
      <div className="border-t border-border pt-6 space-y-4">
        <div>
          <h3 className="font-serif text-xl text-forest-deep">
            Cover image{" "}
            {watchedStatus === "PUBLISHED" && (
              <span className="text-crimson" aria-hidden="true">
                *
              </span>
            )}
          </h3>
          <p className="text-xs text-ink-soft mt-1">
            A cover image is required to save an event as Published. Draft and
            Archived events may be saved without one.
          </p>
        </div>

        <input type="hidden" {...register("coverImageUrl")} />
        <input type="hidden" {...register("coverImagePublicId")} />

        {!watchedCoverImageUrl ? (
          <ImageUploader
            multiple={false}
            maxFiles={1}
            disabled={isSubmitting}
            buttonLabel="Upload cover image"
            ariaLabel="Upload cover image"
            onUploadComplete={handleCoverUploaded}
            onUploadingChange={setCoverUploading}
          />
        ) : (
          <div className="space-y-4">
            <div className="relative aspect-16/10 w-full max-w-md overflow-hidden rounded-xl border border-border bg-muted">
              <CloudinaryImage
                src={watchedCoverImageUrl}
                alt={watchedCoverImageAlt || "Event cover image preview"}
                fill
                sizes="(max-width: 640px) 100vw, 448px"
                className="object-cover"
              />
            </div>

            <div className="flex flex-wrap items-start gap-2.5">
              <ImageUploader
                compact
                multiple={false}
                maxFiles={1}
                disabled={isSubmitting}
                buttonLabel="Replace image"
                ariaLabel="Replace cover image"
                onUploadComplete={handleCoverUploaded}
                onUploadingChange={setCoverUploading}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSubmitting || coverUploading}
                onClick={handleRemoveCoverImage}
                className="min-h-10 sm:min-h-8 text-crimson border-crimson/70 hover:bg-crimson/10 hover:text-crimson focus-visible:ring-crimson"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </Button>
            </div>

            <div>
              <label htmlFor="event-cover-alt" className={labelClass}>
                Cover image alt text (optional)
              </label>
              <input
                id="event-cover-alt"
                type="text"
                maxLength={MAX_IMAGE_ALT_LENGTH}
                placeholder="Optional — defaults to the event name"
                aria-invalid={errors.coverImageAlt ? true : undefined}
                aria-describedby={
                  errors.coverImageAlt
                    ? "event-cover-alt-error"
                    : "event-cover-alt-hint"
                }
                className={inputClass}
                {...register("coverImageAlt")}
              />
              <p id="event-cover-alt-hint" className={helperClass}>
                Optional for accessibility. Leave blank to generate a default
                from the event name.
              </p>
              {errors.coverImageAlt && (
                <p id="event-cover-alt-error" className={errorClass}>
                  {errors.coverImageAlt.message}
                </p>
              )}
            </div>
          </div>
        )}

        {errors.coverImageUrl && (
          <p id="event-cover-url-error" className={errorClass}>
            {errors.coverImageUrl.message}
          </p>
        )}
      </div>

      {/* Event photos */}
      <div className="border-t border-border pt-6 space-y-4">
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-serif text-xl text-forest-deep">Event photos</h3>
            <span className="font-mono text-xs tabular-nums text-ink-soft">
              {photoFields.length} / {MAX_EVENT_PHOTOS}
            </span>
          </div>
          <p className="text-xs text-ink-soft mt-1">
            Add up to {MAX_EVENT_PHOTOS} photos for the event page gallery.
            Captions and alt text are optional (when left blank, alt text
            defaults to the caption or event name). Order is the display order.
          </p>
        </div>

        <ImageUploader
          multiple
          maxFiles={MAX_EVENT_PHOTOS - photoFields.length}
          disabled={isSubmitting || photoFields.length >= MAX_EVENT_PHOTOS}
          buttonLabel={
            photoFields.length >= MAX_EVENT_PHOTOS
              ? `Maximum of ${MAX_EVENT_PHOTOS} photos reached`
              : "Upload event photos"
          }
          ariaLabel="Upload event photos"
          onUploadComplete={handlePhotosUploaded}
          onUploadingChange={setPhotosUploading}
        />

        {photoFields.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-background/60 px-4 py-5 text-sm text-ink-soft">
            No event photos added yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {photoFields.map((field, index) => {
              const altError = errors.photos?.[index]?.altText;
              const captionError = errors.photos?.[index]?.caption;
              return (
                <div
                  key={field.id}
                  className="rounded-xl border border-border bg-background/60 p-3.5 space-y-3"
                >
                  <input
                    type="hidden"
                    {...register(`photos.${index}.id`)}
                  />
                  <input
                    type="hidden"
                    {...register(`photos.${index}.url`)}
                  />
                  <input
                    type="hidden"
                    {...register(`photos.${index}.publicId`)}
                  />

                  <div className="relative aspect-4/3 w-full overflow-hidden rounded-lg border border-border bg-muted">
                    <CloudinaryImage
                      src={field.url}
                      alt={field.altText || `Event photo ${index + 1}`}
                      fill
                      sizes="(max-width: 640px) 100vw, 320px"
                      className="object-cover"
                    />
                    <span className="absolute top-2 left-2 rounded-full bg-forest-deep/85 px-2.5 py-0.5 font-mono text-[11px] text-cream">
                      #{index + 1}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={index === 0 || isSubmitting}
                        onClick={() => movePhoto(index, index - 1)}
                        aria-label={`Move photo ${index + 1} up`}
                        title="Move up"
                      >
                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={
                          index === photoFields.length - 1 || isSubmitting
                        }
                        onClick={() => movePhoto(index, index + 1)}
                        aria-label={`Move photo ${index + 1} down`}
                        title="Move down"
                      >
                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      disabled={isSubmitting}
                      onClick={() => removePhoto(index)}
                      aria-label={`Remove photo ${index + 1}`}
                      title="Remove photo"
                      className="text-crimson border-crimson/70 hover:bg-crimson/10 hover:text-crimson focus-visible:ring-crimson"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor={`event-photo-alt-${index}`}
                        className={labelClass}
                      >
                        Alt text (optional)
                      </label>
                      <input
                        id={`event-photo-alt-${index}`}
                        type="text"
                        maxLength={MAX_IMAGE_ALT_LENGTH}
                        placeholder="Optional — defaults to caption or event name"
                        aria-invalid={altError ? true : undefined}
                        className={inputClass}
                        {...register(`photos.${index}.altText`)}
                      />
                      {altError && (
                        <p className={errorClass}>{altError.message}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor={`event-photo-caption-${index}`}
                        className={labelClass}
                      >
                        Caption (optional)
                      </label>
                      <input
                        id={`event-photo-caption-${index}`}
                        type="text"
                        maxLength={MAX_IMAGE_CAPTION_LENGTH}
                        placeholder="Short caption shown in the lightbox"
                        aria-invalid={captionError ? true : undefined}
                        className={inputClass}
                        {...register(`photos.${index}.caption`)}
                      />
                      {captionError && (
                        <p className={errorClass}>{captionError.message}</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {(errors.photos?.message || errors.photos?.root?.message) && (
          <p className={errorClass}>
            {errors.photos?.message || errors.photos?.root?.message}
          </p>
        )}
      </div>

      {/* Event videos */}
      <div className="border-t border-border pt-6 space-y-4">
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-serif text-xl text-forest-deep">
              Event videos
            </h3>
            <span className="font-mono text-xs tabular-nums text-ink-soft">
              {videoFields.length} / {MAX_EVENT_VIDEOS}
            </span>
          </div>
          <p className="text-xs text-ink-soft mt-1">
            Add YouTube or Instagram video links with an uploaded thumbnail
            image. Clicking a video on the event page opens the link in a new
            tab. Order is the display order.
          </p>
        </div>

        {videoFields.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-background/60 px-4 py-5 text-sm text-ink-soft">
            No event videos added yet.
          </div>
        ) : (
          <div className="space-y-4">
            {videoFields.map((field, index) => {
              const currentVideo = watchedVideos[index];
              const thumbnailUrl = currentVideo?.thumbnailUrl ?? "";
              const currentUrl = currentVideo?.url ?? "";
              const parsedVideo = parseEventVideoUrl(currentUrl);
              const urlError = errors.videos?.[index]?.url;
              const thumbError =
                errors.videos?.[index]?.thumbnailUrl ||
                errors.videos?.[index]?.thumbnailPublicId;
              const titleError = errors.videos?.[index]?.title;
              const altError = errors.videos?.[index]?.altText;
              const isRowUploading = Boolean(videoUploadingMap[field.id]);

              return (
                <div
                  key={field.id}
                  className="rounded-xl border border-border bg-background/60 p-4 space-y-4"
                >
                  <input type="hidden" {...register(`videos.${index}.id`)} />
                  <input
                    type="hidden"
                    {...register(`videos.${index}.thumbnailUrl`)}
                  />
                  <input
                    type="hidden"
                    {...register(`videos.${index}.thumbnailPublicId`)}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-forest-deep/10 border border-forest-deep/20 px-2.5 py-0.5 font-mono text-xs font-medium text-forest-deep tabular-nums">
                        #{index + 1}
                      </span>
                      {parsedVideo && (
                        <span className="inline-flex items-center rounded-full border border-saffron/40 bg-saffron/20 px-2.5 py-0.5 text-xs font-medium text-forest-deep">
                          {EVENT_VIDEO_PROVIDER_LABELS[parsedVideo.provider]}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={index === 0 || isSubmitting}
                        onClick={() => moveVideo(index, index - 1)}
                        aria-label={`Move video ${index + 1} up`}
                        title="Move up"
                      >
                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={
                          index === videoFields.length - 1 || isSubmitting
                        }
                        onClick={() => moveVideo(index, index + 1)}
                        aria-label={`Move video ${index + 1} down`}
                        title="Move down"
                      >
                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={isSubmitting || isRowUploading}
                        onClick={() => {
                          setVideoUploadingMap((prev) => {
                            const next = { ...prev };
                            delete next[field.id];
                            return next;
                          });
                          removeVideo(index);
                        }}
                        aria-label={`Remove video ${index + 1}`}
                        title="Remove video"
                        className="text-crimson border-crimson/70 hover:bg-crimson/10 hover:text-crimson focus-visible:ring-crimson"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                    <div className="space-y-3">
                      <div>
                        <label
                          htmlFor={`event-video-url-${index}`}
                          className={labelClass}
                        >
                          YouTube or Instagram link{" "}
                          <span className="text-crimson">*</span>
                        </label>
                        <input
                          id={`event-video-url-${index}`}
                          type="url"
                          maxLength={MAX_EVENT_VIDEO_URL_LENGTH}
                          placeholder="https://www.youtube.com/watch?v=... or https://www.instagram.com/reel/..."
                          aria-invalid={urlError ? true : undefined}
                          className={inputClass}
                          {...register(`videos.${index}.url`)}
                        />
                        {urlError && (
                          <p className={errorClass}>{urlError.message}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor={`event-video-title-${index}`}
                          className={labelClass}
                        >
                          Title / caption (optional)
                        </label>
                        <input
                          id={`event-video-title-${index}`}
                          type="text"
                          maxLength={MAX_IMAGE_CAPTION_LENGTH}
                          placeholder="e.g. Highlights from the evening"
                          aria-invalid={titleError ? true : undefined}
                          className={inputClass}
                          {...register(`videos.${index}.title`)}
                        />
                        {titleError && (
                          <p className={errorClass}>{titleError.message}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor={`event-video-alt-${index}`}
                          className={labelClass}
                        >
                          Thumbnail alt text (optional)
                        </label>
                        <input
                          id={`event-video-alt-${index}`}
                          type="text"
                          maxLength={MAX_IMAGE_ALT_LENGTH}
                          placeholder="Describe the thumbnail for screen readers"
                          aria-invalid={altError ? true : undefined}
                          className={inputClass}
                          {...register(`videos.${index}.altText`)}
                        />
                        {altError && (
                          <p className={errorClass}>{altError.message}</p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <span className={labelClass}>
                        Thumbnail image <span className="text-crimson">*</span>
                      </span>

                      {!thumbnailUrl ? (
                        <ImageUploader
                          multiple={false}
                          maxFiles={1}
                          disabled={isSubmitting}
                          buttonLabel="Upload thumbnail"
                          ariaLabel={`Upload thumbnail for video ${index + 1}`}
                          onUploadComplete={(imgs) =>
                            handleVideoThumbnailUploaded(index, imgs)
                          }
                          onUploadingChange={(busy) =>
                            setVideoUploadingMap((prev) => ({
                              ...prev,
                              [field.id]: busy,
                            }))
                          }
                        />
                      ) : (
                        <div className="space-y-2.5">
                          <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-border bg-muted">
                            <CloudinaryImage
                              src={thumbnailUrl}
                              alt={
                                currentVideo?.altText ||
                                currentVideo?.title ||
                                `Video ${index + 1} thumbnail`
                              }
                              fill
                              sizes="(max-width: 767px) 100vw, 340px"
                              className="object-cover"
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <ImageUploader
                              compact
                              multiple={false}
                              maxFiles={1}
                              disabled={isSubmitting}
                              buttonLabel="Replace thumbnail"
                              ariaLabel={`Replace thumbnail for video ${index + 1}`}
                              onUploadComplete={(imgs) =>
                                handleVideoThumbnailUploaded(index, imgs)
                              }
                              onUploadingChange={(busy) =>
                                setVideoUploadingMap((prev) => ({
                                  ...prev,
                                  [field.id]: busy,
                                }))
                              }
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isSubmitting || isRowUploading}
                              onClick={() => handleRemoveVideoThumbnail(index)}
                              className="min-h-10 sm:min-h-8 text-crimson border-crimson/70 hover:bg-crimson/10 hover:text-crimson focus-visible:ring-crimson"
                            >
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Remove
                            </Button>
                          </div>
                        </div>
                      )}

                      {thumbError && (
                        <p className={errorClass}>{thumbError.message}</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSubmitting || videoFields.length >= MAX_EVENT_VIDEOS}
            onClick={() =>
              appendVideo({
                url: "",
                thumbnailUrl: "",
                thumbnailPublicId: "",
                title: "",
                altText: "",
              })
            }
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add video
          </Button>
          {videoFields.length >= MAX_EVENT_VIDEOS && (
            <span className="text-xs text-ink-soft">
              Maximum of {MAX_EVENT_VIDEOS} videos reached
            </span>
          )}
        </div>

        {(errors.videos?.message || errors.videos?.root?.message) && (
          <p className={errorClass}>
            {errors.videos?.message || errors.videos?.root?.message}
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="border-t border-border pt-6 flex flex-wrap items-center justify-end gap-3">
        <Button
          asChild
          type="button"
          variant="outline"
          disabled={isSubmitting || isUploadingAny}
        >
          <Link href="/admin/events">Cancel</Link>
        </Button>
        <Button
          type="submit"
          variant="forest"
          disabled={isSubmitting || isUploadingAny}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {mode === "create" ? "Creating…" : "Saving…"}
            </>
          ) : isUploadingAny ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Uploading images…
            </>
          ) : mode === "create" ? (
            "Create event"
          ) : (
            "Save changes"
          )}
        </Button>
      </div>
    </form>
  );
}
