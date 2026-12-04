import {
  AdminTestimonialsManager,
  type AdminTestimonialItem,
} from "@/components/admin/AdminTestimonialsManager";
import type { TestimonialStatus } from "@/generated/prisma/enums";
import { logDbError } from "@/lib/db-error";
import { formatBerlinDateTime } from "@/lib/events-utils";
import { normalizeTestimonialLanguage } from "@/lib/public-testimonials";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/require-admin";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Testimonials",
};

function parseTabParam(raw?: string | string[]): TestimonialStatus | null {
  const value = (Array.isArray(raw) ? raw[0] : raw)?.toUpperCase();
  if (value === "PENDING" || value === "DRAFT") {
    return "PENDING";
  }
  if (value === "APPROVED" || value === "PUBLISHED") {
    return "APPROVED";
  }
  if (value === "REJECTED" || value === "ARCHIVED") {
    return "REJECTED";
  }
  return null;
}

export default async function AdminTestimonialsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  await requireAdmin();

  const resolved = await searchParams;
  const requestedTab = parseTabParam(resolved.tab);

  let draftRows;
  let publishedRows;
  let archivedRows;

  try {
    [draftRows, publishedRows, archivedRows] = await Promise.all([
      prisma.testimonial.findMany({
        where: { status: "PENDING" },
        orderBy: { createdAt: "desc" },
      }),
      prisma.testimonial.findMany({
        where: { status: "APPROVED" },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
      }),
      prisma.testimonial.findMany({
        where: { status: "REJECTED" },
        orderBy: { createdAt: "desc" },
      }),
    ]);
  } catch (err) {
    logDbError(
      "admin/testimonials",
      "Failed to load testimonials from database.",
      err,
    );
    throw new Error("Database unavailable");
  }

  const toItem = (row: (typeof draftRows)[number]): AdminTestimonialItem => ({
    id: row.id,
    name: row.name,
    email: row.email,
    affiliation: row.affiliation,
    role: row.role,
    event: row.event,
    city: row.city,
    country: row.country,
    language: normalizeTestimonialLanguage(row.language, row.text),
    text: row.text,
    status: row.status,
    source: row.source,
    sortOrder: row.sortOrder,
    createdAtLabel: formatBerlinDateTime(row.createdAt),
  });

  const drafts = draftRows.map(toItem);
  const published = publishedRows.map(toItem);
  const archived = archivedRows.map(toItem);

  const initialTab: TestimonialStatus =
    requestedTab ?? (drafts.length > 0 ? "PENDING" : "APPROVED");

  return (
    <section className="space-y-6">
      <div>
        <p className="eyebrow text-ink-soft">Admin / Testimonials</p>
        <h2 className="mt-1 font-serif text-3xl text-forest-deep">
          Testimonials
        </h2>
      </div>

      <AdminTestimonialsManager
        drafts={drafts}
        published={published}
        archived={archived}
        initialTab={initialTab}
      />
    </section>
  );
}
