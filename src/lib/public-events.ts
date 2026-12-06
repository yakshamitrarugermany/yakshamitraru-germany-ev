import type {
  Event as PrismaEvent,
  Prisma,
} from "@/generated/prisma/client";
import type { EventType, MediaType } from "@/generated/prisma/enums";
import {
  DEFAULT_EVENT_COVER_IMAGE,
  getDefaultEventCoverAlt,
  getDefaultEventPhotoAlt,
} from "@/lib/cloudinary-utils";
import { logDbError } from "@/lib/db-error";
import {
  EVENT_TYPE_LABELS,
  EVENT_TYPE_VALUES,
  EVENT_VIDEO_PROVIDER_LABELS,
  formatCalendarDateIso,
  formatCalendarDatePublic,
  formatCalendarDateWithWeekday,
  formatCalendarWeekday,
  getBerlinTodayCalendarDate,
  getUpcomingCountdownLabel,
  parseEventVideoUrl,
  sanitizeReservationUrl,
  type EventArtistItem,
  type EventVideoProvider,
} from "@/lib/events-utils";
import { prisma } from "@/lib/prisma";
import { cache } from "react";

export type PublicEventsWhen = "all" | "upcoming" | "past";

export const PAST_EVENTS_PAGE_SIZE = 12;
const MAX_PAST_EVENTS_LIMIT = 240;

export interface PublicEventPhoto {
  id: string;
  url: string;
  alt: string;
  caption: string | null;
}

export interface PublicEventVideo {
  id: string;
  url: string;
  provider: EventVideoProvider;
  providerLabel: string;
  thumbnailUrl: string;
  alt: string;
  title: string | null;
}

export interface PublicEventItem {
  slug: string;
  organizer: string;
  title: string;
  description: string;
  weekday: string;
  date: string;
  dateWithWeekday: string;
  countdownLabel: string | null;
  time: string;
  timeText: string | null;
  reservationUrl: string | null;
  eventType: EventType;
  eventTypeLabel: string;
  location: string;
  venueName: string | null;
  address: string | null;
  cityRaw: string | null;
  countryRaw: string | null;
  iso: string;
  city: string;
  country: string;
  image: string;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  status: "upcoming" | "past";
  yakshaganaTitle?: string | null;
  organisedBy?: string | null;
  artists: EventArtistItem[];
  photos: PublicEventPhoto[];
  videos: PublicEventVideo[];
}

export interface PublishedEventSitemapEntry {
  slug: string;
  updatedAt: Date;
}

export interface PublicEventsPageData {
  upcomingEvents: PublicEventItem[];
  pastEvents: PublicEventItem[];
  totalPastCount: number;
}

export interface NextPerformanceResult {
  event: PublicEventItem | null;
  error: boolean;
}

export interface UpcomingEventOption {
  id: string;
  slug: string;
  title: string;
  date: string;
  city: string;
  label: string;
}

const DEFAULT_EVENT_IMAGE = DEFAULT_EVENT_COVER_IMAGE;

export function parseWhenParam(raw?: string | string[]): PublicEventsWhen {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === "upcoming" || value === "past" || value === "all") {
    return value;
  }
  return "all";
}

export function parsePastLimitParam(raw?: string | string[]): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return PAST_EVENTS_PAGE_SIZE;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < PAST_EVENTS_PAGE_SIZE) {
    return PAST_EVENTS_PAGE_SIZE;
  }
  return Math.min(parsed, MAX_PAST_EVENTS_LIMIT);
}

export function parseEventTypeParam(
  raw?: string | string[],
): EventType | undefined {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return undefined;
  return EVENT_TYPE_VALUES.includes(value as EventType)
    ? (value as EventType)
    : undefined;
}

