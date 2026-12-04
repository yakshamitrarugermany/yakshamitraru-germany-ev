-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "coverImageAlt" TEXT;

-- AlterTable
ALTER TABLE "Media" ADD COLUMN     "altText" TEXT;

-- CreateIndex
CREATE INDEX "Media_eventId_sortOrder_idx" ON "Media"("eventId", "sortOrder");
