"use server";

import { TESTIMONIAL_ROLES } from "@/app/testimonials/schema";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TESTIMONIAL_LANGUAGES } from "@/lib/testimonials-types";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";

export type TestimonialAdminActionResult =
  | { success: true }
  | { success: false; error: string };

export type MoveTestimonialActionResult =
  | { success: true; newPosition: number; total: number }
  | { success: false; error: string };

export interface UpdateTestimonialDetailsInput {
  name: string;
  affiliation: string;
  city: string;
  country: string;
  language: string;
  role: string;
}

const updateTestimonialDetailsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(100, "Name must be 100 characters or fewer."),
  affiliation: z
    .string()
    .trim()
    .max(150, "Affiliation must be 150 characters or fewer."),
  city: z.string().trim().max(80, "City must be 80 characters or fewer."),
  country: z.string().trim().max(80, "Country must be 80 characters or fewer."),
  language: z.enum(TESTIMONIAL_LANGUAGES, {
    message: "Please select a valid language.",
  }),
  role: z.enum(TESTIMONIAL_ROLES, {
    message: "Please select a valid role.",
  }),
});

async function requireAdminSession() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session || session.user.role !== "ADMIN") {
    return null;
  }
  return session;
}

function revalidateTestimonialPaths() {
  revalidatePath("/");
  revalidatePath("/testimonials");
  revalidatePath("/admin/testimonials");
}

export async function approveTestimonialAction(
  testimonialId: string,
): Promise<TestimonialAdminActionResult> {
  const session = await requireAdminSession();
  if (!session) {
    return { success: false, error: "Unauthorized. Admin session required." };
  }

  if (!testimonialId || typeof testimonialId !== "string") {
    return { success: false, error: "Invalid review ID." };
  }

  try {
    const outcome = await prisma.$transaction(async (tx) => {
      const existing = await tx.testimonial.findUnique({
        where: { id: testimonialId },
        select: { id: true, status: true },
      });

      if (!existing) {
        return { found: false as const };
      }

      if (existing.status === "APPROVED") {
        return { found: true as const };
      }

      const maxAgg = await tx.testimonial.aggregate({
        where: { status: "APPROVED" },
        _max: { sortOrder: true },
      });

      const nextSortOrder = (maxAgg._max.sortOrder ?? 0) + 1;

      await tx.testimonial.update({
        where: { id: testimonialId },
        data: {
          status: "APPROVED",
          sortOrder: nextSortOrder,
        },
      });

      return { found: true as const };
    });

    if (!outcome.found) {
      return { success: false, error: "Review not found." };
    }

    revalidateTestimonialPaths();

    return { success: true };
  } catch (err) {
    console.error("[admin/testimonials] Failed to approve testimonial.", {
      errorName: err instanceof Error ? err.name : "UnknownError",
    });
    return {
      success: false,
      error: "Could not approve the review right now. Please try again.",
    };
  }
}

export async function rejectTestimonialAction(
  testimonialId: string,
): Promise<TestimonialAdminActionResult> {
  const session = await requireAdminSession();
  if (!session) {
    return { success: false, error: "Unauthorized. Admin session required." };
  }

  if (!testimonialId || typeof testimonialId !== "string") {
    return { success: false, error: "Invalid review ID." };
  }

  try {
    const existing = await prisma.testimonial.findUnique({
      where: { id: testimonialId },
      select: { id: true },
    });

    if (!existing) {
      return { success: false, error: "Review not found." };
    }

    await prisma.testimonial.update({
      where: { id: testimonialId },
      data: {
        status: "REJECTED",
        sortOrder: 0,
      },
    });

    revalidateTestimonialPaths();

    return { success: true };
  } catch (err) {
    console.error("[admin/testimonials] Failed to reject testimonial.", {
      errorName: err instanceof Error ? err.name : "UnknownError",
    });
    return {
      success: false,
      error: "Could not update the review right now. Please try again.",
    };
  }
}

