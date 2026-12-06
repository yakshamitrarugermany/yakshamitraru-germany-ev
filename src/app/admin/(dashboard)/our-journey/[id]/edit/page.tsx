import { AdminMilestoneForm } from "@/components/admin/AdminMilestoneForm";
import { logDbError } from "@/lib/db-error";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/require-admin";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "Edit milestone",
};

export default async function AdminEditMilestonePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();

  const { id } = await params;

  let milestone;
  try {
    milestone = await prisma.milestone.findUnique({
      where: { id },
      select: {
        id: true,
        dateLabel: true,
        title: true,
        description: true,
        status: true,
      },
    });
  } catch (err) {
    logDbError(
      "admin/our-journey/edit",
      "Failed to load milestone for editing.",
      err,
    );
    throw new Error("Database unavailable");
  }

  if (!milestone) {
    notFound();
  }

  return (
    <section className="space-y-6">
      <div>
        <Link
          href="/admin/our-journey"
          className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-forest-deep transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Our Journey
        </Link>
        <p className="mt-3 eyebrow text-ink-soft">Admin / Our Journey / Edit</p>
        <h2 className="mt-1 font-serif text-3xl text-forest-deep">
          Edit milestone
        </h2>
      </div>

      <AdminMilestoneForm
        mode="edit"
        milestoneId={milestone.id}
        initialValues={{
          dateLabel: milestone.dateLabel,
          title: milestone.title,
          description: milestone.description,
          status: milestone.status,
        }}
      />
    </section>
  );
}
