import type { Event as PrismaEvent } from "@/generated/prisma/client";
import type { EventType } from "@/generated/prisma/enums";
import {
  EVENT_TYPE_VALUES,
  formatCalendarDateIso,
  formatCalendarDatePublic,
  getBerlinTodayCalendarDate,
} from "@/lib/events-utils";
import { prisma } from "@/lib/prisma";

export type PublicEventsWhen = "upcoming" | "past";

export interface PublicEventItem {
  slug: string;
  organizer: string;
  title: string;
  date: string;
  time: string;
  location: string;
  iso: string;
  city: string;
  country: string;
  image: string;
  status: "upcoming" | "past";
  yakshaganaTitle?: string | null;
  organisedBy?: string | null;
  artists?: string[];
}

export interface PublicEventsResult {
  events: PublicEventItem[];
  error: boolean;
}

export interface NextPerformanceResult {
  event: PublicEventItem | null;
  error: boolean;
}

const DEFAULT_EVENT_IMAGE = "/images/events/event1.jpg";

export function parseWhenParam(raw?: string | string[]): PublicEventsWhen {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value === "past" ? "past" : "upcoming";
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

function sanitizeDbErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  return raw
    .replace(/postgres(?:ql)?:\/\/[^\s"'`]+/gi, "[REDACTED_URL]")
    .replace(/(password|pwd|secret|token)=[^\s&;"'`]+/gi, "$1=[REDACTED]")
    .replace(/\b[\w.-]+@[\w.-]+\.\w+\b/g, "[REDACTED_EMAIL]")
    .slice(0, 300);
}

function getPrismaErrorCode(err: unknown): string {
  if (!err || typeof err !== "object") return "";
  const code = (err as { code?: unknown }).code;
  return typeof code === "string" ? code : "";
}

export function mapDbEventToEventItem(
  row: Pick<
    PrismaEvent,
    | "slug"
    | "title"
    | "yakshaganaTitle"
    | "organisedBy"
    | "artists"
    | "eventType"
    | "startDate"
    | "venueName"
    | "address"
    | "city"
    | "country"
    | "coverImageUrl"
  >,
  todayBerlinDate: Date = getBerlinTodayCalendarDate(),
): PublicEventItem {
  const locationParts = [
    row.venueName?.trim(),
    row.address?.trim(),
    row.city?.trim(),
    row.country?.trim(),
  ].filter(Boolean);

  const city = row.city?.trim() || row.venueName?.trim() || "";
  const country = row.country?.trim() || "Germany";
  const location =
    locationParts.join(", ") || [city, country].filter(Boolean).join(", ");

  const isUpcoming = row.startDate.getTime() >= todayBerlinDate.getTime();
  const organisedBy = row.organisedBy?.trim() || null;
  const yakshaganaTitle = row.yakshaganaTitle?.trim() || null;

  return {
    slug: row.slug,
    organizer: organisedBy || "",
    title: row.title,
    yakshaganaTitle,
    organisedBy,
    artists: Array.isArray(row.artists) ? row.artists : [],
    date: formatCalendarDatePublic(row.startDate),
    time: "",
    location,
    iso: formatCalendarDateIso(row.startDate),
    city,
    country,
    image: row.coverImageUrl?.trim() || DEFAULT_EVENT_IMAGE,
    status: isUpcoming ? "upcoming" : "past",
  };
}

const PUBLIC_EVENT_SELECT = {
  slug: true,
  title: true,
  yakshaganaTitle: true,
  organisedBy: true,
  artists: true,
  eventType: true,
  startDate: true,
  venueName: true,
  address: true,
  city: true,
  country: true,
  coverImageUrl: true,
} as const;

export async function getPublicEvents(options: {
  when: PublicEventsWhen;
  type?: EventType;
}): Promise<PublicEventsResult> {
  const { when, type } = options;

  if (!process.env.DATABASE_URL?.trim()) {
    console.error(
      "[public-events] DATABASE_URL is not configured; cannot load events.",
    );
    return { events: [], error: true };
  }

  try {
    const todayBerlinDate = getBerlinTodayCalendarDate();
    const rows = await prisma.event.findMany({
      where: {
        status: "PUBLISHED",
        startDate:
          when === "upcoming"
            ? { gte: todayBerlinDate }
            : { lt: todayBerlinDate },
        ...(type ? { eventType: type } : {}),
      },
      orderBy: [
        { startDate: when === "upcoming" ? "asc" : "desc" },
        { createdAt: "asc" },
      ],
      select: PUBLIC_EVENT_SELECT,
    });

    return {
      events: rows.map((row) => mapDbEventToEventItem(row, todayBerlinDate)),
      error: false,
    };
  } catch (err) {
    console.error("[public-events] Failed to load events from database:", {
      code: getPrismaErrorCode(err) || undefined,
      message: sanitizeDbErrorMessage(err),
    });
    return { events: [], error: true };
  }
}

export async function getNextPublicPerformance(): Promise<NextPerformanceResult> {
  if (!process.env.DATABASE_URL?.trim()) {
    console.error(
      "[public-events] DATABASE_URL is not configured; cannot load next performance.",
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
    console.error(
      "[public-events] Failed to load next performance from database:",
      {
        code: getPrismaErrorCode(err) || undefined,
        message: sanitizeDbErrorMessage(err),
      },
    );
    return { event: null, error: true };
  }
}

export async function hasPublicPastEvents(): Promise<boolean> {
  if (!process.env.DATABASE_URL?.trim()) {
    return false;
  }

  try {
    const todayBerlinDate = getBerlinTodayCalendarDate();
    const count = await prisma.event.count({
      where: {
        status: "PUBLISHED",
        startDate: { lt: todayBerlinDate },
      },
    });
    return count > 0;
  } catch (err) {
    console.error("[public-events] Failed to check past events count:", {
      code: getPrismaErrorCode(err) || undefined,
      message: sanitizeDbErrorMessage(err),
    });
    return false;
  }
}

export async function getPublicEventBySlug(
  slug: string,
): Promise<PublicEventItem | null> {
  if (!process.env.DATABASE_URL?.trim()) {
    console.error(
      "[public-events] DATABASE_URL is not configured; cannot load event detail.",
    );
    return null;
  }

  try {
    const todayBerlinDate = getBerlinTodayCalendarDate();
    const row = await prisma.event.findFirst({
      where: {
        slug,
        status: "PUBLISHED",
      },
      select: PUBLIC_EVENT_SELECT,
    });

    return row ? mapDbEventToEventItem(row, todayBerlinDate) : null;
  } catch (err) {
    console.error("[public-events] Failed to load event detail from database:", {
      code: getPrismaErrorCode(err) || undefined,
      message: sanitizeDbErrorMessage(err),
    });
    return null;
  }
}
