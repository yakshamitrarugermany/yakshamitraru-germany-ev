import { logDbError } from "@/lib/db-error";
import { prisma } from "@/lib/prisma";

export interface PublicMilestoneItem {
  id: string;
  dateLabel: string;
  title: string;
  description: string;
  sortOrder: number;
}

export async function getPublicMilestones(): Promise<PublicMilestoneItem[]> {
  if (!process.env.DATABASE_URL?.trim()) {
    logDbError(
      "public-milestones",
      "DATABASE_URL is not configured; cannot load milestones.",
    );
    return [];
  }

  try {
    const rows = await prisma.milestone.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
      select: {
        id: true,
        dateLabel: true,
        title: true,
        description: true,
        sortOrder: true,
      },
    });

    return rows.map((row) => ({
      id: row.id,
      dateLabel: row.dateLabel.trim(),
      title: row.title.trim(),
      description: row.description.trim(),
      sortOrder: row.sortOrder,
    }));
  } catch (err) {
    logDbError(
      "public-milestones",
      "Failed to load published milestones from database.",
      err,
    );
    return [];
  }
}
