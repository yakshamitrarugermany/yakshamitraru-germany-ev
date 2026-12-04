import {
  TESTIMONIAL_ROLES,
  type TestimonialRole,
} from "@/app/testimonials/schema";
import {
  getTestimonialVisibleLength,
  TESTIMONIAL_TEXT_MAX_LENGTH,
  TESTIMONIAL_TEXT_MAX_RAW_LENGTH,
  TESTIMONIAL_TEXT_MIN_LENGTH,
} from "@/lib/testimonial-format";
import {
  TESTIMONIAL_LANGUAGES,
  TESTIMONIAL_STATUS_VALUES,
} from "@/lib/testimonials-types";
import { z } from "zod";

const testimonialTextSchema = z
  .string()
  .max(TESTIMONIAL_TEXT_MAX_RAW_LENGTH, "Review text is too long.")
  .superRefine((val, ctx) => {
    const visibleLength = getTestimonialVisibleLength(val);
    if (visibleLength < TESTIMONIAL_TEXT_MIN_LENGTH) {
      ctx.addIssue({
        code: "custom",
        message: `Review must be at least ${TESTIMONIAL_TEXT_MIN_LENGTH} characters (excluding formatting).`,
      });
    } else if (visibleLength > TESTIMONIAL_TEXT_MAX_LENGTH) {
      ctx.addIssue({
        code: "custom",
        message: `Review must be ${TESTIMONIAL_TEXT_MAX_LENGTH} characters or fewer (excluding formatting).`,
      });
    }
  });

const optionalEmailSchema = z
  .string()
  .trim()
  .max(255, "Email must be 255 characters or fewer.")
  .refine(
    (val) => val === "" || z.string().email().safeParse(val).success,
    "Please enter a valid email address.",
  );

const testimonialRoleSchema = z
  .string()
  .refine(
    (val): val is TestimonialRole =>
      (TESTIMONIAL_ROLES as readonly string[]).includes(val),
    { message: "Please select a role." },
  );

export const createAdminTestimonialSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(100, "Name must be 100 characters or fewer."),
  email: optionalEmailSchema,
  role: testimonialRoleSchema,
  event: z
    .string()
    .trim()
    .min(2, "Event or venue must be at least 2 characters.")
    .max(120, "Event or venue must be 120 characters or fewer."),
  city: z
    .string()
    .trim()
    .min(2, "City must be at least 2 characters.")
    .max(80, "City must be 80 characters or fewer."),
  affiliation: z
    .string()
    .trim()
    .max(150, "Affiliation must be 150 characters or fewer."),
  country: z.string().trim().max(80, "Country must be 80 characters or fewer."),
  text: testimonialTextSchema,
  status: z.enum(TESTIMONIAL_STATUS_VALUES, {
    message: "Please select a valid status.",
  }),
});

export const updateAdminTestimonialSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(100, "Name must be 100 characters or fewer."),
  affiliation: z
    .string()
    .trim()
    .max(150, "Affiliation must be 150 characters or fewer."),
  role: testimonialRoleSchema,
  event: z
    .string()
    .trim()
    .max(120, "Event or venue must be 120 characters or fewer."),
  city: z.string().trim().max(80, "City must be 80 characters or fewer."),
  country: z.string().trim().max(80, "Country must be 80 characters or fewer."),
  language: z.enum(TESTIMONIAL_LANGUAGES, {
    message: "Please select a valid language.",
  }),
  text: testimonialTextSchema,
});

export type CreateAdminTestimonialInput = z.input<
  typeof createAdminTestimonialSchema
>;
export type UpdateAdminTestimonialInput = z.input<
  typeof updateAdminTestimonialSchema
>;
