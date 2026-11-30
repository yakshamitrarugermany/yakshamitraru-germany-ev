import {
  DEFAULT_PHONE_COUNTRY,
  INVALID_PHONE_MESSAGE,
  parseAndValidatePhone,
} from "@/lib/phone";
import { isSupportedCountry } from "libphonenumber-js/min";
import { z } from "zod";

export const INQUIRY_TOPICS = ["hosting", "event_question", "other"] as const;
export type InquiryTopic = (typeof INQUIRY_TOPICS)[number];

export const INQUIRY_TOPIC_OPTIONS: ReadonlyArray<{
  value: InquiryTopic;
  label: string;
}> = [
  { value: "hosting", label: "Host a performance or event" },
  { value: "event_question", label: "Ask about an upcoming event" },
  { value: "other", label: "Something else" },
];

export const BOOKING_EVENT_TYPES = [
  "Full production",
  "Festival slot",
  "Private event",
  "Indian Embassy Event",
  "Deutsch Indische Verein",
  "University event",
  "Concert set",
  "Workshop / lecture",
  "Other",
] as const;

export const AUDIENCE_SIZES = [
  "Under 50",
  "50–100",
  "100–150",
  "150+",
] as const;

const commonInquiryFields = {
  name: z
    .string()
    .trim()
    .min(2, "Please share your name (at least 2 characters)")
    .max(100, "Name must be at most 100 characters"),
  email: z
    .string()
    .trim()
    .min(1, "Please enter your email address")
    .email("Please enter a valid email address")
    .max(255, "Email must be at most 255 characters"),
  phoneCountry: z
    .string()
    .trim()
    .default(DEFAULT_PHONE_COUNTRY)
    .refine((val) => isSupportedCountry(val), INVALID_PHONE_MESSAGE),
  phone: z.string().trim().max(40, INVALID_PHONE_MESSAGE),
  message: z
    .string()
    .trim()
    .min(10, "A short brief (at least 10 characters) helps us respond well")
    .max(3000, "Message must be at most 3000 characters"),
  consentGiven: z
    .boolean()
    .refine(
      (v) => v === true,
      "Please agree that we may use your details to respond to this inquiry",
    ),
  // Hidden honeypot field — must stay empty for real submissions
  website: z.string().max(200).optional(),
};

const hostingServerSchema = z
  .object({
    topic: z.literal("hosting"),
    ...commonInquiryFields,
    city: z
      .string()
      .trim()
      .min(2, "Please enter a city or venue (at least 2 characters)")
      .max(120, "City or venue must be at most 120 characters"),
    organization: z
      .string()
      .trim()
      .max(160, "Organisation must be at most 160 characters")
      .optional()
      .default(""),
    requestedEventType: z.string().trim().max(80).optional().default(""),
    dateMode: z.enum(["exact", "custom"]).optional().default("exact"),
    dateExact: z.string().trim().max(60).optional().default(""),
    dateCustom: z.string().trim().max(60).optional().default(""),
    expectedAudience: z.string().trim().max(40).optional().default(""),
  })
  .strict();

const eventQuestionServerSchema = z
  .object({
    topic: z.literal("event_question"),
    ...commonInquiryFields,
    eventId: z
      .string()
      .trim()
      .min(1, "Please select an upcoming event")
      .max(160, "Invalid event selection"),
  })
  .strict();

const otherServerSchema = z
  .object({
    topic: z.literal("other"),
    ...commonInquiryFields,
  })
  .strict();

export const inquiryServerSchema = z
  .discriminatedUnion(
    "topic",
    [hostingServerSchema, eventQuestionServerSchema, otherServerSchema],
    { error: "Please select a topic" },
  )
  .superRefine((data, ctx) => {
    const result = parseAndValidatePhone(data.phone, data.phoneCountry);
    if (!result.valid) {
      ctx.addIssue({
        code: "custom",
        path: ["phone"],
        message: INVALID_PHONE_MESSAGE,
      });
    }
  });

export type InquiryServerInput = z.input<typeof inquiryServerSchema>;
export type InquiryServerData = z.output<typeof inquiryServerSchema>;

export const inquiryFormSchema = z
  .object({
    topic: z
      .enum(["", "hosting", "event_question", "other"])
      .refine((val) => val !== "", "Please select a topic"),
    ...commonInquiryFields,
    organization: z
      .string()
      .trim()
      .max(160, "Organisation must be at most 160 characters"),
    city: z
      .string()
      .trim()
      .max(120, "City or venue must be at most 120 characters"),
    requestedEventType: z.string().trim().max(80),
    dateMode: z.enum(["exact", "custom"]),
    dateExact: z.string().trim().max(60),
    dateCustom: z.string().trim().max(60),
    expectedAudience: z.string().trim().max(40),
    eventId: z.string().trim().max(160),
  })
  .superRefine((data, ctx) => {
    const result = parseAndValidatePhone(data.phone, data.phoneCountry);
    if (!result.valid) {
      ctx.addIssue({
        code: "custom",
        path: ["phone"],
        message: INVALID_PHONE_MESSAGE,
      });
    }

    if (data.topic === "hosting") {
      if (data.city.trim().length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["city"],
          message: "Please enter a city or venue (at least 2 characters)",
        });
      }
    }

    if (data.topic === "event_question") {
      if (data.eventId.trim().length < 1) {
        ctx.addIssue({
          code: "custom",
          path: ["eventId"],
          message: "Please select an upcoming event",
        });
      }
    }
  });

export type InquiryFormValues = z.input<typeof inquiryFormSchema>;

export function buildInquiryServerPayload(
  values: InquiryFormValues,
): InquiryServerInput {
  const base = {
    name: values.name,
    email: values.email,
    phoneCountry: values.phoneCountry ?? DEFAULT_PHONE_COUNTRY,
    phone: values.phone,
    message: values.message,
    consentGiven: values.consentGiven,
    website: values.website ?? "",
  };

  if (values.topic === "hosting") {
    return {
      topic: "hosting",
      ...base,
      city: values.city,
      organization: values.organization,
      requestedEventType: values.requestedEventType,
      dateMode: values.dateMode,
      dateExact: values.dateExact,
      dateCustom: values.dateCustom,
      expectedAudience: values.expectedAudience,
    };
  }

  if (values.topic === "event_question") {
    return {
      topic: "event_question",
      ...base,
      eventId: values.eventId,
    };
  }

  return {
    topic: "other",
    ...base,
  };
}
