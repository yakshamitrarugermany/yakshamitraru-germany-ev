import type { PublicEventItem } from "@/lib/public-events";
import { getSiteUrl, toAbsoluteSiteUrl } from "@/lib/site-url";

export const SITE_NAME = "Yakshamitraru Germany e.V.";
export const DEFAULT_SHARE_IMAGE_PATH = "/images/hero/hero1.jpg";
export const SITE_LOGO_PATH = "/images/logos/Yakshamitraru_e.V_Logo_Circle.png";

const COUNTRY_NAME_TO_ISO: Record<string, string> = {
  germany: "DE",
  deutschland: "DE",
  france: "FR",
  switzerland: "CH",
  schweiz: "CH",
  suisse: "CH",
  austria: "AT",
  österreich: "AT",
  oesterreich: "AT",
  netherlands: "NL",
  "the netherlands": "NL",
  nederland: "NL",
  sweden: "SE",
  sverige: "SE",
  poland: "PL",
  polska: "PL",
  spain: "ES",
  españa: "ES",
  espana: "ES",
  denmark: "DK",
  danmark: "DK",
  finland: "FI",
  suomi: "FI",
  belgium: "BE",
  belgien: "BE",
  belgique: "BE",
  italy: "IT",
  italia: "IT",
  "united kingdom": "GB",
  uk: "GB",
  "great britain": "GB",
  ireland: "IE",
  norway: "NO",
  norge: "NO",
  "czech republic": "CZ",
  czechia: "CZ",
  luxembourg: "LU",
  portugal: "PT",
  india: "IN",
  "united states": "US",
  usa: "US",
};

export function toPlainText(input: string | null | undefined): string {
  if (!input) return "";
  return input
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function truncatePlainText(
  input: string | null | undefined,
  maxLength: number,
): string {
  const plain = toPlainText(input);
  if (!plain || plain.length <= maxLength) {
    return plain;
  }

  const slice = plain.slice(0, Math.max(1, maxLength - 1));
  const lastSpace = slice.lastIndexOf(" ");
  const cut =
    lastSpace >= Math.floor(maxLength * 0.6) ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[.,;:!?\-–—\s]+$/, "")}…`;
}

export function mapCountryToIsoCode(
  country: string | null | undefined,
): string | null {
  const trimmed = country?.trim();
  if (!trimmed) return null;

  if (/^[a-z]{2}$/i.test(trimmed)) {
    return trimmed.toUpperCase();
  }

  const mapped = COUNTRY_NAME_TO_ISO[trimmed.toLowerCase()];
  return mapped ?? trimmed;
}

export function resolveEventCoverImageUrl(
  coverImageUrl: string | null | undefined,
): string | null {
  const trimmed = coverImageUrl?.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return toAbsoluteSiteUrl(trimmed);
  }

  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === "https:" &&
      (parsed.hostname === "res.cloudinary.com" ||
        parsed.hostname.endsWith(".cloudinary.com"))
    ) {
      return parsed.toString();
    }
  } catch {
    return null;
  }

  return null;
}

export function getEventDisplayTitle(event: PublicEventItem): string {
  return event.yakshaganaTitle
    ? `${event.yakshaganaTitle} — ${event.title}`
    : event.title;
}

export function getEventCanonicalUrl(slug: string): string {
  return toAbsoluteSiteUrl(`/events/${encodeURIComponent(slug)}`);
}

export function getDefaultShareImageUrl(): string {
  return toAbsoluteSiteUrl(DEFAULT_SHARE_IMAGE_PATH);
}

export function getEventShareImageUrl(
  coverImageUrl: string | null | undefined,
): string {
  return resolveEventCoverImageUrl(coverImageUrl) ?? getDefaultShareImageUrl();
}

export function buildEventJsonLd(
  event: PublicEventItem,
): Record<string, unknown> {
  const name = getEventDisplayTitle(event).trim();
  const description = truncatePlainText(event.description, 300);
  const startDate = /^(\d{4}-\d{2}-\d{2})/.exec(event.iso)?.[1] ?? "";
  const url = getEventCanonicalUrl(event.slug);
  const image = getEventShareImageUrl(event.coverImageUrl);

  const address: Record<string, string> = {};
  if (event.address) {
    address.streetAddress = event.address;
  }
  if (event.cityRaw) {
    address.addressLocality = event.cityRaw;
  }
  const addressCountry = mapCountryToIsoCode(event.countryRaw);
  if (addressCountry) {
    address.addressCountry = addressCountry;
  }

  const hasAddress = Object.keys(address).length > 0;
  const location: Record<string, unknown> = {};
  if (event.venueName) {
    location.name = event.venueName;
  }
  if (hasAddress) {
    location.address = {
      "@type": "PostalAddress",
      ...address,
    };
  }
  const hasLocation = Object.keys(location).length > 0;

  const performers = event.artists
    .map((artist) => artist.name.trim())
    .filter(Boolean)
    .map((artistName) => ({
      "@type": "Person",
      name: artistName,
    }));

  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Event",
    name,
    ...(description ? { description } : {}),
    ...(startDate ? { startDate } : {}),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    ...(hasLocation
      ? {
          location: {
            "@type": "Place",
            ...location,
          },
        }
      : {}),
    ...(event.organisedBy
      ? {
          organizer: {
            "@type": "Organization",
            name: event.organisedBy,
          },
        }
      : {}),
    ...(performers.length > 0 ? { performer: performers } : {}),
    image,
    url,
  };

  return jsonLd;
}

export function buildPerformingGroupJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "PerformingGroup",
    name: SITE_NAME,
    url: getSiteUrl(),
    logo: toAbsoluteSiteUrl(SITE_LOGO_PATH),
    description:
      "Yakshamitraru Germany e.V. is a registered cultural organization presenting Yakshagana — a 400-year-old South Indian dance-theatre — on stages across Europe.",
    sameAs: [
      "https://www.instagram.com/yakshamitrarugermany_e.v",
      "https://www.facebook.com/yakshamitrarugermany",
      "https://youtube.com/@yakshamitrarugermany",
    ],
  };
}

export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