type SelectedPublicEventRow = Pick<
  PrismaEvent,
  | "slug"
  | "title"
  | "description"
  | "yakshaganaTitle"
  | "organisedBy"
  | "eventType"
  | "startDate"
  | "timeText"
  | "reservationUrl"
  | "venueName"
  | "address"
  | "city"
  | "country"
  | "coverImageUrl"
  | "coverImageAlt"
> & {
  artists: Array<{
    artistId?: string | null;
    name: string;
    role: string | null;
    rolePhotoUrl?: string | null;
    rolePhotoAlt?: string | null;
    artist?: {
      slug: string;
      photoUrl: string | null;
      photoAlt: string | null;
    } | null;
  }>;
  media?: Array<{
    id: string;
    type: MediaType;
    cloudinaryUrl: string | null;
    embedUrl: string | null;
    altText: string | null;
    title: string | null;
  }>;
};

export function mapDbEventToEventItem(
  row: SelectedPublicEventRow,
  todayBerlinDate: Date = getBerlinTodayCalendarDate(),
): PublicEventItem {
  const venueName = row.venueName?.trim() || null;
  const address = row.address?.trim() || null;
  const cityRaw = row.city?.trim() || null;
  const countryRaw = row.country?.trim() || null;
  const coverImageUrl = row.coverImageUrl?.trim() || null;
  const coverImageAlt =
    row.coverImageAlt?.trim() || getDefaultEventCoverAlt(row.title);

  const locationParts = [venueName, address, cityRaw, countryRaw].filter(
    Boolean,
  );

  const city = cityRaw || venueName || "";
  const country = countryRaw || "Germany";
  const location =
    locationParts.join(", ") || [city, country].filter(Boolean).join(", ");

  const isUpcoming = row.startDate.getTime() >= todayBerlinDate.getTime();
  const organisedBy = row.organisedBy?.trim() || null;
  const yakshaganaTitle = row.yakshaganaTitle?.trim() || null;
  const timeText = row.timeText?.trim() || null;
  const reservationUrl = sanitizeReservationUrl(row.reservationUrl);

  const photos: PublicEventPhoto[] = (row.media ?? [])
    .filter(
      (item): item is typeof item & { cloudinaryUrl: string } =>
        item.type === "PHOTO" && Boolean(item.cloudinaryUrl?.trim()),
    )
    .map((item, index) => ({
      id: item.id,
      url: item.cloudinaryUrl.trim(),
      alt:
        item.altText?.trim() ||
        getDefaultEventPhotoAlt(row.title, index, item.title),
      caption: item.title?.trim() || null,
    }));

  const videos: PublicEventVideo[] = [];
  for (const item of row.media ?? []) {
    if (item.type !== "VIDEO") continue;
    const thumbnailUrl = item.cloudinaryUrl?.trim() ?? "";
    const parsedVideo = parseEventVideoUrl(item.embedUrl);
    if (!thumbnailUrl || !parsedVideo) continue;

    const title = item.title?.trim() || null;
    const providerLabel = EVENT_VIDEO_PROVIDER_LABELS[parsedVideo.provider];
    videos.push({
      id: item.id,
      url: parsedVideo.normalizedUrl,
      provider: parsedVideo.provider,
      providerLabel,
      thumbnailUrl,
      alt:
        item.altText?.trim() ||
        title ||
        `Watch ${providerLabel} video from ${row.title}`,
      title,
    });
  }

  return {
    slug: row.slug,
    organizer: organisedBy || "",
    title: row.title,
    description: row.description?.trim() || "",
    yakshaganaTitle,
    organisedBy,
    artists: row.artists.map((artist) => ({
      artistId: artist.artistId ?? null,
      artistSlug: artist.artist?.slug ?? null,
      name: artist.name.trim(),
      role: artist.role?.trim() || null,
      rolePhotoUrl: artist.rolePhotoUrl?.trim() || null,
      rolePhotoAlt: artist.rolePhotoAlt?.trim() || null,
      artistPhotoUrl: artist.artist?.photoUrl?.trim() || null,
      artistPhotoAlt: artist.artist?.photoAlt?.trim() || null,
    })),
    weekday: formatCalendarWeekday(row.startDate),
    date: formatCalendarDatePublic(row.startDate),
    dateWithWeekday: formatCalendarDateWithWeekday(row.startDate),
    countdownLabel: getUpcomingCountdownLabel(row.startDate, todayBerlinDate),
    time: timeText || "",
    timeText,
    reservationUrl,
    eventType: row.eventType,
    eventTypeLabel: EVENT_TYPE_LABELS[row.eventType],
    location,
    venueName,
    address,
    cityRaw,
    countryRaw,
    iso: formatCalendarDateIso(row.startDate),
    city,
    country,
    image: coverImageUrl || DEFAULT_EVENT_IMAGE,
    coverImageUrl,
    coverImageAlt,
    status: isUpcoming ? "upcoming" : "past",
    photos,
    videos,
  };
}

