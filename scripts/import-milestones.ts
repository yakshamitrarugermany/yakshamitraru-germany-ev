import "dotenv/config";
import { INITIAL_MILESTONES } from "../src/data/milestones";
import { prisma } from "../src/lib/prisma";

function makeKey(dateLabel: string, title: string): string {
  return `${dateLabel.trim().toLowerCase()}\0${title.trim().toLowerCase()}`;
}

async function main() {
  const existing = await prisma.milestone.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: { id: true, dateLabel: true, title: true, sortOrder: true },
  });

  const existingKeys = new Set(
    existing.map((row) => makeKey(row.dateLabel, row.title)),
  );

  let nextSortOrder = existing.reduce(
    (max, row) => Math.max(max, row.sortOrder),
    0,
  );
  let createdCount = 0;
  let skippedCount = 0;

  for (const item of INITIAL_MILESTONES) {
    const key = makeKey(item.dateLabel, item.title);
    if (existingKeys.has(key)) {
      skippedCount += 1;
      continue;
    }

    nextSortOrder += 1;
    await prisma.milestone.create({
      data: {
        dateLabel: item.dateLabel.trim(),
        title: item.title.trim(),
        description: item.description.trim(),
        status: "PUBLISHED",
        sortOrder: nextSortOrder,
      },
    });
    existingKeys.add(key);
    createdCount += 1;
  }

  const totalCount = await prisma.milestone.count();
  console.log(
    `Imported ${createdCount} milestone(s), skipped ${skippedCount} existing, total in DB: ${totalCount}.`,
  );
}

main()
  .catch((err) => {
    console.error("Failed to import milestones:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
