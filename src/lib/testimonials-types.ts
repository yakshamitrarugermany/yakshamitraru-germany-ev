import type {
  TestimonialSource,
  TestimonialStatus,
} from "@/generated/prisma/enums";

export const TESTIMONIAL_STATUS_VALUES = [
  "PENDING",
  "APPROVED",
  "REJECTED",
] as const satisfies readonly TestimonialStatus[];

export const TESTIMONIAL_STATUS_LABELS: Record<TestimonialStatus, string> = {
  PENDING: "Draft",
  APPROVED: "Published",
  REJECTED: "Archived",
};

export const TESTIMONIAL_STATUS_BADGE_STYLES: Record<TestimonialStatus, string> =
  {
    PENDING: "bg-saffron/20 text-forest-deep border-saffron/40",
    APPROVED: "bg-forest-deep/10 text-forest-deep border-forest-deep/20",
    REJECTED: "bg-muted text-ink-soft border-border",
  };

export const TESTIMONIAL_SOURCE_VALUES = [
  "WEBSITE",
  "ADMIN",
] as const satisfies readonly TestimonialSource[];

export const TESTIMONIAL_SOURCE_LABELS: Record<TestimonialSource, string> = {
  WEBSITE: "Website",
  ADMIN: "Admin",
};

export const TESTIMONIAL_LANGUAGES = ["en", "de", "kn"] as const;
export type TestimonialLang = (typeof TESTIMONIAL_LANGUAGES)[number];

export const TESTIMONIAL_LANGUAGE_LABELS: Record<TestimonialLang, string> = {
  en: "English",
  de: "Deutsch",
  kn: "Kannada",
};

export interface PublicTestimonial {
  id: string;
  name: string;
  role: string;
  affiliation?: string;
  event?: string;
  city?: string;
  country?: string;
  text: string;
  language: TestimonialLang;
}

export function normalizeTestimonialLanguage(
  rawLanguage: string | null | undefined,
  text?: string,
): TestimonialLang {
  if (rawLanguage === "en" || rawLanguage === "de" || rawLanguage === "kn") {
    return rawLanguage;
  }
  if (text && /[\u0C80-\u0CFF]/.test(text)) {
    return "kn";
  }
  return "en";
}
