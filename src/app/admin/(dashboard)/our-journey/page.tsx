import { AdminFlashToast } from "@/components/admin/AdminFlashToast";
import {
  AdminMilestonesManager,
  type AdminMilestoneRow,
} from "@/components/admin/AdminMilestonesManager";
import { Button } from "@/components/ui/button";
import { logDbError } from "@/lib/db-error";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/require-admin";
import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Our Journey",
};

export default async function AdminOurJourneyPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string | string[] }>;
}) {
  await requireAdmin();

  const resolved = await searchParams;
  const savedFlag = Array.isArray(resolved.saved)
    ? resolved.saved[0]
    : resolved.saved;

  let dbMilestones;
  try {
    dbMilestones = await prisma.milestone.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
      select: {
        id: true,
        dateLabel: true,
        title: true,
        description: true,
        status: true,
        sortOrder: true,
      },
    });
  } catch (err) {
    logDbError(
      "admin/our-journey",
      "Failed to load milestones from database.",
      err,
    );
    throw new Error("Database unavailable");
  }

  const rows: AdminMilestoneRow[] = dbMilestones.map((milestone) => ({
    id: milestone.id,
    dateLabel: milestone.dateLabel,
    title: milestone.title,
    description: milestone.description,
    status: milestone.status,
    sortOrder: milestone.sortOrder,
  }));

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-ink-soft">Admin / Our Journey</p>
          <h2 className="mt-1 font-serif text-3xl text-forest-deep">
            Our Journey Milestones
          </h2>
        </div>

        <Button asChild variant="forest">
          <Link href="/admin/our-journey/new">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add milestone
          </Link>
        </Button>
      </div>

      {savedFlag === "created" && (
        <AdminFlashToast
          message="Milestone added."
          toastId="admin-milestone-saved"
          clearParam="saved"
        />
      )}
      {savedFlag === "updated" && (
        <AdminFlashToast
          message="Milestone saved."
          toastId="admin-milestone-saved"
          clearParam="saved"
        />
      )}

      <AdminMilestonesManager milestones={rows} />
    </section>
  );
}
