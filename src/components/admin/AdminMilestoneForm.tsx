"use client";

import {
  createMilestoneAction,
  updateMilestoneAction,
} from "@/app/admin/(dashboard)/our-journey/actions";
import {
  milestoneFormSchema,
  type MilestoneFormValues,
} from "@/app/admin/(dashboard)/our-journey/schema";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PostStatus } from "@/generated/prisma/enums";
import { showAdminErrorToast } from "@/lib/admin-toast";
import {
  MAX_MILESTONE_DATE_LABEL_LENGTH,
  MAX_MILESTONE_DESCRIPTION_LENGTH,
  MAX_MILESTONE_TITLE_LENGTH,
  MILESTONE_STATUS_LABELS,
  MILESTONE_STATUS_VALUES,
} from "@/lib/milestones-utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

interface AdminMilestoneFormProps {
  mode: "create" | "edit";
  milestoneId?: string;
  initialValues?: Partial<MilestoneFormValues>;
}

const inputClass =
  "w-full rounded-md border border-input bg-card px-3.5 py-2 text-sm text-foreground shadow-2xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron disabled:opacity-60";

const labelClass = "block text-sm font-medium text-foreground mb-1.5";
const errorClass = "mt-1.5 text-xs text-crimson";

export function AdminMilestoneForm({
  mode,
  milestoneId,
  initialValues,
}: AdminMilestoneFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const defaultValues: MilestoneFormValues = {
    dateLabel: initialValues?.dateLabel ?? "",
    title: initialValues?.title ?? "",
    description: initialValues?.description ?? "",
    status: initialValues?.status ?? "DRAFT",
  };

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<MilestoneFormValues>({
    resolver: zodResolver(milestoneFormSchema),
    defaultValues,
  });

  const watchedDescription = useWatch({ control, name: "description" });

  async function onSubmit(values: MilestoneFormValues) {
    setFormError(null);
    try {
      const result =
        mode === "edit" && milestoneId
          ? await updateMilestoneAction(milestoneId, values)
          : await createMilestoneAction(values);

      if (result.success) {
        const flag = mode === "edit" ? "updated" : "created";
        router.push(`/admin/our-journey?saved=${flag}`);
        router.refresh();
        return;
      }

      if (result.fieldErrors) {
        for (const [field, message] of Object.entries(result.fieldErrors)) {
          if (message) {
            setError(field as keyof MilestoneFormValues, {
              type: "server",
              message,
            });
          }
        }
      }
      setFormError(result.error);
      showAdminErrorToast(result.error, "admin-milestone-form-error");
    } catch {
      const fallback =
        "Could not save the milestone right now. Please try again.";
      setFormError(fallback);
      showAdminErrorToast(fallback, "admin-milestone-form-error");
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-xs space-y-6 max-w-3xl"
    >
      {formError && (
        <div
          role="alert"
          className="rounded-xl border border-crimson/30 bg-crimson/10 px-4 py-3 text-sm text-crimson"
        >
          {formError}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label htmlFor="milestone-date-label" className={labelClass}>
            Year / date label <span className="text-crimson">*</span>
          </label>
          <input
            id="milestone-date-label"
            type="text"
            maxLength={MAX_MILESTONE_DATE_LABEL_LENGTH}
            placeholder="e.g. 2025 or Oct 2025"
            aria-invalid={errors.dateLabel ? true : undefined}
            className={inputClass}
            {...register("dateLabel")}
          />
          <p className="mt-1 text-xs text-ink-soft">
            Shown on the timeline badge (e.g. 2018, 2025, Oct 2025).
          </p>
          {errors.dateLabel && (
            <p className={errorClass}>{errors.dateLabel.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="milestone-status" className={labelClass}>
            Status
          </label>
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(value) => field.onChange(value as PostStatus)}
                disabled={isSubmitting}
              >
                <SelectTrigger id="milestone-status" className="w-full">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {MILESTONE_STATUS_VALUES.map((status) => (
                    <SelectItem key={status} value={status}>
                      {MILESTONE_STATUS_LABELS[status]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <p className="mt-1 text-xs text-ink-soft">
            Only Published milestones appear on the public Our Journey page.
          </p>
          {errors.status && (
            <p className={errorClass}>{errors.status.message}</p>
          )}
        </div>

        <div className="md:col-span-2">
          <label htmlFor="milestone-title" className={labelClass}>
            Title <span className="text-crimson">*</span>
          </label>
          <input
            id="milestone-title"
            type="text"
            maxLength={MAX_MILESTONE_TITLE_LENGTH}
            placeholder="e.g. English-language milestone"
            aria-invalid={errors.title ? true : undefined}
            className={inputClass}
            {...register("title")}
          />
          {errors.title && <p className={errorClass}>{errors.title.message}</p>}
        </div>

        <div className="md:col-span-2">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor="milestone-description"
              className="block text-sm font-medium text-foreground"
            >
              Description <span className="text-crimson">*</span>
            </label>
            <span className="text-xs text-ink-soft tabular-nums">
              {(watchedDescription ?? "").length} /{" "}
              {MAX_MILESTONE_DESCRIPTION_LENGTH}
            </span>
          </div>
          <textarea
            id="milestone-description"
            rows={5}
            maxLength={MAX_MILESTONE_DESCRIPTION_LENGTH}
            placeholder="Describe this milestone in the journey of Yakshamitraru Germany…"
            aria-invalid={errors.description ? true : undefined}
            className={`${inputClass} resize-y`}
            {...register("description")}
          />
          {errors.description && (
            <p className={errorClass}>{errors.description.message}</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-6">
        <Button asChild variant="outline" disabled={isSubmitting}>
          <Link href="/admin/our-journey">Cancel</Link>
        </Button>
        <Button type="submit" variant="forest" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Saving…
            </>
          ) : mode === "edit" ? (
            "Save changes"
          ) : (
            "Add milestone"
          )}
        </Button>
      </div>
    </form>
  );
}
