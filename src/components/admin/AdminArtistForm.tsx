"use client";

import {
  createArtistAction,
  updateArtistAction,
} from "@/app/admin/(dashboard)/artists/actions";
import {
  artistFormSchema,
  type ArtistFormValues,
} from "@/app/admin/(dashboard)/artists/schema";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { CloudinaryImage } from "@/components/site/CloudinaryImage";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { showAdminErrorToast } from "@/lib/admin-toast";
import {
  MAX_ARTIST_BIO_LENGTH,
  MAX_ARTIST_NAME_LENGTH,
  MAX_ARTIST_ROLE_LENGTH,
  MAX_ARTIST_SHORT_DESCRIPTION_LENGTH,
  MAX_ARTIST_SLUG_LENGTH,
  slugifyArtistName,
} from "@/lib/artists-utils";
import {
  MAX_IMAGE_ALT_LENGTH,
  type UploadedCloudinaryImage,
} from "@/lib/cloudinary-utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, RotateCcw, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

interface AdminArtistFormProps {
  mode: "create" | "edit";
  artistId?: string;
  defaultValues?: Partial<ArtistFormValues>;
}

const inputClass =
  "w-full rounded-md border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-forest-deep focus:outline-none transition-colors";
const labelClass = "eyebrow text-ink-soft block mb-1.5";
const errorClass = "mt-1.5 text-xs text-crimson";
const helperClass = "mt-1.5 text-xs text-ink-soft";

const SITE_URL_PREFIX = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(
  /\/+$/,
  "",
);

