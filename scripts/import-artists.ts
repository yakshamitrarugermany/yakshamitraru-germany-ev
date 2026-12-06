import "dotenv/config";
import { ARTISTS } from "../src/data/artists";
import { slugifyArtistName } from "../src/lib/artists-utils";
import { prisma } from "../src/lib/prisma";

function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

async function main() {
  const existingFeatured = await prisma.artist.findFirst({
    where: { featured: true },
    select: { id: true },
  });

  const importedArtists: Array<{ id: string; name: string; slug: string }> = [];

  for (let index = 0; index < ARTISTS.length; index += 1) {
    const item = ARTISTS[index];
    const slug = slugifyArtistName(item.name);
    const shouldBeFeatured = !existingFeatured && index === 0;

    const artist = await prisma.artist.upsert({
      where: { slug },
      update: {},
      create: {
        name: item.name,
        slug,
        photoUrl: item.heroImage || null,
        photoPublicId: null,
        photoAlt: item.name,
        mainRole: item.role,
        shortDescription: null,
        bio: null,
        featured: shouldBeFeatured,
        sortOrder: index + 1,
      },
      select: { id: true, name: true, slug: true },
    });

    importedArtists.push(artist);
  }

  console.log(`Imported / verified ${importedArtists.length} artist(s).`);

  const allArtists = await prisma.artist.findMany({
    select: { id: true, name: true },
  });
  const artistByNormalizedName = new Map(
    allArtists.map((artist) => [normalizeName(artist.name), artist]),
  );

  const unlinkedEventArtists = await prisma.eventArtist.findMany({
    where: { artistId: null },
    orderBy: [{ eventId: "asc" }, { sortOrder: "asc" }],
    select: {
      id: true,
      name: true,
      role: true,
      event: { select: { title: true, slug: true } },
    },
  });

  let linkedCount = 0;
  const unclearMatches: Array<{
    id: string;
    name: string;
    role: string | null;
    eventTitle: string;
  }> = [];

  for (const row of unlinkedEventArtists) {
    const matched = artistByNormalizedName.get(normalizeName(row.name));
    if (matched) {
      await prisma.eventArtist.update({
        where: { id: row.id },
        data: { artistId: matched.id },
      });
      linkedCount += 1;
    } else {
      unclearMatches.push({
        id: row.id,
        name: row.name,
        role: row.role,
        eventTitle: row.event.title,
      });
    }
  }

  console.log(`Linked ${linkedCount} EventArtist row(s) by exact name match.`);
  if (unclearMatches.length > 0) {
    console.log(
      `Left ${unclearMatches.length} unclear EventArtist row(s) unlinked (no data modified):`,
    );
    for (const item of unclearMatches) {
      console.log(
        `  - "${item.name}" (${item.role ?? "no role"}) on "${item.eventTitle}" [${item.id}]`,
      );
    }
  } else {
    console.log("No unclear EventArtist matches remaining.");
  }
}

main()
  .catch((err) => {
    console.error("Failed to import artists:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
