"use client";

import { Button } from "@/components/ui/button";
import {
  CLOUDINARY_ALLOWED_EXTENSIONS,
  CLOUDINARY_ALLOWED_MIME_TYPES,
  MAX_IMAGE_FILE_SIZE_BYTES,
  MAX_IMAGE_FILE_SIZE_MB,
  type CloudinaryUploadScope,
  type UploadedCloudinaryImage,
} from "@/lib/cloudinary-utils";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import {
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";

interface SignedUploadResponse {
  signature: string;
  timestamp: number;
  apiKey: string;
  cloudName: string;
  folder: string;
  allowed_formats: string;
}

interface FileUploadProgress {
  id: string;
  name: string;
  progress: number;
  status: "uploading" | "done" | "error";
  error?: string;
}

export interface ImageUploaderProps {
  multiple?: boolean;
  maxFiles?: number;
  disabled?: boolean;
  uploadScope?: CloudinaryUploadScope;
  buttonLabel?: string;
  helperText?: string;
  ariaLabel?: string;
  compact?: boolean;
  onUploadComplete: (images: UploadedCloudinaryImage[]) => void;
  onUploadingChange?: (uploading: boolean) => void;
  className?: string;
}

const ACCEPT_ATTR = [
  ...CLOUDINARY_ALLOWED_MIME_TYPES,
  ...CLOUDINARY_ALLOWED_EXTENSIONS,
].join(",");

function isAllowedImageFile(file: File): boolean {
  if (
    file.type &&
    (CLOUDINARY_ALLOWED_MIME_TYPES as readonly string[]).includes(
      file.type.toLowerCase(),
    )
  ) {
    return true;
  }
  const lowerName = file.name.toLowerCase();
  return CLOUDINARY_ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
}

function formatFileSizeMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function uploadFileToCloudinary(
  file: File,
  signed: SignedUploadResponse,
  onProgress: (percent: number) => void,
): Promise<UploadedCloudinaryImage> {
  return new Promise((resolve, reject) => {
    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
      signed.cloudName,
    )}/image/upload`;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", signed.apiKey);
    formData.append("timestamp", String(signed.timestamp));
    formData.append("signature", signed.signature);
    formData.append("folder", signed.folder);
    formData.append("allowed_formats", signed.allowed_formats);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        const percent = Math.min(
          99,
          Math.round((event.loaded / event.total) * 100),
        );
        onProgress(percent);
      }
    };

    xhr.onload = () => {
      let parsed: Record<string, unknown> | null = null;
      try {
        parsed = JSON.parse(xhr.responseText) as Record<string, unknown>;
      } catch {
        parsed = null;
      }

      if (xhr.status >= 200 && xhr.status < 300 && parsed) {
        const secureUrl =
          typeof parsed.secure_url === "string" ? parsed.secure_url : "";
        const publicId =
          typeof parsed.public_id === "string" ? parsed.public_id : "";
        const width =
          typeof parsed.width === "number" && Number.isFinite(parsed.width)
            ? parsed.width
            : 0;
        const height =
          typeof parsed.height === "number" && Number.isFinite(parsed.height)
            ? parsed.height
            : 0;

        if (!secureUrl || !publicId) {
          reject(new Error("Upload finished without a valid image URL."));
          return;
        }

        onProgress(100);
        resolve({
          secure_url: secureUrl,
          public_id: publicId,
          width,
          height,
        });
        return;
      }

      const apiError =
        parsed &&
        typeof parsed.error === "object" &&
        parsed.error !== null &&
        typeof (parsed.error as { message?: unknown }).message === "string"
          ? (parsed.error as { message: string }).message
          : "Cloudinary rejected this image upload.";
      reject(new Error(apiError));
    };

    xhr.onerror = () => {
      reject(
        new Error(
          "Network error while uploading image. Check your connection and try again.",
        ),
      );
    };

    xhr.onabort = () => {
      reject(new Error("Image upload was cancelled."));
    };

    xhr.send(formData);
  });
}

export function ImageUploader({
  multiple = false,
  maxFiles,
  disabled = false,
  uploadScope = "events",
  buttonLabel,
  helperText,
  ariaLabel,
  compact = false,
  onUploadComplete,
  onUploadingChange,
  className,
}: ImageUploaderProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [items, setItems] = useState<FileUploadProgress[]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  const effectiveDisabled =
    disabled || uploading || (maxFiles !== undefined && maxFiles <= 0);

  const resolvedButtonLabel =
    buttonLabel ?? (multiple ? "Choose images" : "Choose image");
  const resolvedHelperText =
    helperText ??
    `JPEG, PNG, or WebP up to ${MAX_IMAGE_FILE_SIZE_MB} MB${
      multiple && maxFiles !== undefined
        ? ` (${maxFiles} remaining)`
        : ""
    }.`;

  function setUploadingState(next: boolean) {
    setUploading(next);
    onUploadingChange?.(next);
  }

  async function processFiles(fileList: FileList | File[]) {
    if (effectiveDisabled) return;

    const rawFiles = Array.from(fileList);
    if (rawFiles.length === 0) return;

    const nextErrors: string[] = [];
    const validFiles: File[] = [];
    const limit = multiple ? (maxFiles ?? rawFiles.length) : 1;

    for (const file of rawFiles) {
      if (!isAllowedImageFile(file)) {
        nextErrors.push(
          `"${file.name}" is not a supported format. Please choose a JPEG, PNG, or WebP image.`,
        );
        continue;
      }
      if (file.size <= 0) {
        nextErrors.push(`"${file.name}" appears to be empty.`);
        continue;
      }
      if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
        nextErrors.push(
          `"${file.name}" (${formatFileSizeMb(file.size)}) exceeds the ${MAX_IMAGE_FILE_SIZE_MB} MB limit.`,
        );
        continue;
      }
      validFiles.push(file);
    }

    let filesToUpload = validFiles;
    if (validFiles.length > limit) {
      filesToUpload = validFiles.slice(0, limit);
      nextErrors.push(
        limit === 1
          ? "Only 1 image can be uploaded here. Extra files were skipped."
          : `Only ${limit} more image${limit === 1 ? "" : "s"} can be added. Extra files were skipped.`,
      );
    }

    setErrors(nextErrors);

    if (filesToUpload.length === 0) {
      return;
    }

    const initialProgress: FileUploadProgress[] = filesToUpload.map(
      (file, index) => ({
        id: `${Date.now()}-${index}-${file.name}`,
        name: file.name,
        progress: 0,
        status: "uploading",
      }),
    );

    setItems(initialProgress);
    setUploadingState(true);

    try {
      const signRes = await fetch("/api/admin/cloudinary/sign", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ scope: uploadScope }),
      });

      const signJson = (await signRes.json().catch(() => null)) as
        | SignedUploadResponse
        | { error?: string }
        | null;

      if (!signRes.ok) {
        if (signRes.status === 401 || signRes.status === 403) {
          throw new Error(
            "Your admin session has expired. Please sign in again and retry.",
          );
        }
        const serverError =
          signJson && "error" in signJson && typeof signJson.error === "string"
            ? signJson.error
            : "Could not start the image upload. Please try again.";
        throw new Error(serverError);
      }

      const signed = signJson as SignedUploadResponse;
      if (
        !signed ||
        !signed.signature ||
        !signed.apiKey ||
        !signed.cloudName ||
        !signed.timestamp
      ) {
        throw new Error("Server returned incomplete upload parameters.");
      }

      const uploaded: UploadedCloudinaryImage[] = [];
      const uploadErrors: string[] = [...nextErrors];

      for (let i = 0; i < filesToUpload.length; i += 1) {
        const file = filesToUpload[i];
        const itemId = initialProgress[i].id;

        try {
          const result = await uploadFileToCloudinary(file, signed, (percent) => {
            setItems((prev) =>
              prev.map((entry) =>
                entry.id === itemId ? { ...entry, progress: percent } : entry,
              ),
            );
          });

          uploaded.push(result);
          setItems((prev) =>
            prev.map((entry) =>
              entry.id === itemId
                ? { ...entry, progress: 100, status: "done" }
                : entry,
            ),
          );
        } catch (err) {
          const message =
            err instanceof Error
              ? err.message
              : `Could not upload "${file.name}".`;
          uploadErrors.push(`"${file.name}": ${message}`);
          setItems((prev) =>
            prev.map((entry) =>
              entry.id === itemId
                ? { ...entry, status: "error", error: message }
                : entry,
            ),
          );
        }
      }

      setErrors(uploadErrors);

      if (uploaded.length > 0) {
        onUploadComplete(uploaded);
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Could not upload image. Please try again.";
      setErrors((prev) => [...prev, message]);
      setItems((prev) =>
        prev.map((entry) =>
          entry.status === "uploading"
            ? { ...entry, status: "error", error: message }
            : entry,
        ),
      );
    } finally {
      setUploadingState(false);
    }
  }

  function handleFileInputChange(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (files && files.length > 0) {
      void processFiles(files);
    }
    event.target.value = "";
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!effectiveDisabled) {
      setIsDragging(true);
    }
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (effectiveDisabled) return;
    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      void processFiles(event.dataTransfer.files);
    }
  }

  function triggerPicker() {
    if (effectiveDisabled) return;
    inputRef.current?.click();
  }

  const overallPercent =
    items.length > 0
      ? Math.round(
          items.reduce((sum, item) => sum + item.progress, 0) / items.length,
        )
      : 0;

  return (
    <div className={cn("space-y-3", className)}>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={ACCEPT_ATTR}
        multiple={multiple}
        disabled={effectiveDisabled}
        onChange={handleFileInputChange}
        aria-label={ariaLabel ?? resolvedButtonLabel}
        className="sr-only"
      />

      {compact ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={effectiveDisabled}
            onClick={triggerPicker}
            className="min-h-10 sm:min-h-8"
          >
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Uploading… {overallPercent}%
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" aria-hidden="true" />
                {resolvedButtonLabel}
              </>
            )}
          </Button>
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "rounded-xl border border-dashed p-5 sm:p-6 transition-colors text-center",
            isDragging
              ? "border-forest-deep bg-saffron/15"
              : "border-border bg-background/60",
            effectiveDisabled && "opacity-60",
          )}
        >
          <div className="flex flex-col items-center gap-3">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-forest-deep">
              {uploading ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                {uploading
                  ? `Uploading ${items.length} ${items.length === 1 ? "image" : "images"}…`
                  : multiple
                    ? "Drag and drop images here, or select from your device"
                    : "Drag and drop an image here, or select from your device"}
              </p>
              <p className="text-xs text-ink-soft">{resolvedHelperText}</p>
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={effectiveDisabled}
              onClick={triggerPicker}
              className="min-h-11 sm:min-h-9"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              {resolvedButtonLabel}
            </Button>
          </div>
        </div>
      )}

      {uploading && items.length > 0 && (
        <div
          aria-live="polite"
          className="rounded-lg border border-border bg-background p-3 space-y-2"
        >
          <div className="flex items-center justify-between text-xs text-ink-soft">
            <span>
              Uploading {items.filter((i) => i.status === "done").length} of{" "}
              {items.length}
            </span>
            <span className="font-mono tabular-nums">{overallPercent}%</span>
          </div>
          <div
            role="progressbar"
            aria-label="Image upload progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={overallPercent}
            className="h-2 w-full overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full bg-forest-deep transition-all duration-150"
              style={{ width: `${overallPercent}%` }}
            />
          </div>
          <ul className="space-y-1">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="truncate text-foreground">{item.name}</span>
                <span className="inline-flex items-center gap-1 shrink-0 font-mono tabular-nums text-ink-soft">
                  {item.status === "done" && (
                    <CheckCircle2
                      className="h-3.5 w-3.5 text-forest-deep"
                      aria-hidden="true"
                    />
                  )}
                  {item.status === "error" && (
                    <AlertCircle
                      className="h-3.5 w-3.5 text-crimson"
                      aria-hidden="true"
                    />
                  )}
                  {item.status === "uploading" && `${item.progress}%`}
                  {item.status === "done" && "Done"}
                  {item.status === "error" && "Failed"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {errors.length > 0 && (
        <div
          role="alert"
          className="rounded-lg border border-crimson/40 bg-crimson/5 px-3.5 py-3 text-xs text-crimson"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0">
              <AlertCircle
                className="h-4 w-4 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <ul className="space-y-1">
                {errors.map((err, idx) => (
                  <li key={`${idx}-${err}`}>{err}</li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => setErrors([])}
              aria-label="Dismiss upload error"
              className="rounded p-1 text-crimson/80 hover:text-crimson focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson cursor-pointer shrink-0"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