export async function moveTestimonialAction(
  testimonialId: string,
  direction: "up" | "down",
): Promise<MoveTestimonialActionResult> {
  const session = await requireAdminSession();
  if (!session) {
    return { success: false, error: "Unauthorized. Admin session required." };
  }

  if (!testimonialId || typeof testimonialId !== "string") {
    return { success: false, error: "Invalid review ID." };
  }

  if (direction !== "up" && direction !== "down") {
    return { success: false, error: "Invalid move direction." };
  }

  try {
    const outcome = await prisma.$transaction(async (tx) => {
      const approvedRows = await tx.testimonial.findMany({
        where: { status: "APPROVED" },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
        select: { id: true },
      });

      const currentIndex = approvedRows.findIndex(
        (row) => row.id === testimonialId,
      );
      if (currentIndex === -1) {
        return { found: false as const };
      }

      const targetIndex =
        direction === "up" ? currentIndex - 1 : currentIndex + 1;

      if (targetIndex < 0 || targetIndex >= approvedRows.length) {
        return {
          found: true as const,
          newPosition: currentIndex + 1,
          total: approvedRows.length,
        };
      }

      const reordered = [...approvedRows];
      const [moved] = reordered.splice(currentIndex, 1);
      reordered.splice(targetIndex, 0, moved);

      // Renumber all APPROVED reviews 1..n in one transaction after swapping neighbours
      for (let i = 0; i < reordered.length; i += 1) {
        await tx.testimonial.update({
          where: { id: reordered[i].id },
          data: { sortOrder: i + 1 },
        });
      }

      return {
        found: true as const,
        newPosition: targetIndex + 1,
        total: reordered.length,
      };
    });

    if (!outcome.found) {
      return { success: false, error: "Approved review not found." };
    }

    revalidateTestimonialPaths();

    return {
      success: true,
      newPosition: outcome.newPosition,
      total: outcome.total,
    };
  } catch (err) {
    console.error("[admin/testimonials] Failed to reorder testimonial.", {
      errorName: err instanceof Error ? err.name : "UnknownError",
    });
    return {
      success: false,
      error: "Could not reorder the review right now. Please try again.",
    };
  }
}

export async function updateTestimonialDetailsAction(
  testimonialId: string,
  rawInput: UpdateTestimonialDetailsInput,
): Promise<TestimonialAdminActionResult> {
  const session = await requireAdminSession();
  if (!session) {
    return { success: false, error: "Unauthorized. Admin session required." };
  }

  if (!testimonialId || typeof testimonialId !== "string") {
    return { success: false, error: "Invalid review ID." };
  }

  const parsed = updateTestimonialDetailsSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Please check the fields.",
    };
  }

  const data = parsed.data;

  try {
    const existing = await prisma.testimonial.findUnique({
      where: { id: testimonialId },
      select: { id: true },
    });

    if (!existing) {
      return { success: false, error: "Review not found." };
    }

    // Explicitly update metadata only — never allow modifying review text
    await prisma.testimonial.update({
      where: { id: testimonialId },
      data: {
        name: data.name,
        affiliation: data.affiliation || null,
        city: data.city || null,
        country: data.country || null,
        language: data.language,
        role: data.role,
      },
    });

    revalidateTestimonialPaths();

    return { success: true };
  } catch (err) {
    console.error("[admin/testimonials] Failed to update testimonial details.", {
      errorName: err instanceof Error ? err.name : "UnknownError",
    });
    return {
      success: false,
      error: "Could not update the review details right now. Please try again.",
    };
  }
}

export async function deleteTestimonialAction(
  testimonialId: string,
): Promise<TestimonialAdminActionResult> {
  const session = await requireAdminSession();
  if (!session) {
    return { success: false, error: "Unauthorized. Admin session required." };
  }

  if (!testimonialId || typeof testimonialId !== "string") {
    return { success: false, error: "Invalid review ID." };
  }

  try {
    const existing = await prisma.testimonial.findUnique({
      where: { id: testimonialId },
      select: { id: true },
    });

    if (!existing) {
      return { success: false, error: "Review not found." };
    }

    await prisma.testimonial.delete({
      where: { id: testimonialId },
    });

    revalidateTestimonialPaths();

    return { success: true };
  } catch (err) {
    console.error("[admin/testimonials] Failed to delete testimonial.", {
      errorName: err instanceof Error ? err.name : "UnknownError",
    });
    return {
      success: false,
      error: "Could not delete the review right now. Please try again.",
    };
  }
}
