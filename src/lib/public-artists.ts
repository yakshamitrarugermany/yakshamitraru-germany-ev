import {
  DEFAULT_EVENT_COVER_IMAGE,
  getDefaultArtistImageAlt,
  getDefaultEventCoverAlt,
} from "@/lib/cloudinary-utils";
import { logDbError } from "@/lib/db-error";
import {
  EVENT_TYPE_LABELS,
  formatCalendarDatePublic,
  formatCalendarDateWithWeekday,
  getBerlinTodayCalendarDate,
} from "@/lib/events-utils";
import { prisma } from "@/lib/prisma";
import { cache } from "react";

export interface PublicArtistListItem {
  id: string;
  name: string;
  slug: string;
  photoUrl: string | null;
  photoAlt: string;
  mainRole: string;
  shortDescription: string | null;
  featured: boolean;
  sortOrder: number;
}

export interface PublicArtistRolePhoto {
  id: string;
  url: string;
  alt: string;
  role: string | null;
  eventTitle: string;
  eventSlug: string;
  eventDate: string;
  caption: string;
}

export interface PublicArtistEventItem {
  id: string;
  slug: string;
  title: string;
  yakshaganaTitle: string | null;
  organisedBy: string | null;
  eventTypeLabel: string;
  date: string;
  dateWithWeekday: string;
  location: string;
  image: string;
  coverImageAlt: string;
  status: "upcoming" | "past";
  roles: string[];
}

export interface PublicArtistDetail extends PublicArtistListItem {
  bio: string | null;
  rolePhotos: PublicArtistRolePhoto[];
  events: PublicArtistEventItem[];
}

export interface PublicArtistSitemapEntry {
  slug: string;
  updatedAt: Date;
}

export async function getPublicArtists(): Promise<PublicArtistListItem[]> {
  if (!process.env.DATABASE_URL?.trim()) {
    logDbError(
      "public-artists",
      "DATABASE_URL is not configured; cannot load artists.",
    );
    return [];
  }

  try {
    const rows = await prisma.artist.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        photoUrl: true,
        photoAlt: true,
        mainRole: true,
        shortDescription: true,
        featured: true,
        sortOrder: true,
      },
    });

    return rows.map((row) => {
      const name = row.name.trim();
      const photoUrl = row.photoUrl?.trim() || null;
      return {
        id: row.id,
        name,
        slug: row.slug,
        photoUrl,
        photoAlt: row.photoAlt?.trim() || name,
        mainRole: row.mainRole.trim(),
        shortDescription: row.shortDescription?.trim() || null,
        featured: row.featured,
        sortOrder: row.sortOrder,
      };
    });
  } catch (err) {
    logDbError("public-artists", "Failed to load artists from database.", err);
    return [];
  }
}

