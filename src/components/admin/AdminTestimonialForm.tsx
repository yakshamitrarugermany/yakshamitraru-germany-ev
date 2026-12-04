"use client";

import { createTestimonialAction } from "@/app/admin/(dashboard)/testimonials/actions";
import {
  createAdminTestimonialSchema,
  type CreateAdminTestimonialInput,
} from "@/app/admin/(dashboard)/testimonials/schema";
import { TESTIMONIAL_ROLES } from "@/app/testimonials/schema";
import { AdminTestimonialTextEditor } from "@/components/admin/AdminTestimonialTextEditor";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TestimonialStatus } from "@/generated/prisma/enums";
import { showAdminErrorToast } from "@/lib/admin-toast";
import {
  TESTIMONIAL_STATUS_LABELS,
  TESTIMONIAL_STATUS_VALUES,
} from "@/lib/testimonials-types";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";

const inputClass =
  "w-full rounded-md border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-forest-deep focus:outline-none transition-colors";
const labelClass = "eyebrow text-ink-soft block mb-1.5";
const errorClass = "mt-1.5 text-xs text-crimson";
const helperClass = "mt-1.5 text-xs text-ink-soft";

function statusToTabParam(status: TestimonialStatus): string {
  if (status === "APPROVED") return "published";
  if (status === "REJECTED") return "archived";
  return "draft";
}

