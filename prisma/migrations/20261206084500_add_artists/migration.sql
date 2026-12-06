-- CreateTable
CREATE TABLE "Artist" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "photoUrl" TEXT,
    "photoPublicId" TEXT,
    "photoAlt" TEXT,
    "mainRole" TEXT NOT NULL,
    "shortDescription" TEXT,
    "bio" TEXT,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Artist_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "EventArtist"
ADD COLUMN "artistId" TEXT,
ADD COLUMN "rolePhotoUrl" TEXT,
ADD COLUMN "rolePhotoPublicId" TEXT,
ADD COLUMN "rolePhotoAlt" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Artist_slug_key" ON "Artist"("slug");

-- CreateIndex
CREATE INDEX "Artist_sortOrder_idx" ON "Artist"("sortOrder");

-- CreateIndex (enforce at most one featured artist)
CREATE UNIQUE INDEX "Artist_featured_single_idx" ON "Artist"("featured") WHERE "featured" = true;

-- CreateIndex
CREATE INDEX "EventArtist_artistId_idx" ON "EventArtist"("artistId");

-- AddForeignKey
ALTER TABLE "EventArtist"
ADD CONSTRAINT "EventArtist_artistId_fkey"
FOREIGN KEY ("artistId") REFERENCES "Artist"("id") ON DELETE SET NULL ON UPDATE CASCADE;