const PUBLIC_EVENT_SELECT = {
  slug: true,
  title: true,
  description: true,
  yakshaganaTitle: true,
  organisedBy: true,
  artists: {
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    select: {
      name: true,
      role: true,
    },
  },
  eventType: true,
  startDate: true,
  timeText: true,
  reservationUrl: true,
  venueName: true,
  address: true,
  city: true,
  country: true,
  coverImageUrl: true,
  coverImageAlt: true,
} satisfies Prisma.EventSelect;

const PUBLIC_EVENT_DETAIL_SELECT = {
  ...PUBLIC_EVENT_SELECT,
  artists: {
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    select: {
      artistId: true,
      name: true,
      role: true,
      rolePhotoUrl: true,
      rolePhotoAlt: true,
      artist: {
        select: {
          slug: true,
          photoUrl: true,
          photoAlt: true,
        },
      },
    },
  },
  media: {
    where: {
      cloudinaryUrl: { not: null },
    },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    select: {
      id: true,
      type: true,
      cloudinaryUrl: true,
      embedUrl: true,
      altText: true,
      title: true,
    },
  },
} satisfies Prisma.EventSelect;

export async function getPublicEventsPageData(options: {
  when: PublicEventsWhen;
  type?: EventType;
  pastLimit?: number;
}): Promise<PublicEventsPageData> {
  const { when, type, pastLimit = PAST_EVENTS_PAGE_SIZE } = options;

  if (!process.env.DATABASE_URL?.trim()) {
    logDbError(
      "public-events",
      "DATABASE_URL is not configured; cannot load events.",
    );
    throw new Error("Database unavailable");
  }

  try {
    const todayBerlinDate = getBerlinTodayCalendarDate();
    const typeFilter = type ? { eventType: type } : {};

    const needUpcoming = when === "all" || when === "upcoming";
    const needPast = when === "all" || when === "past";

    const [upcomingRows, pastRows, totalPastCount] = await Promise.all([
      needUpcoming
        ? prisma.event.findMany({
            where: {
              status: "PUBLISHED",
              startDate: { gte: todayBerlinDate },
              ...typeFilter,
            },
            orderBy: [{ startDate: "asc" }, { createdAt: "asc" }],
            select: PUBLIC_EVENT_SELECT,
          })
        : Promise.resolve([]),
      needPast
        ? prisma.event.findMany({
            where: {
              status: "PUBLISHED",
              startDate: { lt: todayBerlinDate },
              ...typeFilter,
            },
            orderBy: [{ startDate: "desc" }, { createdAt: "desc" }],
            take: pastLimit,
            select: PUBLIC_EVENT_SELECT,
          })
        : Promise.resolve([]),
      needPast
        ? prisma.event.count({
            where: {
              status: "PUBLISHED",
              startDate: { lt: todayBerlinDate },
              ...typeFilter,
            },
          })
        : Promise.resolve(0),
    ]);

    return {
      upcomingEvents: upcomingRows.map((row) =>
        mapDbEventToEventItem(row, todayBerlinDate),
      ),
      pastEvents: pastRows.map((row) =>
        mapDbEventToEventItem(row, todayBerlinDate),
      ),
      totalPastCount,
    };
  } catch (err) {
    logDbError("public-events", "Failed to load events from database.", err);
    throw new Error("Database unavailable");
  }
}

