import type { EventType, PostStatus } from "@/generated/prisma/enums";

export const BERLIN_TIME_ZONE = "Europe/Berlin";

export const EVENT_TYPE_VALUES = [
  "PERFORMANCE",
  "WORKSHOP",
  "CLASS_SESSION",
  "OTHER",
] as const satisfies readonly EventType[];

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  PERFORMANCE: "Performance",
  WORKSHOP: "Workshop",
  CLASS_SESSION: "Class session",
  OTHER: "Other",
};

export const POST_STATUS_VALUES = [
  "DRAFT",
  "PUBLISHED",
  "ARCHIVED",
] as const satisfies readonly PostStatus[];

export const POST_STATUS_LABELS: Record<PostStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  ARCHIVED: "Archived",
};

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const MAX_EVENT_ARTISTS = 30;
export const MAX_EVENT_ARTIST_NAME_LENGTH = 80;
export const MAX_EVENT_ARTIST_ROLE_LENGTH = 80;
export const MAX_EVENT_RESERVATION_URL_LENGTH = 500;
export const MAX_EVENT_TIME_TEXT_LENGTH = 80;

export const EVENT_ARTIST_ROLE_SUGGESTIONS = [
  "Bhagavatha (singer)",
  "Maddale",
  "Chende",
  "Lead performer",
  "Director",
] as const;

export interface EventArtistItem {
  artistId?: string | null;
  artistSlug?: string | null;
  name: string;
  role: string | null;
  rolePhotoUrl?: string | null;
  rolePhotoPublicId?: string | null;
  rolePhotoAlt?: string | null;
  artistPhotoUrl?: string | null;
  artistPhotoAlt?: string | null;
}

