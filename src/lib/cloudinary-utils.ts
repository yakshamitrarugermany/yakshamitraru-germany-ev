export const CLOUDINARY_EVENTS_FOLDER = "yakshamitraru/events";
export const CLOUDINARY_EVENTS_PREFIX = `${CLOUDINARY_EVENTS_FOLDER}/`;
export const CLOUDINARY_ARTISTS_FOLDER = "yakshamitraru/artists";
export const CLOUDINARY_ARTISTS_PREFIX = `${CLOUDINARY_ARTISTS_FOLDER}/`;
export const CLOUDINARY_ALLOWED_FORMATS = "jpg,jpeg,png,webp";

export type CloudinaryUploadScope = "events" | "artists";

export function getCloudinaryFolderForScope(
  scope: CloudinaryUploadScope = "events",
): typeof CLOUDINARY_EVENTS_FOLDER | typeof CLOUDINARY_ARTISTS_FOLDER {
  return scope === "artists"
    ? CLOUDINARY_ARTISTS_FOLDER
    : CLOUDINARY_EVENTS_FOLDER;
}

export function getCloudinaryPrefixForScope(
  scope: CloudinaryUploadScope = "events",
): string {
  return scope === "artists"
    ? CLOUDINARY_ARTISTS_PREFIX
    : CLOUDINARY_EVENTS_PREFIX;
}

export const CLOUDINARY_ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const CLOUDINARY_ALLOWED_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
] as const;

export const MAX_IMAGE_FILE_SIZE_MB = 10;
export const MAX_IMAGE_FILE_SIZE_BYTES = MAX_IMAGE_FILE_SIZE_MB * 1024 * 1024;
export const MAX_EVENT_PHOTOS = 20;
export const MAX_EVENT_VIDEOS = 12;
export const MAX_EVENT_VIDEO_URL_LENGTH = 500;
export const MAX_IMAGE_ALT_LENGTH = 250;
export const MAX_IMAGE_CAPTION_LENGTH = 200;

export const DEFAULT_EVENT_COVER_IMAGE = "/images/events/event1.jpg";

export function isRealEventCoverImage(
  coverImageUrl?: string | null,
): boolean {
  const trimmed = coverImageUrl?.trim() ?? "";
  return trimmed.length > 0 && trimmed !== DEFAULT_EVENT_COVER_IMAGE;
}

export function isValidCloudinaryPublicId(
  publicId: string,
  folderPrefix: string = CLOUDINARY_EVENTS_PREFIX,
): boolean {
  const trimmed = publicId.trim();
  if (!trimmed || trimmed.length > 255) return false;
  if (!trimmed.startsWith(folderPrefix)) return false;
  if (trimmed.length === folderPrefix.length) return false;
  if (
    trimmed.includes("..") ||
    trimmed.includes("//") ||
    trimmed.includes("\\") ||
    trimmed.includes("?") ||
    trimmed.includes("#")
  ) {
    return false;
  }
  return /^[a-zA-Z0-9._/-]+[a-zA-Z0-9._-]$/.test(trimmed);
}

export function isValidCloudinaryImageUrl(
  rawUrl: string,
  cloudName: string,
  publicId?: string,
): boolean {
  const trimmedUrl = rawUrl.trim();
  const normalizedCloud = cloudName.trim();
  if (!trimmedUrl || !normalizedCloud) return false;

  let parsed: URL;
  try {
    parsed = new URL(trimmedUrl);
  } catch {
    return false;
  }

  if (parsed.protocol !== "https:") return false;
  if (parsed.hostname !== "res.cloudinary.com") return false;
  if (parsed.username || parsed.password || parsed.port) return false;
  if (parsed.search || parsed.hash) return false;

  const expectedPrefix = `/${normalizedCloud}/image/upload/`;
  if (!parsed.pathname.startsWith(expectedPrefix)) return false;

  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(parsed.pathname);
  } catch {
    return false;
  }

  if (decodedPath.includes("..") || decodedPath.includes("\\")) {
    return false;
  }

  if (publicId) {
    const trimmedPublicId = publicId.trim();
    if (
      !isValidCloudinaryPublicId(trimmedPublicId, CLOUDINARY_EVENTS_PREFIX) &&
      !isValidCloudinaryPublicId(trimmedPublicId, CLOUDINARY_ARTISTS_PREFIX)
    ) {
      return false;
    }

    const afterUpload = decodedPath.slice(expectedPrefix.length);
    const withoutVersion = afterUpload.replace(/^v\d+\//, "");
    const matchesExact = withoutVersion === trimmedPublicId;
    const matchesWithExt = new RegExp(
      `^${trimmedPublicId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\.(jpe?g|png|webp)$`,
      "i",
    ).test(withoutVersion);

    if (!matchesExact && !matchesWithExt) {
      return false;
    }
  }

  return true;
}

export interface UploadedCloudinaryImage {
  secure_url: string;
  public_id: string;
  width: number;
  height: number;
}

export function getDefaultEventCoverAlt(eventTitle: string): string {
  const title = eventTitle.trim();
  return title ? `Cover image for ${title}` : "Event cover image";
}

export function getDefaultEventPhotoAlt(
  eventTitle: string,
  index: number,
  caption?: string | null,
): string {
  const trimmedCaption = caption?.trim();
  if (trimmedCaption) return trimmedCaption;
  const title = eventTitle.trim();
  return title ? `Photo ${index + 1} from ${title}` : `Event photo ${index + 1}`;
}

export function getDefaultArtistImageAlt(
  name: string,
  role?: string | null,
): string {
  const trimmedName = name.trim();
  const trimmedRole = role?.trim();
  if (trimmedName && trimmedRole) {
    return `${trimmedName}, ${trimmedRole}`;
  }
  return trimmedName || "Yakshagana artist";
}
