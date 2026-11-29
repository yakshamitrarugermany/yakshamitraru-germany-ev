-- CreateTable
CREATE TABLE "EventArtist" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "EventArtist_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EventArtist_eventId_sortOrder_idx" ON "EventArtist"("eventId", "sortOrder");

-- AddForeignKey
ALTER TABLE "EventArtist" ADD CONSTRAINT "EventArtist_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Preserve existing Event.artists array elements in EventArtist before dropping the old column
INSERT INTO "EventArtist" ("id", "eventId", "name", "role", "sortOrder")
SELECT
    gen_random_uuid()::text,
    e."id",
    btrim(a.name),
    NULL,
    a.ord::integer
FROM "Event" AS e
CROSS JOIN LATERAL unnest(e."artists") WITH ORDINALITY AS a(name, ord)
WHERE btrim(a.name) <> '';

-- AlterTable
ALTER TABLE "Event" DROP COLUMN "artists";