export function slugifyEventTitle(title: string): string {
  return title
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

export function normalizeEventArtists(
  rawArtists: ReadonlyArray<{
    artistId?: string | null;
    name: string;
    role?: string | null;
    rolePhotoUrl?: string | null;
    rolePhotoPublicId?: string | null;
    rolePhotoAlt?: string | null;
  }>,
): EventArtistItem[] {
  const seen = new Set<string>();
  const result: EventArtistItem[] = [];

  for (const item of rawArtists) {
    const name = item.name.trim();
    if (!name) continue;
    const trimmedRole = item.role?.trim() ?? "";
    const role = trimmedRole || null;
    const artistId = item.artistId?.trim() || null;
    const rolePhotoUrl = item.rolePhotoUrl?.trim() || null;
    const rolePhotoPublicId = item.rolePhotoPublicId?.trim() || null;
    const hasRolePhoto = Boolean(rolePhotoUrl && rolePhotoPublicId);
    const rolePhotoAlt = hasRolePhoto ? item.rolePhotoAlt?.trim() || null : null;
    const key = `${(artistId ?? "").toLowerCase()}\0${name.toLowerCase()}\0${(role ?? "").toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({
      artistId,
      name,
      role,
      rolePhotoUrl: hasRolePhoto ? rolePhotoUrl : null,
      rolePhotoPublicId: hasRolePhoto ? rolePhotoPublicId : null,
      rolePhotoAlt,
    });
    if (result.length >= MAX_EVENT_ARTISTS) break;
  }

  return result;
}

export function isValidHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      parsed.hostname.length > 0
    );
  } catch {
    return false;
  }
}

export function sanitizeReservationUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_EVENT_RESERVATION_URL_LENGTH) {
    return null;
  }
  return isValidHttpUrl(trimmed) ? trimmed : null;
}

export type EventVideoProvider = "youtube" | "instagram";

export const EVENT_VIDEO_PROVIDER_LABELS: Record<EventVideoProvider, string> = {
  youtube: "YouTube",
  instagram: "Instagram",
};

const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "www.youtu.be",
]);

const INSTAGRAM_HOSTS = new Set([
  "instagram.com",
  "www.instagram.com",
  "m.instagram.com",
  "instagr.am",
  "www.instagr.am",
]);

export function parseEventVideoUrl(
  raw?: string | null,
): { provider: EventVideoProvider; normalizedUrl: string } | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }
  if (parsed.username || parsed.password) {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  const hasPath = parsed.pathname.length > 1;

  if (YOUTUBE_HOSTS.has(host)) {
    const isShortHost = host === "youtu.be" || host === "www.youtu.be";
    if (isShortHost ? !hasPath : !hasPath && !parsed.searchParams.get("v")) {
      return null;
    }
    return { provider: "youtube", normalizedUrl: parsed.toString() };
  }

  if (INSTAGRAM_HOSTS.has(host)) {
    if (!hasPath) {
      return null;
    }
    return { provider: "instagram", normalizedUrl: parsed.toString() };
  }

  return null;
}

export function formatEventCardArtistsSummary(
  artists: ReadonlyArray<{ name: string }>,
): string {
  const names = artists.map((artist) => artist.name.trim()).filter(Boolean);
  if (names.length === 0) return "";
  if (names.length <= 3) return names.join(", ");
  return `${names.slice(0, 3).join(", ")} +${names.length - 3} more`;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * Parses a calendar date input ("YYYY-MM-DD") into a UTC midnight Date suitable
 * for Prisma `@db.Date` without any local timezone shifting.
 */
export function parseCalendarDateToUtcDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(date.getTime()) ||
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

/**
 * Formats a Prisma `@db.Date` value as "YYYY-MM-DD" using UTC components
 * so the calendar date never shifts across timezones.
 */
export function calendarDateToInput(date: Date): string {
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

const berlinDatePartsFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: BERLIN_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * Returns today's calendar date string ("YYYY-MM-DD") in Europe/Berlin.
 */
export function getBerlinTodayDateString(now: Date = new Date()): string {
  const parts = berlinDatePartsFormatter.formatToParts(now);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = part.value;
    }
  }
  return `${map.year}-${map.month}-${map.day}`;
}

/**
 * Returns today's Europe/Berlin calendar date as a UTC midnight Date
 * for direct comparison against `@db.Date` columns.
 */
export function getBerlinTodayCalendarDate(now: Date = new Date()): Date {
  return parseCalendarDateToUtcDate(getBerlinTodayDateString(now))!;
}

const shortCalendarDateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "2-digit",
  month: "short",
  year: "numeric",
});

/**
 * Formats a `@db.Date` value for admin tables (e.g. "28 Nov 2026"), no time.
 */
export function formatCalendarDateShort(date: Date): string {
  return shortCalendarDateFormatter.format(date);
}

const publicCalendarDateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/**
 * Formats a `@db.Date` value for public cards, detail pages, and metadata
 * (e.g. "28 November 2026"), without time.
 */
export function formatCalendarDatePublic(date: Date): string {
  return publicCalendarDateFormatter.format(date);
}

const weekdayCalendarDatePartsFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const weekdayOnlyFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "long",
});

/**
 * Formats only the English weekday name in UTC (e.g. "Saturday").
 */
export function formatCalendarWeekday(date: Date): string {
  return weekdayOnlyFormatter.format(date);
}

/**
 * Formats a `@db.Date` value with weekday in English using UTC
 * (e.g. "Saturday, 28 November 2026").
 */
export function formatCalendarDateWithWeekday(date: Date): string {
  const parts = weekdayCalendarDatePartsFormatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = part.value;
    }
  }
  return `${map.weekday}, ${map.day} ${map.month} ${map.year}`;
}

const MS_PER_DAY = 86_400_000;

/**
 * Returns a short countdown label for upcoming calendar dates ("Today",
 * "Tomorrow", "In N days"), or null for past dates.
 */
export function getUpcomingCountdownLabel(
  eventStartDate: Date,
  todayBerlinDate: Date,
): string | null {
  const diffDays = Math.round(
    (eventStartDate.getTime() - todayBerlinDate.getTime()) / MS_PER_DAY,
  );
  if (diffDays < 0) return null;
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  return `In ${diffDays} days`;
}

/**
 * Returns a midday-UTC ISO string for a `@db.Date` value so calendar badge
 * components reading UTC date parts stay exact across all timezones.
 */
export function formatCalendarDateIso(date: Date): string {
  return `${calendarDateToInput(date)}T12:00:00Z`;
}

const adminDateTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: BERLIN_TIME_ZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/**
 * Formats a full timestamp (e.g. Inquiry.createdAt) in Europe/Berlin.
 */
export function formatBerlinDateTime(date: Date): string {
  return adminDateTimeFormatter.format(date);
}