export const getPublicArtistBySlug = cache(
  async (slug: string): Promise<PublicArtistDetail | null> => {
    if (!process.env.DATABASE_URL?.trim()) {
      logDbError(
        "public-artists",
        "DATABASE_URL is not configured; cannot load artist detail.",
      );
      throw new Error("Database unavailable");
    }

    try {
      const todayBerlinDate = getBerlinTodayCalendarDate();
      const row = await prisma.artist.findUnique({
        where: { slug },
        select: {
          id: true,
          name: true,
          slug: true,
          photoUrl: true,
          photoAlt: true,
          mainRole: true,
          shortDescription: true,
          bio: true,
          featured: true,
          sortOrder: true,
          eventArtists: {
            where: {
              event: {
                status: "PUBLISHED",
              },
            },
            orderBy: [
              { event: { startDate: "desc" } },
              { sortOrder: "asc" },
              { id: "asc" },
            ],
            select: {
              id: true,
              role: true,
              rolePhotoUrl: true,
              rolePhotoAlt: true,
              event: {
                select: {
                  id: true,
                  slug: true,
                  title: true,
                  yakshaganaTitle: true,
                  organisedBy: true,
                  eventType: true,
                  startDate: true,
                  venueName: true,
                  address: true,
                  city: true,
                  country: true,
                  coverImageUrl: true,
                  coverImageAlt: true,
                },
              },
            },
          },
        },
      });

      if (!row) {
        return null;
      }

      const name = row.name.trim();
      const photoUrl = row.photoUrl?.trim() || null;

      const rolePhotos: PublicArtistRolePhoto[] = [];
      const eventsById = new Map<
        string,
        {
          startTime: number;
          item: PublicArtistEventItem;
        }
      >();

      for (const ea of row.eventArtists) {
        const event = ea.event;
        const role = ea.role?.trim() || null;
        const yakshaganaTitle = event.yakshaganaTitle?.trim() || null;
        const title = event.title.trim();
        const eventDisplayTitle = yakshaganaTitle || title;
        const eventDate = formatCalendarDatePublic(event.startDate);

        const rolePhotoUrl = ea.rolePhotoUrl?.trim() || null;
        if (rolePhotoUrl) {
          const caption = role
            ? `${role} — ${eventDisplayTitle} (${eventDate})`
            : `${eventDisplayTitle} (${eventDate})`;
          rolePhotos.push({
            id: ea.id,
            url: rolePhotoUrl,
            alt:
              ea.rolePhotoAlt?.trim() ||
              getDefaultArtistImageAlt(name, role),
            role,
            eventTitle: eventDisplayTitle,
            eventSlug: event.slug,
            eventDate,
            caption,
          });
        }

        const existingEvent = eventsById.get(event.id);
        if (existingEvent) {
          if (
            role &&
            !existingEvent.item.roles.some(
              (existingRole) =>
                existingRole.toLowerCase() === role.toLowerCase(),
            )
          ) {
            existingEvent.item.roles.push(role);
          }
          continue;
        }

        const venueName = event.venueName?.trim() || null;
        const address = event.address?.trim() || null;
        const cityRaw = event.city?.trim() || null;
        const countryRaw = event.country?.trim() || null;
        const locationParts = [venueName, address, cityRaw, countryRaw].filter(
          Boolean,
        );
        const location =
          locationParts.join(", ") ||
          [cityRaw || venueName || "", countryRaw || "Germany"]
            .filter(Boolean)
            .join(", ");

        const isUpcoming =
          event.startDate.getTime() >= todayBerlinDate.getTime();
        const coverImageUrl = event.coverImageUrl?.trim() || null;

        eventsById.set(event.id, {
          startTime: event.startDate.getTime(),
          item: {
            id: event.id,
            slug: event.slug,
            title,
            yakshaganaTitle,
            organisedBy: event.organisedBy?.trim() || null,
            eventTypeLabel: EVENT_TYPE_LABELS[event.eventType],
            date: eventDate,
            dateWithWeekday: formatCalendarDateWithWeekday(event.startDate),
            location,
            image: coverImageUrl || DEFAULT_EVENT_COVER_IMAGE,
            coverImageAlt:
              event.coverImageAlt?.trim() ||
              getDefaultEventCoverAlt(title),
            status: isUpcoming ? "upcoming" : "past",
            roles: role ? [role] : [],
          },
        });
      }

      const allEventEntries = Array.from(eventsById.values());
      const upcomingEvents = allEventEntries
        .filter((entry) => entry.item.status === "upcoming")
        .sort((a, b) => a.startTime - b.startTime)
        .map((entry) => entry.item);
      const pastEvents = allEventEntries
        .filter((entry) => entry.item.status === "past")
        .sort((a, b) => b.startTime - a.startTime)
        .map((entry) => entry.item);

      return {
        id: row.id,
        name,
        slug: row.slug,
        photoUrl,
        photoAlt: row.photoAlt?.trim() || name,
        mainRole: row.mainRole.trim(),
        shortDescription: row.shortDescription?.trim() || null,
        bio: row.bio?.trim() || null,
        featured: row.featured,
        sortOrder: row.sortOrder,
        rolePhotos,
        events: [...upcomingEvents, ...pastEvents],
      };
    } catch (err) {
      logDbError(
        "public-artists",
        "Failed to load artist detail from database.",
        err,
      );
      throw new Error("Database unavailable");
    }
  },
);

export async function getPublicArtistSitemapEntries(): Promise<
  PublicArtistSitemapEntry[]
> {
  if (!process.env.DATABASE_URL?.trim()) {
    logDbError(
      "sitemap",
      "DATABASE_URL is not configured; returning static sitemap entries without artists.",
    );
    return [];
  }

  try {
    return await prisma.artist.findMany({
      orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
      select: {
        slug: true,
        updatedAt: true,
      },
    });
  } catch (err) {
    logDbError(
      "sitemap",
      "Failed to load artists for sitemap.",
      err,
    );
    return [];
  }
}
