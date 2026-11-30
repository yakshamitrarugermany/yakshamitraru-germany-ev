"use server";

import type { InquiryType } from "@/generated/prisma/enums";
import { sendInquiryEmails } from "@/lib/email";
import { getBerlinTodayCalendarDate } from "@/lib/events-utils";
import { stripHeaderLineBreaks } from "@/lib/inquiries-utils";
import { INVALID_PHONE_MESSAGE, parseAndValidatePhone } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  inquiryServerSchema,
  type InquiryFormValues,
  type InquiryServerInput,
} from "./schema";

export type SubmitInquiryResult =
  | { success: true }
  | {
      success: false;
      error: string;
      fieldErrors?: Partial<Record<keyof InquiryFormValues, string>>;
    };

const MAX_INQUIRIES_PER_EMAIL_24H = 5;

export async function submitInquiryAction(
  rawInput: InquiryServerInput,
): Promise<SubmitInquiryResult> {
  // Silently succeed if the hidden honeypot field is filled
  if (
    rawInput &&
    typeof rawInput === "object" &&
    "website" in rawInput &&
    typeof rawInput.website === "string" &&
    rawInput.website.trim().length > 0
  ) {
    return { success: true };
  }

  const parsed = inquiryServerSchema.safeParse(rawInput);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<keyof InquiryFormValues, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof InquiryFormValues | undefined;
      if (key && !fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      success: false,
      error: "Please check the highlighted fields and try again.",
      fieldErrors: Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined,
    };
  }

  const data = parsed.data;

  // Enforce consentGiven = true explicitly on the server
  if (data.consentGiven !== true) {
    return {
      success: false,
      error:
        "Please agree that we may use your details to respond to this inquiry.",
      fieldErrors: {
        consentGiven:
          "Please agree that we may use your details to respond to this inquiry",
      },
    };
  }

  // Re-parse and re-validate phone on the server; always persist server-formatted E.164
  const parsedPhone = parseAndValidatePhone(data.phone, data.phoneCountry);
  if (!parsedPhone.valid) {
    return {
      success: false,
      error: "Please check the highlighted fields and try again.",
      fieldErrors: {
        phone: INVALID_PHONE_MESSAGE,
      },
    };
  }
  const phoneE164 = parsedPhone.e164;

  const normalizedEmail = data.email.trim().toLowerCase();
  const safeName = stripHeaderLineBreaks(data.name);

  let inquiryType: InquiryType;
  let organization: string | null = null;
  let city: string | null = null;
  let requestedEventType: string | null = null;
  let preferredDate: string | null = null;
  let expectedAudience: string | null = null;
  let linkedEvent: { id: string; title: string } | null = null;

  if (data.topic === "hosting") {
    inquiryType = "EVENT_BOOKING";
    organization = data.organization || null;
    city = data.city;
    requestedEventType = data.requestedEventType || null;
    preferredDate =
      (data.dateMode === "exact" ? data.dateExact : data.dateCustom)?.trim() ||
      null;
    expectedAudience = data.expectedAudience || null;
  } else if (data.topic === "event_question") {
    inquiryType = "EVENT_QUESTION";
  } else {
    inquiryType = "GENERAL";
  }

  let savedInquiry: {
    id: string;
    type: InquiryType;
    linkedEventTitle: string | null;
  };

  try {
    // Rate-limit per email: reject if 5 or more inquiries in the last 24 hours
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentCount = await prisma.inquiry.count({
      where: {
        email: {
          equals: normalizedEmail,
          mode: "insensitive",
        },
        createdAt: {
          gte: since,
        },
      },
    });

    if (recentCount >= MAX_INQUIRIES_PER_EMAIL_24H) {
      return {
        success: false,
        error:
          "You have already sent several inquiries in the last 24 hours. Please wait a little while before sending another one.",
      };
    }

    // For event questions, the event must exist, be PUBLISHED, and be dated today or later in Europe/Berlin
    if (data.topic === "event_question") {
      const todayBerlinDate = getBerlinTodayCalendarDate();
      linkedEvent = await prisma.event.findFirst({
        where: {
          id: data.eventId,
          status: "PUBLISHED",
          startDate: { gte: todayBerlinDate },
        },
        select: { id: true, title: true },
      });

      if (!linkedEvent) {
        return {
          success: false,
          error:
            "The selected event is no longer available. Please choose an upcoming event.",
          fieldErrors: {
            eventId: "Please select an upcoming event",
          },
        };
      }
    }

    // Save the inquiry FIRST with status NEW, storing ONLY fields belonging to the chosen topic
    const created = await prisma.inquiry.create({
      data: {
        type: inquiryType,
        name: safeName,
        email: normalizedEmail,
        phone: phoneE164,
        organization,
        city,
        requestedEventType,
        preferredDate,
        expectedAudience,
        message: data.message,
        eventId: linkedEvent?.id ?? null,
        consentGiven: true,
        status: "NEW",
      },
      select: { id: true, type: true },
    });

    savedInquiry = {
      id: created.id,
      type: created.type,
      linkedEventTitle: linkedEvent?.title ?? null,
    };

    revalidatePath("/admin/inquiries");
  } catch (err) {
    console.error("[inquiry] Failed to save inquiry to database.", {
      errorName: err instanceof Error ? err.name : "UnknownError",
    });
    return {
      success: false,
      error:
        "We could not submit your inquiry right now. Please try again in a moment.",
    };
  }

  // Send emails after saving — failures must NOT fail the visitor's submission
  try {
    await sendInquiryEmails({
      inquiryId: savedInquiry.id,
      type: savedInquiry.type,
      name: safeName,
      email: normalizedEmail,
      phone: phoneE164,
      organization,
      city,
      requestedEventType,
      preferredDate,
      expectedAudience,
      linkedEventTitle: savedInquiry.linkedEventTitle,
      message: data.message,
    });
  } catch (err) {
    console.error("[inquiry] Unexpected error in email dispatch.", {
      errorName: err instanceof Error ? err.name : "UnknownError",
    });
  }

  return { success: true };
}
