import {
  MAX_MILESTONE_DATE_LABEL_LENGTH,
  MAX_MILESTONE_DESCRIPTION_LENGTH,
  MAX_MILESTONE_TITLE_LENGTH,
  MILESTONE_STATUS_VALUES,
} from "@/lib/milestones-utils";
import { z } from "zod";

export const milestoneFormSchema = z.object({
  dateLabel: z
    .string()
    .trim()
    .min(1, "Please enter a year or date label (e.g. 2025 or Oct 2025).")
    .max(
      MAX_MILESTONE_DATE_LABEL_LENGTH,
      `Date label must be ${MAX_MILESTONE_DATE_LABEL_LENGTH} characters or fewer.`,
    ),
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters.")
    .max(
      MAX_MILESTONE_TITLE_LENGTH,
      `Title must be ${MAX_MILESTONE_TITLE_LENGTH} characters or fewer.`,
    ),
  description: z
    .string()
    .trim()
    .min(5, "Description must be at least 5 characters.")
    .max(
      MAX_MILESTONE_DESCRIPTION_LENGTH,
      `Description must be ${MAX_MILESTONE_DESCRIPTION_LENGTH} characters or fewer.`,
    ),
  status: z.enum(MILESTONE_STATUS_VALUES),
});

export type MilestoneFormValues = z.infer<typeof milestoneFormSchema>;
