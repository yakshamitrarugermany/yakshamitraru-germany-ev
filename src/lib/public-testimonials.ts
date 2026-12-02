import { logDbError } from "@/lib/db-error";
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

export async function getPublicApprovedTestimonials(options?: {
  limit?: number;
  throwOnError?: boolean;
}): Promise<PublicTestimonialsResult> {
  if (!process.env.DATABASE_URL?.trim()) {
    logDbError(
      "public-testimonials",
      "DATABASE_URL is not configured; cannot load testimonials.",
    );
    if (options?.throwOnError) {
      throw new Error("Database unavailable");
    }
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
    logDbError(
      "public-testimonials",
      "Failed to load approved testimonials from database.",
      err,
    );
    if (options?.throwOnError) {
      throw new Error("Database unavailable");
    }
    return { items: [], error: true };
  }
}