export function AdminTestimonialForm() {
  const router = useRouter();

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateAdminTestimonialInput>({
    resolver: zodResolver(createAdminTestimonialSchema),
    defaultValues: {
      name: "",
      email: "",
      role: "",
      event: "",
      city: "",
      affiliation: "",
      country: "",
      text: "",
      status: "PENDING",
    },
  });

  async function onSubmit(values: CreateAdminTestimonialInput) {
    try {
      const result = await createTestimonialAction(values);

      if (result.success) {
        const tab = statusToTabParam(values.status);
        router.push(`/admin/testimonials?tab=${tab}&saved=created`);
        router.refresh();
        return;
      }

      let hasFieldErrors = false;
      if (result.fieldErrors) {
        for (const [field, message] of Object.entries(result.fieldErrors)) {
          if (message) {
            hasFieldErrors = true;
            setError(field as keyof CreateAdminTestimonialInput, {
              type: "server",
              message,
            });
          }
        }
      }

      if (!hasFieldErrors) {
        showAdminErrorToast(result.error, "admin-testimonial-create-error");
      }
    } catch {
      showAdminErrorToast(
        "Something went wrong while saving. Please try again.",
        "admin-testimonial-create-error",
      );
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm space-y-8"
    >
      {/* Reviewer details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label htmlFor="testimonial-name" className={labelClass}>
            Name <span className="text-crimson">*</span>
          </label>
          <input
            id="testimonial-name"
            type="text"
            maxLength={100}
            placeholder="Full name"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={
              errors.name ? "testimonial-name-error" : undefined
            }
            className={inputClass}
            {...register("name")}
          />
          {errors.name && (
            <p id="testimonial-name-error" className={errorClass}>
              {errors.name.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="testimonial-email" className={labelClass}>
            Email (optional)
          </label>
          <input
            id="testimonial-email"
            type="email"
            maxLength={255}
            placeholder="name@example.com"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={
              errors.email
                ? "testimonial-email-error"
                : "testimonial-email-hint"
            }
            className={inputClass}
            {...register("email")}
          />
          <p id="testimonial-email-hint" className={helperClass}>
            Admin only — never shown publicly
          </p>
          {errors.email && (
            <p id="testimonial-email-error" className={errorClass}>
              {errors.email.message}
            </p>
          )}
        </div>

        <div className="md:col-span-2">
          <label htmlFor="testimonial-affiliation" className={labelClass}>
            Affiliation (optional)
          </label>
          <input
            id="testimonial-affiliation"
            type="text"
            maxLength={150}
            placeholder="Organisation, title, or role subtitle"
            aria-invalid={errors.affiliation ? true : undefined}
            aria-describedby={
              errors.affiliation ? "testimonial-affiliation-error" : undefined
            }
            className={inputClass}
            {...register("affiliation")}
          />
          {errors.affiliation && (
            <p id="testimonial-affiliation-error" className={errorClass}>
              {errors.affiliation.message}
            </p>
          )}
        </div>

        {/* Role */}
        <div>
          <label htmlFor="testimonial-role" className={labelClass}>
            Role <span className="text-crimson">*</span>
          </label>
          <Controller
            control={control}
            name="role"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(value) => {
                  if (value !== null) field.onChange(value);
                }}
              >
                <SelectTrigger
                  id="testimonial-role"
                  className="w-full h-10 bg-background px-3.5 text-sm"
                  aria-invalid={errors.role ? true : undefined}
                >
                  <SelectValue placeholder="Select a role">
                    {field.value || "Select a role"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {TESTIMONIAL_ROLES.map((roleValue) => (
                    <SelectItem key={roleValue} value={roleValue}>
                      {roleValue}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.role && (
            <p className={errorClass}>{errors.role.message}</p>
          )}
        </div>

        {/* Status */}
        <div>
          <label htmlFor="testimonial-status" className={labelClass}>
            Status <span className="text-crimson">*</span>
          </label>
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(value) => {
                  if (value) field.onChange(value);
                }}
              >
                <SelectTrigger
                  id="testimonial-status"
                  className="w-full h-10 bg-background px-3.5 text-sm"
                  aria-invalid={errors.status ? true : undefined}
                >
                  <SelectValue>
                    {TESTIMONIAL_STATUS_LABELS[field.value]}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {TESTIMONIAL_STATUS_VALUES.map((statusValue) => (
                    <SelectItem key={statusValue} value={statusValue}>
                      {TESTIMONIAL_STATUS_LABELS[statusValue]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <p className={helperClass}>
            Only Published testimonials appear on the website
          </p>
          {errors.status && (
            <p className={errorClass}>{errors.status.message}</p>
          )}
        </div>

        {/* Event or venue */}
        <div className="md:col-span-2">
          <label htmlFor="testimonial-event" className={labelClass}>
            Event or venue <span className="text-crimson">*</span>
          </label>
          <input
            id="testimonial-event"
            type="text"
            maxLength={120}
            placeholder="e.g. Yaksha Sankranthi, Diwali Bonn"
            aria-invalid={errors.event ? true : undefined}
            aria-describedby={
              errors.event ? "testimonial-event-error" : undefined
            }
            className={inputClass}
            {...register("event")}
          />
          {errors.event && (
            <p id="testimonial-event-error" className={errorClass}>
              {errors.event.message}
            </p>
          )}
        </div>

        {/* City & Country */}
        <div>
          <label htmlFor="testimonial-city" className={labelClass}>
            City <span className="text-crimson">*</span>
          </label>
          <input
            id="testimonial-city"
            type="text"
            maxLength={80}
            placeholder="e.g. Frankfurt, Munich, Berlin"
            aria-invalid={errors.city ? true : undefined}
            aria-describedby={
              errors.city ? "testimonial-city-error" : undefined
            }
            className={inputClass}
            {...register("city")}
          />
          {errors.city && (
            <p id="testimonial-city-error" className={errorClass}>
              {errors.city.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="testimonial-country" className={labelClass}>
            Country (optional)
          </label>
          <input
            id="testimonial-country"
            type="text"
            maxLength={80}
            placeholder="e.g. Germany"
            aria-invalid={errors.country ? true : undefined}
            aria-describedby={
              errors.country ? "testimonial-country-error" : undefined
            }
            className={inputClass}
            {...register("country")}
          />
          {errors.country && (
            <p id="testimonial-country-error" className={errorClass}>
              {errors.country.message}
            </p>
          )}
        </div>
      </div>

      {/* Review text */}
      <div className="border-t border-border pt-6">
        <label
          id="testimonial-text-label"
          htmlFor="testimonial-text"
          className={labelClass}
        >
          Testimonial text <span className="text-crimson">*</span>
        </label>
        <Controller
          control={control}
          name="text"
          render={({ field }) => (
            <AdminTestimonialTextEditor
              id="testimonial-text"
              labelId="testimonial-text-label"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              disabled={isSubmitting}
              placeholder="Write or paste the testimonial text. Use Bold and Italic or paragraphs as needed…"
              ariaInvalid={Boolean(errors.text)}
              ariaDescribedBy={
                errors.text ? "testimonial-text-error" : "testimonial-text-hint"
              }
            />
          )}
        />
        <p id="testimonial-text-hint" className={helperClass}>
          Language is detected automatically (Kannada or English). You can also
          adjust it later under Edit.
        </p>
        {errors.text && (
          <p id="testimonial-text-error" className={errorClass}>
            {errors.text.message}
          </p>
        )}
      </div>

      {/* Permission note & Actions */}
      <div className="border-t border-border pt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-xs text-ink-soft">
          Only add testimonials you have permission to publish.
        </p>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button
            asChild
            type="button"
            variant="outline"
            disabled={isSubmitting}
          >
            <Link href="/admin/testimonials">Cancel</Link>
          </Button>
          <Button type="submit" variant="forest" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving…
              </>
            ) : (
              "Add testimonial"
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}
