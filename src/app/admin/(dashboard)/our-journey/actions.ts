"use server";

import type { Prisma } from "@/generated/prisma/client";
import type { PostStatus } from "@/generated/prisma/enums";
import { auth } from "@/lib/auth";
import { logDbError } from "@/lib/db-error";
import { MILESTONE_STATUS_VALUES } from "@/lib/milestones-utils";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { milestoneFormSchema, type MilestoneFormValues } from "./schema";

export type MilestoneActionResult =
  | { success: true; id?: string }
  | {
      success: false;
      error: string;
      fieldErrors?: Partial<Record<keyof MilestoneFormValues, string>>;
    };

export type MoveMilestoneActionResult =
  | { success: true; newPosition: number; total: number }
  | { success: false; error: string };

async function requireAdminSession() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session || session.user.role !== "ADMIN") {
    return null;
  }
  return session;
}

function revalidateMilestonePaths(milestoneId?: string) {
  revalidatePath("/our-journey");
  revalidatePath("/admin/our-journey");
  if (milestoneId) {
    revalidatePath(`/admin/our-journey/${milestoneId}/edit`);
  }
}

function extractFieldErrors(
  issues: { path: PropertyKey[]; message: string }[],
): Partial<Record<keyof MilestoneFormValues, string>> {
  const fieldErrors: Partial<Record<keyof MilestoneFormValues, string>> = {};
  for (const issue of issues) {
    const key = issue.path[0] as keyof MilestoneFormValues | undefined;
    if (key && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

async function renumberMilestones(tx: Prisma.TransactionClient) {
  const remaining = await tx.milestone.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: { id: true, sortOrder: true },
  });

  for (let i = 0; i < remaining.length; i += 1) {
    const desired = i + 1;
    if (remaining[i].sortOrder !== desired) {
      await tx.milestone.update({
        where: { id: remaining[i].id },
        data: { sortOrder: desired },
      });
    }
  }
}

export async function createMilestoneAction(
  rawInput: MilestoneFormValues,
): Promise<MilestoneActionResult> {
  const session = await requireAdminSession();
  if (!session) {
    return { success: false, error: "Unauthorized. Admin session required." };
  }

  const parsed = milestoneFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the highlighted fields and try again.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  const data = parsed.data;

  try {
    const created = await prisma.$transaction(async (tx) => {
      const maxAgg = await tx.milestone.aggregate({
        _max: { sortOrder: true },
      });
      const nextSortOrder = (maxAgg._max.sortOrder ?? 0) + 1;

      return tx.milestone.create({
        data: {
          dateLabel: data.dateLabel,
          title: data.title,
          description: data.description,
          status: data.status,
          sortOrder: nextSortOrder,
        },
        select: { id: true },
      });
    });

    revalidateMilestonePaths();
    return { success: true, id: created.id };
  } catch (err) {
    logDbError("admin/our-journey/create", "Failed to create milestone.", err);
    return {
      success: false,
      error: "Could not save the milestone right now. Please try again.",
    };
  }
}

export async function updateMilestoneAction(
  milestoneId: string,
  rawInput: MilestoneFormValues,
): Promise<MilestoneActionResult> {
  const session = await requireAdminSession();
  if (!session) {
    return { success: false, error: "Unauthorized. Admin session required." };
  }

  if (!milestoneId || typeof milestoneId !== "string") {
    return { success: false, error: "Invalid milestone ID." };
  }

  const parsed = milestoneFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the highlighted fields and try again.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  const data = parsed.data;

  try {
    const existing = await prisma.milestone.findUnique({
      where: { id: milestoneId },
      select: { id: true },
    });

    if (!existing) {
      return { success: false, error: "Milestone not found." };
    }

    await prisma.milestone.update({
      where: { id: milestoneId },
      data: {
        dateLabel: data.dateLabel,
        title: data.title,
        description: data.description,
        status: data.status,
      },
    });

    revalidateMilestonePaths(milestoneId);
    return { success: true, id: milestoneId };
  } catch (err) {
    logDbError("admin/our-journey/update", "Failed to update milestone.", err);
    return {
      success: false,
      error: "Could not update the milestone right now. Please try again.",
    };
  }
}

export async function setMilestoneStatusAction(
  milestoneId: string,
  nextStatus: PostStatus,
): Promise<MilestoneActionResult> {
  const session = await requireAdminSession();
  if (!session) {
    return { success: false, error: "Unauthorized. Admin session required." };
  }

  if (!milestoneId || typeof milestoneId !== "string") {
    return { success: false, error: "Invalid milestone ID." };
  }

  if (!MILESTONE_STATUS_VALUES.includes(nextStatus)) {
    return { success: false, error: "Invalid status value." };
  }

  try {
    const existing = await prisma.milestone.findUnique({
      where: { id: milestoneId },
      select: { id: true },
    });

    if (!existing) {
      return { success: false, error: "Milestone not found." };
    }

    await prisma.milestone.update({
      where: { id: milestoneId },
      data: { status: nextStatus },
    });

    revalidateMilestonePaths(milestoneId);
    return { success: true, id: milestoneId };
  } catch (err) {
    logDbError(
      "admin/our-journey/status",
      "Failed to update milestone status.",
      err,
    );
    return {
      success: false,
      error: "Could not update milestone status right now. Please try again.",
    };
  }
}

export async function moveMilestoneAction(
  milestoneId: string,
  direction: "up" | "down",
): Promise<MoveMilestoneActionResult> {
  const session = await requireAdminSession();
  if (!session) {
    return { success: false, error: "Unauthorized. Admin session required." };
  }

  if (!milestoneId || typeof milestoneId !== "string") {
    return { success: false, error: "Invalid milestone ID." };
  }

  if (direction !== "up" && direction !== "down") {
    return { success: false, error: "Invalid move direction." };
  }

  try {
    const outcome = await prisma.$transaction(async (tx) => {
      const rows = await tx.milestone.findMany({
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
        select: { id: true },
      });

      const currentIndex = rows.findIndex((row) => row.id === milestoneId);
      if (currentIndex === -1) {
        return { found: false as const };
      }

      const targetIndex =
        direction === "up" ? currentIndex - 1 : currentIndex + 1;

      if (targetIndex < 0 || targetIndex >= rows.length) {
        return {
          found: true as const,
          newPosition: currentIndex + 1,
          total: rows.length,
        };
      }

      const reordered = [...rows];
      const [moved] = reordered.splice(currentIndex, 1);
      reordered.splice(targetIndex, 0, moved);

      for (let i = 0; i < reordered.length; i += 1) {
        await tx.milestone.update({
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
      return { success: false, error: "Milestone not found." };
    }

    revalidateMilestonePaths();
    return {
      success: true,
      newPosition: outcome.newPosition,
      total: outcome.total,
    };
  } catch (err) {
    logDbError("admin/our-journey/move", "Failed to reorder milestone.", err);
    return {
      success: false,
      error: "Could not reorder the milestone right now. Please try again.",
    };
  }
}

export async function deleteMilestoneAction(
  milestoneId: string,
): Promise<MilestoneActionResult> {
  const session = await requireAdminSession();
  if (!session) {
    return { success: false, error: "Unauthorized. Admin session required." };
  }

  if (!milestoneId || typeof milestoneId !== "string") {
    return { success: false, error: "Invalid milestone ID." };
  }

  try {
    const deleted = await prisma.$transaction(async (tx) => {
      const existing = await tx.milestone.findUnique({
        where: { id: milestoneId },
        select: { id: true },
      });

      if (!existing) {
        return false;
      }

      await tx.milestone.delete({
        where: { id: milestoneId },
      });

      await renumberMilestones(tx);
      return true;
    });

    if (!deleted) {
      return { success: false, error: "Milestone not found." };
    }

    revalidateMilestonePaths(milestoneId);
    return { success: true, id: milestoneId };
  } catch (err) {
    logDbError("admin/our-journey/delete", "Failed to delete milestone.", err);
    return {
      success: false,
      error: "Could not delete the milestone right now. Please try again.",
    };
  }
}