export function AdminArtistForm({
  mode,
  artistId,
  defaultValues,
}: AdminArtistFormProps) {
  const router = useRouter();
  const [photoUploading, setPhotoUploading] = useState(false);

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
  } = useForm<ArtistFormValues>({
    resolver: zodResolver(artistFormSchema),
    defaultValues: {
      name: defaultValues?.name ?? "",
      slug: defaultValues?.slug ?? "",
      slugManuallyEdited: defaultValues?.slugManuallyEdited ?? mode === "edit",
      mainRole: defaultValues?.mainRole ?? "",
      shortDescription: defaultValues?.shortDescription ?? "",
      bio: defaultValues?.bio ?? "",
      featured: defaultValues?.featured ?? false,
      photoUrl: defaultValues?.photoUrl ?? "",
      photoPublicId: defaultValues?.photoPublicId ?? "",
      photoAlt: defaultValues?.photoAlt ?? "",
    },
  });

  const watchedName = useWatch({ control, name: "name" }) ?? "";
  const watchedSlug = useWatch({ control, name: "slug" }) ?? "";
  const watchedSlugManual = useWatch({ control, name: "slugManuallyEdited" });
  const watchedShortDescription =
    useWatch({ control, name: "shortDescription" }) ?? "";
  const watchedBio = useWatch({ control, name: "bio" }) ?? "";
  const watchedPhotoUrl = useWatch({ control, name: "photoUrl" }) ?? "";
  const watchedPhotoAlt = useWatch({ control, name: "photoAlt" }) ?? "";

  const nameRegistration = register("name");
  const slugRegistration = register("slug");

  const pageLinkPreview = `${SITE_URL_PREFIX ? SITE_URL_PREFIX : ""}/artists/${
    watchedSlug.trim() || "<page-link>"
  }`;

  async function onSubmit(values: ArtistFormValues) {
    try {
      const result =
        mode === "create"
          ? await createArtistAction(values)
          : await updateArtistAction(artistId!, values);

      if (result.success) {
        const flag = mode === "create" ? "created" : "updated";
        router.push(`/admin/artists?saved=${flag}`);
        router.refresh();
        return;
      }

      let hasFieldErrors = false;
      if (result.fieldErrors) {
        for (const [field, message] of Object.entries(result.fieldErrors)) {
          if (message) {
            hasFieldErrors = true;
            setError(field as keyof ArtistFormValues, {
              type: "server",
              message,
            });
          }
        }
      }

      if (!hasFieldErrors) {
        showAdminErrorToast(result.error, "admin-artist-save-error");
      }
    } catch {
      showAdminErrorToast(
        "Something went wrong while saving. Please try again.",
        "admin-artist-save-error",
      );
    }
  }

  function handleRegenerateSlug() {
    const currentName = getValues("name");
    const generated = slugifyArtistName(currentName);
    setValue("slug", generated, { shouldValidate: true, shouldDirty: true });
    setValue("slugManuallyEdited", false);
  }

  function handlePhotoUploaded(images: UploadedCloudinaryImage[]) {
    const first = images[0];
    if (!first) return;
    setValue("photoUrl", first.secure_url, {
      shouldDirty: true,
      shouldValidate: false,
    });
    setValue("photoPublicId", first.public_id, {
      shouldDirty: true,
      shouldValidate: false,
    });
    clearErrors(["photoUrl", "photoPublicId"]);
    void trigger(["photoUrl", "photoPublicId"]);
  }

  function handleRemovePhoto() {
    setValue("photoUrl", "", { shouldDirty: true, shouldValidate: false });
    setValue("photoPublicId", "", { shouldDirty: true, shouldValidate: false });
    setValue("photoAlt", "", { shouldDirty: true, shouldValidate: false });
    clearErrors(["photoUrl", "photoPublicId", "photoAlt"]);
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm space-y-8"
    >
      {/* Core artist details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label htmlFor="artist-name" className={labelClass}>
            Name <span className="text-crimson">*</span>
          </label>
          <input
            id="artist-name"
            type="text"
            maxLength={MAX_ARTIST_NAME_LENGTH}
            placeholder="e.g. Apurva Beleyur"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "artist-name-error" : undefined}
            className={inputClass}
            {...nameRegistration}
            onChange={(e) => {
              nameRegistration.onChange(e);
              if (!getValues("slugManuallyEdited")) {
                setValue("slug", slugifyArtistName(e.target.value), {
                  shouldDirty: true,
                });
              }
            }}
          />
          {errors.name && (
            <p id="artist-name-error" className={errorClass}>
              {errors.name.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="artist-main-role" className={labelClass}>
            Main role <span className="text-crimson">*</span>
          </label>
          <input
            id="artist-main-role"
            type="text"
            maxLength={MAX_ARTIST_ROLE_LENGTH}
            placeholder="e.g. Mummela, Bhagavatha, Chende"
            aria-invalid={errors.mainRole ? true : undefined}
            aria-describedby={
              errors.mainRole ? "artist-main-role-error" : undefined
            }
            className={inputClass}
            {...register("mainRole")}
          />
          {errors.mainRole && (
            <p id="artist-main-role-error" className={errorClass}>
              {errors.mainRole.message}
            </p>
          )}
        </div>

        <div className="md:col-span-2">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label htmlFor="artist-slug" className="eyebrow text-ink-soft">
              Page slug <span className="text-crimson">*</span>
            </label>
            {watchedSlugManual && (
              <button
                type="button"
                onClick={handleRegenerateSlug}
                className="inline-flex items-center gap-1 text-xs text-ink-soft hover:text-forest-deep transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Generate from name
              </button>
            )}
          </div>
          <input
            id="artist-slug"
            type="text"
            maxLength={MAX_ARTIST_SLUG_LENGTH}
            placeholder="apurva-beleyur"
            aria-invalid={errors.slug ? true : undefined}
            aria-describedby={
              errors.slug ? "artist-slug-error" : "artist-slug-hint"
            }
            className={`${inputClass} font-mono`}
            {...slugRegistration}
            onChange={(e) => {
              slugRegistration.onChange(e);
              setValue("slugManuallyEdited", true);
            }}
          />
          <p id="artist-slug-hint" className={helperClass}>
            Preview:{" "}
            <span className="font-mono text-foreground">{pageLinkPreview}</span>
          </p>
          {errors.slug && (
            <p id="artist-slug-error" className={errorClass}>
              {errors.slug.message}
            </p>
          )}
        </div>

        <div className="md:col-span-2">
          <div className="flex items-baseline justify-between gap-2 mb-1.5">
            <label
              htmlFor="artist-short-description"
              className="eyebrow text-ink-soft"
            >
              Short description (optional)
            </label>
            <span
              className={`font-mono text-xs tabular-nums ${
                watchedShortDescription.length >
                MAX_ARTIST_SHORT_DESCRIPTION_LENGTH
                  ? "text-crimson"
                  : "text-ink-soft"
              }`}
            >
              {watchedShortDescription.length} /{" "}
              {MAX_ARTIST_SHORT_DESCRIPTION_LENGTH}
            </span>
          </div>
          <textarea
            id="artist-short-description"
            rows={2}
            maxLength={MAX_ARTIST_SHORT_DESCRIPTION_LENGTH}
            placeholder="One or two sentences for cards and highlights…"
            aria-invalid={errors.shortDescription ? true : undefined}
            className={`${inputClass} resize-y`}
            {...register("shortDescription")}
          />
          {errors.shortDescription && (
            <p className={errorClass}>{errors.shortDescription.message}</p>
          )}
        </div>

        <div className="md:col-span-2">
          <div className="flex items-baseline justify-between gap-2 mb-1.5">
            <label htmlFor="artist-bio" className="eyebrow text-ink-soft">
              Full bio (optional)
            </label>
            <span
              className={`font-mono text-xs tabular-nums ${
                watchedBio.length > MAX_ARTIST_BIO_LENGTH
                  ? "text-crimson"
                  : "text-ink-soft"
              }`}
            >
              {watchedBio.length} / {MAX_ARTIST_BIO_LENGTH}
            </span>
          </div>
          <textarea
            id="artist-bio"
            rows={6}
            maxLength={MAX_ARTIST_BIO_LENGTH}
            placeholder="Training, Yakshagana background, notable roles, and work with Yakshamitraru Germany…"
            aria-invalid={errors.bio ? true : undefined}
            className={`${inputClass} resize-y`}
            {...register("bio")}
          />
          {errors.bio && <p className={errorClass}>{errors.bio.message}</p>}
        </div>

        <div className="md:col-span-2 flex items-center justify-between gap-4 border-t border-border pt-6">
          <div>
            <label
              htmlFor="artist-featured"
              className="text-sm font-medium text-foreground block"
            >
              Featured artist
            </label>
            <p className="text-xs text-ink-soft mt-0.5">
              Only one artist can be featured at a time. Enabling this replaces
              any currently featured artist.
            </p>
          </div>
          <Controller
            control={control}
            name="featured"
            render={({ field }) => (
              <Switch
                id="artist-featured"
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(checked)}
              />
            )}
          />
        </div>
      </div>

      {/* Real photo */}
      <div className="border-t border-border pt-6 space-y-4">
        <div>
          <h3 className="font-serif text-xl text-forest-deep">Artist photo</h3>
          <p className="text-xs text-ink-soft mt-1">
            Upload a real portrait photo (JPEG, PNG, or WebP up to 10 MB). Alt
            text is optional and defaults to the artist&apos;s name.
          </p>
        </div>

        <input type="hidden" {...register("photoUrl")} />
        <input type="hidden" {...register("photoPublicId")} />

        {!watchedPhotoUrl ? (
          <ImageUploader
            multiple={false}
            maxFiles={1}
            uploadScope="artists"
            disabled={isSubmitting}
            buttonLabel="Upload artist photo"
            ariaLabel="Upload artist photo"
            onUploadComplete={handlePhotoUploaded}
            onUploadingChange={setPhotoUploading}
          />
        ) : (
          <div className="space-y-4">
            <div className="relative aspect-4/5 w-48 overflow-hidden rounded-xl border border-border bg-muted">
              <CloudinaryImage
                src={watchedPhotoUrl}
                alt={watchedPhotoAlt || watchedName || "Artist photo preview"}
                fill
                sizes="192px"
                className="object-cover"
              />
            </div>

            <div className="flex flex-wrap items-start gap-2.5">
              <ImageUploader
                compact
                multiple={false}
                maxFiles={1}
                uploadScope="artists"
                disabled={isSubmitting}
                buttonLabel="Replace photo"
                ariaLabel="Replace artist photo"
                onUploadComplete={handlePhotoUploaded}
                onUploadingChange={setPhotoUploading}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSubmitting || photoUploading}
                onClick={handleRemovePhoto}
                className="min-h-10 sm:min-h-8 text-crimson border-crimson/70 hover:bg-crimson/10 hover:text-crimson focus-visible:ring-crimson"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </Button>
            </div>

            <div>
              <label htmlFor="artist-photo-alt" className={labelClass}>
                Photo alt text (optional)
              </label>
              <input
                id="artist-photo-alt"
                type="text"
                maxLength={MAX_IMAGE_ALT_LENGTH}
                placeholder={
                  watchedName.trim()
                    ? `Defaults to "${watchedName.trim()}"`
                    : "Optional — defaults to artist's name"
                }
                aria-invalid={errors.photoAlt ? true : undefined}
                className={inputClass}
                {...register("photoAlt")}
              />
              {errors.photoAlt && (
                <p className={errorClass}>{errors.photoAlt.message}</p>
              )}
            </div>
          </div>
        )}

        {errors.photoUrl && (
          <p className={errorClass}>{errors.photoUrl.message}</p>
        )}
      </div>

      {/* Actions */}
      <div className="border-t border-border pt-6 flex flex-wrap items-center justify-end gap-3">
        <Button
          asChild
          type="button"
          variant="outline"
          disabled={isSubmitting || photoUploading}
        >
          <Link href="/admin/artists">Cancel</Link>
        </Button>
        <Button
          type="submit"
          variant="forest"
          disabled={isSubmitting || photoUploading}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {mode === "create" ? "Adding…" : "Saving…"}
            </>
          ) : photoUploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Uploading photo…
            </>
          ) : mode === "create" ? (
            "Add artist"
          ) : (
            "Save changes"
          )}
        </Button>
      </div>
    </form>
  );
}
