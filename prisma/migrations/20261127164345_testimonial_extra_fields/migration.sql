-- AlterTable
ALTER TABLE "Testimonial" ADD COLUMN     "affiliation" TEXT,
ADD COLUMN     "country" TEXT,
ADD COLUMN     "language" TEXT NOT NULL DEFAULT 'en';
