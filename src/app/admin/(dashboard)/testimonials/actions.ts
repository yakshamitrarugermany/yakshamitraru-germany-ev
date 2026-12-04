"use server";

import type { Prisma } from "@/generated/prisma/client";
import type { TestimonialStatus } from "@/generated/prisma/enums";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { detectTestimonialLanguage } from "@/lib/testimonial-format";
import { TESTIMONIAL_STATUS_VALUES } from "@/lib/testimonials-types";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import {
  createAdminTestimonialSchema,
  updateAdminTestimonialSchema,
  type CreateAdminTestimonialInput,
  type UpdateAdminTestimonialInput,
} from "./schema";

export type TestimonialAdminActionResult =
  | { success: true }
  | { success: false; error: string };

export type CreateTestimonialActionResult =
  | { success: true; id: string }
  | {
      success: false;
      error: string;
      fieldErrors?: Partial<Record<keyof CreateAdminTestimonialInput, string>>;
    };

export type MoveTestimonialActionResult =
  | { success: true; newPosition: number; total: number }
  | { success: false; error: string };

export type UpdateTestimonialDetailsInput = UpdateAdminTestimonialInput;

const testimonialStatusSchema = z.enum(TESTIMONIAL_STATUS_VALUES, {
  message: "Invalid review status.",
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
  revalidatePath("/admin");
  revalidatePath("/admin/testimonials");
}

function extractCreateFieldErrors(
  issues: { path: PropertyKey[]; message: string }[],
): Partial<Record<keyof CreateAdminTestimonialInput, string>> {
  const fieldErrors: Partial<Record<keyof CreateAdminTestimonialInput, string>> =
    {};
  for (const issue of issues) {
    const key = issue.path[0] as keyof CreateAdminTestimonialInput | undefined;
    if (key && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

export async function createTestimonialAction(
  rawInput: CreateAdminTestimonialInput,
): Promise<CreateTestimonialActionResult> {
  const session = await requireAdminSession();
  if (!session) {
    return { success: false, error: "Unauthorized. Admin session required." };
  }

  const parsed = createAdminTestimonialSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the highlighted fields and try again.",
      fieldErrors: extractCreateFieldErrors(parsed.error.issues),
    };
  }

  const data = parsed.data;
  const detectedLanguage = detectTestimonialLanguage(data.text);
  const normalizedEmail = data.email ? data.email.trim().toLowerCase() : null;

  try {
    const created = await prisma.$transaction(async (tx) => {
      let sortOrder = 0;

      if (data.status === "APPROVED") {
        const maxAgg = await tx.testimonial.aggregate({
          where: { status: "APPROVED" },
          _max: { sortOrder: true },
        });
        sortOrder = (maxAgg._max.sortOrder ?? 0) + 1;
      }

      return tx.testimonial.create({
        data: {
          name: data.name,
          email: normalizedEmail,
          affiliation: data.affiliation || null,
          role: data.role,
          event: data.event,
          city: data.city,
          country: data.country || null,
          language: detectedLanguage,
          text: data.text,
          consentGiven: true,
          status: data.status,
          source: "ADMIN",
          sortOrder,
        },
        select: { id: true },
      });
    });

    revalidateTestimonialPaths();

    return { success: true, id: created.id };
  } catch (err) {
    console.error("[admin/testimonials] Failed to create testimonial.", {
      errorName: err instanceof Error ? err.name : "UnknownError",
    });
    return {
      success: false,
      error: "Could not save the testimonial right now. Please try again.",
    };
  }
}

async function renumberPublishedTestimonials(tx: Prisma.TransactionClient) {
  const remaining = await tx.testimonial.findMany({
    where: { status: "APPROVED" },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: { id: true, sortOrder: true },
  });

  for (let i = 0; i < remaining.length; i += 1) {
    const desired = i + 1;
    if (remaining[i].sortOrder !== desired) {
      await tx.testimonial.update({
        where: { id: remaining[i].id },
        data: { sortOrder: desired },
      });
    }
  }
}

export async function setTestimonialStatusAction(
  testimonialId: string,
  nextStatus: TestimonialStatus,
): Promise<TestimonialAdminActionResult> {
  const session = await requireAdminSession();
  if (!session) {
    return { success: false, error: "Unauthorized. Admin session required." };
  }

  if (!testimonialId || typeof testimonialId !== "string") {
    return { success: false, error: "Invalid review ID." };
  }

  const parsedStatus = testimonialStatusSchema.safeParse(nextStatus);
  if (!parsedStatus.success) {
    return { success: false, error: "Invalid review status." };
  }

  const targetStatus = parsedStatus.data;

  try {
    const outcome = await prisma.$transaction(async (tx) => {
      const existing = await tx.testimonial.findUnique({
        where: { id: testimonialId },
        select: { id: true, status: true },
      });

      if (!existing) {
        return { found: false as const };
      }

      if (existing.status === targetStatus) {
        return { found: true as const };
      }

      if (targetStatus === "APPROVED") {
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
      } else {
        await tx.testimonial.update({
          where: { id: testimonialId },
          data: {
            status: targetStatus,
            sortOrder: 0,
          },
        });

        if (existing.status === "APPROVED") {
          await renumberPublishedTestimonials(tx);
        }
      }

      return { found: true as const };
    });

    if (!outcome.found) {
      return { success: false, error: "Review not found." };
    }

    revalidateTestimonialPaths();

    return { success: true };
  } catch (err) {
    console.error("[admin/testimonials] Failed to update testimonial status.", {
      errorName: err instanceof Error ? err.name : "UnknownError",
    });
    return {
      success: false,
      error: "Could not update the review status right now. Please try again.",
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
      return { success: false, error: "Published review not found." };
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

  const parsed = updateAdminTestimonialSchema.safeParse(rawInput);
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

    await prisma.testimonial.update({
      where: { id: testimonialId },
      data: {
        name: data.name,
        affiliation: data.affiliation || null,
        role: data.role,
        event: data.event || null,
        city: data.city || null,
        country: data.country || null,
        language: data.language,
        text: data.text,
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
    const outcome = await prisma.$transaction(async (tx) => {
      const existing = await tx.testimonial.findUnique({
        where: { id: testimonialId },
        select: { id: true, status: true },
      });

      if (!existing) {
        return { found: false as const };
      }

      await tx.testimonial.delete({
        where: { id: testimonialId },
      });

      if (existing.status === "APPROVED") {
        await renumberPublishedTestimonials(tx);
      }

      return { found: true as const };
    });

    if (!outcome.found) {
      return { success: false, error: "Review not found." };
    }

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
