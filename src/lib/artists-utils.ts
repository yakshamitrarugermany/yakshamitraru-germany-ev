export const ARTIST_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const MAX_ARTIST_NAME_LENGTH = 100;
export const MAX_ARTIST_SLUG_LENGTH = 120;
export const MAX_ARTIST_ROLE_LENGTH = 100;
export const MAX_ARTIST_SHORT_DESCRIPTION_LENGTH = 300;
export const MAX_ARTIST_BIO_LENGTH = 5000;

export function slugifyArtistName(name: string): string {
  return name
    .replace(/ä/gi, "ae")
    .replace(/ö/gi, "oe")
    .replace(/ü/gi, "ue")
    .replace(/ß/g, "ss")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function isValidLocalArtistPhotoPath(raw?: string | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/images/artists/")) return false;
  if (trimmed.includes("..") || trimmed.includes("\\") || trimmed.includes("?")) {
    return false;
  }
  return /^\/images\/artists\/[a-zA-Z0-9._-]+\.(jpe?g|png|webp)$/i.test(trimmed);
}

export function getArtistInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}