export async function getNextPublicPerformance(): Promise<NextPerformanceResult> {
  if (!process.env.DATABASE_URL?.trim()) {
    logDbError(
      "public-events",
      "DATABASE_URL is not configured; cannot load next performance.",
    );
    return { event: null, error: true };
  }

  try {
    const todayBerlinDate = getBerlinTodayCalendarDate();
    const row = await prisma.event.findFirst({
      where: {
        status: "PUBLISHED",
        eventType: "PERFORMANCE",
        startDate: { gte: todayBerlinDate },
      },
      orderBy: [{ startDate: "asc" }, { createdAt: "asc" }],
      select: PUBLIC_EVENT_SELECT,
    });

    return {
      event: row ? mapDbEventToEventItem(row, todayBerlinDate) : null,
      error: false,
    };
  } catch (err) {
    logDbError(
      "public-events",
      "Failed to load next performance from database.",
      err,
    );
    return { event: null, error: true };
  }
}

export const getPublicEventBySlug = cache(
  async (slug: string): Promise<PublicEventItem | null> => {
    if (!process.env.DATABASE_URL?.trim()) {
      logDbError(
        "public-events",
        "DATABASE_URL is not configured; cannot load event detail.",
      );
      throw new Error("Database unavailable");
    }

    try {
      const todayBerlinDate = getBerlinTodayCalendarDate();
      const row = await prisma.event.findFirst({
        where: {
          slug,
          status: "PUBLISHED",
        },
        select: PUBLIC_EVENT_DETAIL_SELECT,
      });

      return row ? mapDbEventToEventItem(row, todayBerlinDate) : null;
    } catch (err) {
      logDbError(
        "public-events",
        "Failed to load event detail from database.",
        err,
      );
      throw new Error("Database unavailable");
    }
  },
);

export async function getUpcomingPublicEventOptions(): Promise<
  UpcomingEventOption[]
> {
  if (!process.env.DATABASE_URL?.trim()) {
    return [];
  }

  try {
    const todayBerlinDate = getBerlinTodayCalendarDate();
    const rows = await prisma.event.findMany({
      where: {
        status: "PUBLISHED",
        startDate: { gte: todayBerlinDate },
      },
      orderBy: [{ startDate: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        slug: true,
        title: true,
        startDate: true,
        city: true,
        venueName: true,
      },
    });

    return rows.map((row) => {
      const title = row.title.trim();
      const date = formatCalendarDatePublic(row.startDate);
      const city = row.city?.trim() || row.venueName?.trim() || "";
      const label = [title, date, city].filter(Boolean).join(" · ");
      return {
        id: row.id,
        slug: row.slug,
        title,
        date,
        city,
        label,
      };
    });
  } catch (err) {
    logDbError(
      "public-events",
      "Failed to load upcoming event options from database.",
      err,
    );
    return [];
  }
}

export async function getPublishedEventSitemapEntries(): Promise<
  PublishedEventSitemapEntry[]
> {
  if (!process.env.DATABASE_URL?.trim()) {
    logDbError(
      "sitemap",
      "DATABASE_URL is not configured; returning static sitemap entries only.",
    );
    return [];
  }

  try {
    return await prisma.event.findMany({
      where: {
        status: "PUBLISHED",
      },
      orderBy: [{ startDate: "desc" }, { updatedAt: "desc" }],
      select: {
        slug: true,
        updatedAt: true,
      },
    });
  } catch (err) {
    logDbError(
      "sitemap",
      "Failed to load published events for sitemap.",
      err,
    );
    return [];
  }
}
