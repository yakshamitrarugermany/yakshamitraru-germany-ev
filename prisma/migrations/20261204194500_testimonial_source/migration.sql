-- CreateEnum
CREATE TYPE "TestimonialSource" AS ENUM ('WEBSITE', 'ADMIN');

-- AlterTable
ALTER TABLE "Testimonial" ADD COLUMN "source" "TestimonialSource" NOT NULL DEFAULT 'WEBSITE';
