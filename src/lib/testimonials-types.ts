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
