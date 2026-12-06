import type { PostStatus } from "@/generated/prisma/enums";
import { POST_STATUS_LABELS, POST_STATUS_VALUES } from "@/lib/events-utils";

export const MAX_MILESTONE_DATE_LABEL_LENGTH = 40;
export const MAX_MILESTONE_TITLE_LENGTH = 140;
export const MAX_MILESTONE_DESCRIPTION_LENGTH = 1000;

export const MILESTONE_STATUS_VALUES = POST_STATUS_VALUES;
export const MILESTONE_STATUS_LABELS = POST_STATUS_LABELS;

export const MILESTONE_STATUS_BADGE_STYLES: Record<PostStatus, string> = {
  DRAFT: "bg-saffron/20 text-forest-deep border-saffron/40",
  PUBLISHED: "bg-forest-deep/10 text-forest-deep border-forest-deep/20",
  ARCHIVED: "bg-muted text-ink-soft border-border",
};
