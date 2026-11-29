import { prisma } from "@/lib/prisma";
import {
  normalizeTestimonialLanguage,
  type PublicTestimonial,
} from "@/lib/testimonials-types";

export {
  normalizeTestimonialLanguage,
  TESTIMONIAL_LANGUAGE_LABELS,
  TESTIMONIAL_LANGUAGES,
  type PublicTestimonial,
  type TestimonialLang,
} from "@/lib/testimonials-types";

export interface PublicTestimonialsResult {
  items: PublicTestimonial[];
  error: boolean;
}

function sanitizeDbErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  return raw
    .replace(/postgres(?:ql)?:\/\/[^\s"'`]+/gi, "[REDACTED_URL]")
    .replace(/(password|pwd|secret|token)=[^\s&;"'`]+/gi, "$1=[REDACTED]")
    .replace(/\b[\w.-]+@[\w.-]+\.\w+\b/g, "[REDACTED_EMAIL]")
    .slice(0, 300);
}

export async function getPublicApprovedTestimonials(options?: {
  limit?: number;
}): Promise<PublicTestimonialsResult> {
  if (!process.env.DATABASE_URL?.trim()) {
    console.error(
      "[public-testimonials] DATABASE_URL is not configured; cannot load testimonials.",
    );
    return { items: [], error: true };
  }

  try {
    // Select ONLY public fields — never select email
    const rows = await prisma.testimonial.findMany({
      where: { status: "APPROVED" },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      ...(options?.limit ? { take: options.limit } : {}),
      select: {
        id: true,
        name: true,
        affiliation: true,
        role: true,
        event: true,
        city: true,
        country: true,
        language: true,
        text: true,
      },
    });

    const items: PublicTestimonial[] = rows.map((row) => ({
      id: row.id,
      name: row.name.trim(),
      role: row.role?.trim() || "Audience member",
      affiliation: row.affiliation?.trim() || undefined,
      event: row.event?.trim() || undefined,
      city: row.city?.trim() || undefined,
      country: row.country?.trim() || undefined,
      text: row.text,
      language: normalizeTestimonialLanguage(row.language, row.text),
    }));

    return { items, error: false };
  } catch (err) {
    console.error(
      "[public-testimonials] Failed to load approved testimonials from database:",
      sanitizeDbErrorMessage(err),
    );
    return { items: [], error: true };
  }
}
