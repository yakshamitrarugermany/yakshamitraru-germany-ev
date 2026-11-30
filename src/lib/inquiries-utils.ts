import type { InquiryStatus, InquiryType } from "@/generated/prisma/enums";

export const INQUIRY_TYPE_VALUES = [
  "EVENT_BOOKING",
  "EVENT_QUESTION",
  "GENERAL",
] as const satisfies readonly InquiryType[];

export const INQUIRY_TYPE_LABELS: Record<InquiryType, string> = {
  EVENT_BOOKING: "Hosting request",
  EVENT_QUESTION: "Event question",
  GENERAL: "General",
};

export const INQUIRY_STATUS_VALUES = [
  "NEW",
  "CONTACTED",
  "CLOSED",
] as const satisfies readonly InquiryStatus[];

export const INQUIRY_STATUS_LABELS: Record<InquiryStatus, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  CLOSED: "Closed",
};

/**
 * Strips CR/LF characters so user input can never inject email headers or split subjects.
 */
export function stripHeaderLineBreaks(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}
