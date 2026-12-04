"use client";

import {
  deleteTestimonialAction,
  moveTestimonialAction,
  setTestimonialStatusAction,
  updateTestimonialDetailsAction,
} from "@/app/admin/(dashboard)/testimonials/actions";
import { TESTIMONIAL_ROLES } from "@/app/testimonials/schema";
import { AdminTestimonialTextEditor } from "@/components/admin/AdminTestimonialTextEditor";
import { FormattedTestimonialText } from "@/components/site/FormattedTestimonialText";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  TestimonialSource,
  TestimonialStatus,
} from "@/generated/prisma/enums";
import { showAdminErrorToast, showAdminSuccessToast } from "@/lib/admin-toast";
import {
  getTestimonialVisibleLength,
  getTestimonialVisibleText,
  parseTestimonialMarkup,
  TESTIMONIAL_TEXT_MAX_LENGTH,
  TESTIMONIAL_TEXT_MIN_LENGTH,
} from "@/lib/testimonial-format";
import {
  TESTIMONIAL_LANGUAGES,
  TESTIMONIAL_LANGUAGE_LABELS,
  TESTIMONIAL_STATUS_BADGE_STYLES,
  TESTIMONIAL_STATUS_LABELS,
  TESTIMONIAL_STATUS_VALUES,
  type TestimonialLang,
} from "@/lib/testimonials-types";
import { cn } from "@/lib/utils";
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Check,
  FileEdit,
  Globe,
  Loader2,
  Mail,
  MessageSquareQuote,
  Pencil,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";

export interface AdminTestimonialItem {
  id: string;
  name: string;
  email: string | null;
  affiliation: string | null;
  role: string | null;
  event: string | null;
  city: string | null;
  country: string | null;
  language: TestimonialLang;
  text: string;
  status: TestimonialStatus;
  source: TestimonialSource;
  sortOrder: number;
  createdAtLabel: string;
}

interface AdminTestimonialsManagerProps {
  drafts: AdminTestimonialItem[];
  published: AdminTestimonialItem[];
  archived: AdminTestimonialItem[];
  initialTab: TestimonialStatus;
}

interface EditDetailsDraft {
  name: string;
  affiliation: string;
  role: string;
  event: string;
  city: string;
  country: string;
  language: TestimonialLang;
  text: string;
}

const TAB_EMPTY_STATES: Record<
  TestimonialStatus,
  { emptyTitle: string; emptyDescription: string }
> = {
  PENDING: {
    emptyTitle: "No draft reviews",
    emptyDescription:
      "New website submissions and reviews moved to draft will appear here before publishing.",
  },
  APPROVED: {
    emptyTitle: "No published reviews yet",
    emptyDescription:
      "Publish draft reviews to show them on the website and control their display order here.",
  },
  REJECTED: {
    emptyTitle: "No archived reviews",
    emptyDescription:
      "Archived reviews are hidden from the website until you publish, move them back to draft, or permanently delete them.",
  },
};

const TAB_CONFIG = TESTIMONIAL_STATUS_VALUES.map((status) => ({
  status,
  label: TESTIMONIAL_STATUS_LABELS[status],
  ...TAB_EMPTY_STATES[status],
}));

function isLongReview(text: string): boolean {
  const visible = getTestimonialVisibleText(text);
  if (visible.length > 240) return true;
  if (parseTestimonialMarkup(text).length > 2) return true;
  return visible.split(/\r?\n/).length > 3;
}

function normalizeRoleForSelect(role: string | null): string {
  if (role === "Audience") return "Audience member";
  if (role && (TESTIMONIAL_ROLES as readonly string[]).includes(role)) {
    return role;
  }
  return "Audience member";
}

export function AdminTestimonialsManager({
  drafts,
  published,
  archived,
  initialTab,
}: AdminTestimonialsManagerProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TestimonialStatus>(initialTab);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [busyAction, setBusyAction] = useState<{
    id: string;
    action:
      | "publish"
      | "draft"
      | "archive"
      | "up"
      | "down"
      | "delete"
      | "editDetails";
  } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<EditDetailsDraft | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminTestimonialItem | null>(
    null,
  );
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  const moveButtonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const pendingFocusRef = useRef<{
    id: string;
    preferred: "up" | "down";
  } | null>(null);

  const publishedOrderKey = published.map((item) => item.id).join(",");

  useEffect(() => {
    const pendingFocus = pendingFocusRef.current;
    if (!pendingFocus) return;
    pendingFocusRef.current = null;

    const { id, preferred } = pendingFocus;
    const fallback = preferred === "up" ? "down" : "up";

    requestAnimationFrame(() => {
      const preferredBtn = moveButtonRefs.current.get(`${id}:${preferred}`);
      if (preferredBtn && !preferredBtn.disabled) {
        preferredBtn.focus();
        return;
      }
      const fallbackBtn = moveButtonRefs.current.get(`${id}:${fallback}`);
      if (fallbackBtn && !fallbackBtn.disabled) {
        fallbackBtn.focus();
      }
    });
  }, [publishedOrderKey]);

  const counts: Record<TestimonialStatus, number> = {
    PENDING: drafts.length,
    APPROVED: published.length,
    REJECTED: archived.length,
  };

  const itemsByStatus: Record<TestimonialStatus, AdminTestimonialItem[]> = {
    PENDING: drafts,
    APPROVED: published,
    REJECTED: archived,
  };

  const visibleItems = itemsByStatus[activeTab];
  const activeTabMeta =
    TAB_CONFIG.find((tab) => tab.status === activeTab) ?? TAB_CONFIG[0];

  function toggleExpanded(id: string) {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function startEditingDetails(item: AdminTestimonialItem) {
    setEditingId(item.id);
    setEditDraft({
      name: item.name,
      affiliation: item.affiliation ?? "",
      role: normalizeRoleForSelect(item.role),
      event: item.event ?? "",
      city: item.city ?? "",
      country: item.country ?? "",
      language: item.language,
      text: item.text,
    });
    setEditError(null);
  }

  function cancelEditingDetails() {
    setEditingId(null);
    setEditDraft(null);
    setEditError(null);
  }

  async function handleSaveDetails(
    e: FormEvent<HTMLFormElement>,
    item: AdminTestimonialItem,
  ) {
    e.preventDefault();
    if (!editDraft) return;

    const trimmedName = editDraft.name.trim();
    const trimmedAffiliation = editDraft.affiliation.trim();
    const trimmedEvent = editDraft.event.trim();
    const trimmedCity = editDraft.city.trim();
    const trimmedCountry = editDraft.country.trim();
    const visibleTextLength = getTestimonialVisibleLength(editDraft.text);

    if (trimmedName.length < 2) {
      setEditError("Name must be at least 2 characters.");
      return;
    }
    if (trimmedName.length > 100) {
      setEditError("Name must be 100 characters or fewer.");
      return;
    }
    if (trimmedAffiliation.length > 150) {
      setEditError("Affiliation must be 150 characters or fewer.");
      return;
    }
    if (trimmedEvent.length > 120) {
      setEditError("Event or venue must be 120 characters or fewer.");
      return;
    }
    if (trimmedCity.length > 80) {
      setEditError("City must be 80 characters or fewer.");
      return;
    }
    if (trimmedCountry.length > 80) {
      setEditError("Country must be 80 characters or fewer.");
      return;
    }
    if (visibleTextLength < TESTIMONIAL_TEXT_MIN_LENGTH) {
      setEditError(
        `Review must be at least ${TESTIMONIAL_TEXT_MIN_LENGTH} characters (excluding formatting).`,
      );
      return;
    }
    if (visibleTextLength > TESTIMONIAL_TEXT_MAX_LENGTH) {
      setEditError(
        `Review must be ${TESTIMONIAL_TEXT_MAX_LENGTH} characters or fewer (excluding formatting).`,
      );
      return;
    }

    setEditError(null);
    setBusyAction({ id: item.id, action: "editDetails" });
    try {
      const result = await updateTestimonialDetailsAction(item.id, {
        name: trimmedName,
        affiliation: trimmedAffiliation,
        role: editDraft.role,
        event: trimmedEvent,
        city: trimmedCity,
        country: trimmedCountry,
        language: editDraft.language,
        text: editDraft.text,
      });
      if (result.success) {
        cancelEditingDetails();
        showAdminSuccessToast(
          "Review updated.",
          "admin-testimonial-details",
        );
        router.refresh();
      } else {
        setEditError(result.error);
      }
    } catch {
      showAdminErrorToast(
        "Could not update the review right now. Please try again.",
        "admin-testimonial-details-error",
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function handleStatusChange(
    item: AdminTestimonialItem,
    nextStatus: TestimonialStatus,
    action: "publish" | "draft" | "archive",
  ) {
    setBusyAction({ id: item.id, action });
    try {
      const result = await setTestimonialStatusAction(item.id, nextStatus);
      if (result.success) {
        if (editingId === item.id) {
          cancelEditingDetails();
        }
        const successMessage =
          action === "publish"
            ? "Review published."
            : action === "draft"
              ? "Review moved to draft."
              : "Review archived.";
        showAdminSuccessToast(successMessage, `admin-testimonial-${action}`);
        router.refresh();
      } else {
        showAdminErrorToast(result.error, `admin-testimonial-${action}-error`);
      }
    } catch {
      showAdminErrorToast(
        "Could not update the review status right now. Please try again.",
        `admin-testimonial-${action}-error`,
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function handleMove(
    item: AdminTestimonialItem,
    direction: "up" | "down",
  ) {
    setBusyAction({ id: item.id, action: direction });
    try {
      const result = await moveTestimonialAction(item.id, direction);
      if (result.success) {
        pendingFocusRef.current = { id: item.id, preferred: direction };
        setLiveAnnouncement(
          `Moved ${item.name} to position ${result.newPosition} of ${result.total}.`,
        );
        showAdminSuccessToast("Review order updated.", "admin-testimonial-move");
        router.refresh();
      } else {
        showAdminErrorToast(result.error, "admin-testimonial-move-error");
      }
    } catch {
      showAdminErrorToast(
        "Could not reorder the review right now. Please try again.",
        "admin-testimonial-move-error",
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    setBusyAction({ id: targetId, action: "delete" });

    try {
      const result = await deleteTestimonialAction(targetId);
      if (result.success) {
        setDeleteTarget(null);
        showAdminSuccessToast(
          "Review permanently deleted.",
          "admin-testimonial-delete",
        );
        router.refresh();
      } else {
        showAdminErrorToast(result.error, "admin-testimonial-delete-error");
      }
    } catch {
      showAdminErrorToast(
        "Could not delete the review right now. Please try again.",
        "admin-testimonial-delete-error",
      );
    } finally {
      setBusyAction(null);
    }
  }

  const isBusy = busyAction !== null;
  const inputClass =
    "w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm text-foreground focus:border-forest-deep focus:outline-none transition-colors";
  const fieldLabelClass = "eyebrow text-[10px] text-ink-soft block mb-1";

  return (
    <div className="space-y-6">
      {/* Screen-reader position announcement for reorder actions */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {liveAnnouncement}
      </div>

      {/* Status tabs with counts */}
      <div
        role="tablist"
        aria-label="Filter reviews by status"
        className="flex flex-wrap items-center gap-2"
      >
        {TAB_CONFIG.map((tab) => {
          const isActive = activeTab === tab.status;
          const count = counts[tab.status];
          return (
            <button
              key={tab.status}
              type="button"
              role="tab"
              id={`testimonials-tab-${tab.status.toLowerCase()}`}
              aria-selected={isActive}
              aria-controls={`testimonials-panel-${tab.status.toLowerCase()}`}
              onClick={() => setActiveTab(tab.status)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border-[1.5px] px-4 py-1.5 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                isActive
                  ? "border-saffron bg-saffron text-forest-deep hover:bg-saffron/85"
                  : "border-border bg-card text-ink-soft hover:bg-saffron/15 hover:border-saffron-deep hover:text-ink",
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-xs tabular-nums",
                  isActive
                    ? "bg-forest-deep/15 text-forest-deep"
                    : "bg-muted text-ink-soft",
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active tab panel */}
      <div
        role="tabpanel"
        id={`testimonials-panel-${activeTab.toLowerCase()}`}
        aria-labelledby={`testimonials-tab-${activeTab.toLowerCase()}`}
      >
        {visibleItems.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-10 md:p-14 text-center">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-forest-deep">
              <MessageSquareQuote className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-serif text-2xl text-forest-deep">
              {activeTabMeta.emptyTitle}
            </h3>
            <p className="mt-2 mx-auto max-w-md text-sm text-ink-soft leading-relaxed">
              {activeTabMeta.emptyDescription}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleItems.map((item, index) => {
              const isExpanded = Boolean(expandedIds[item.id]);
              const longText = isLongReview(item.text);
              const isThisRowBusy = busyAction?.id === item.id;
              const isFirst = index === 0;
              const isLast = index === visibleItems.length - 1;
              const isEditingThis = editingId === item.id && editDraft !== null;
              const locationDisplay = [item.city, item.country]
                .filter(Boolean)
                .join(", ");

              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="min-w-0 space-y-1 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {activeTab === "APPROVED" && (
                          <span className="inline-flex items-center rounded-full border border-forest-deep/20 bg-forest-deep/10 px-2 py-0.5 font-mono text-xs font-medium text-forest-deep tabular-nums">
                            #{index + 1}
                          </span>
                        )}
                        <h3 className="font-serif text-xl text-forest-deep truncate">
                          {item.name}
                        </h3>
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
                            TESTIMONIAL_STATUS_BADGE_STYLES[item.status],
                          )}
                        >
                          {TESTIMONIAL_STATUS_LABELS[item.status]}
                        </span>
                        {item.status === "PENDING" &&
                          item.source === "WEBSITE" && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-forest-deep/20 bg-secondary px-2.5 py-0.5 text-xs font-medium text-forest-deep">
                              <Globe
                                className="h-3 w-3 shrink-0"
                                aria-hidden="true"
                              />
                              New from website
                            </span>
                          )}
                      </div>

                      {item.affiliation && (
                        <p className="text-xs text-ink-soft leading-relaxed">
                          {item.affiliation}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft">
                        <span>
                          <strong className="font-medium text-foreground">
                            Role:
                          </strong>{" "}
                          {item.role || "—"}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          <strong className="font-medium text-foreground">
                            Event:
                          </strong>{" "}
                          {item.event || "—"}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          <strong className="font-medium text-foreground">
                            Location:
                          </strong>{" "}
                          {locationDisplay || "—"}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          <strong className="font-medium text-foreground">
                            Language:
                          </strong>{" "}
                          {TESTIMONIAL_LANGUAGE_LABELS[item.language]}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft pt-0.5">
                        <span className="inline-flex items-center gap-1.5">
                          <Mail
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          {item.email?.trim() ? (
                            <>
                              <span>{item.email}</span>
                              <span className="text-[11px] italic">
                                (admin only)
                              </span>
                            </>
                          ) : (
                            <span className="italic">no email</span>
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0 text-xs font-mono tabular-nums text-ink-soft">
                      {item.createdAtLabel}
                    </div>
                  </div>

                  {/* Inline edit panel */}
                  {isEditingThis && (
                    <form
                      onSubmit={(e) => handleSaveDetails(e, item)}
                      noValidate
                      aria-label={`Edit review from ${item.name}`}
                      className="rounded-xl border border-forest-deep/20 bg-background/70 p-4 sm:p-5 space-y-4"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div>
                          <label
                            htmlFor={`edit-name-${item.id}`}
                            className={fieldLabelClass}
                          >
                            Name <span className="text-crimson">*</span>
                          </label>
                          <input
                            id={`edit-name-${item.id}`}
                            type="text"
                            value={editDraft.name}
                            maxLength={100}
                            autoFocus
                            disabled={isBusy}
                            onChange={(e) => {
                              setEditDraft({
                                ...editDraft,
                                name: e.target.value,
                              });
                              if (editError) setEditError(null);
                            }}
                            className={inputClass}
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor={`edit-affiliation-${item.id}`}
                            className={fieldLabelClass}
                          >
                            Affiliation
                          </label>
                          <input
                            id={`edit-affiliation-${item.id}`}
                            type="text"
                            value={editDraft.affiliation}
                            maxLength={150}
                            disabled={isBusy}
                            placeholder="Organisation, title, or role subtitle"
                            onChange={(e) => {
                              setEditDraft({
                                ...editDraft,
                                affiliation: e.target.value,
                              });
                              if (editError) setEditError(null);
                            }}
                            className={inputClass}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`edit-role-${item.id}`}
                            className={fieldLabelClass}
                          >
                            Role
                          </label>
                          <Select
                            value={editDraft.role}
                            disabled={isBusy}
                            onValueChange={(value) => {
                              if (value) {
                                setEditDraft({ ...editDraft, role: value });
                                if (editError) setEditError(null);
                              }
                            }}
                          >
                            <SelectTrigger
                              id={`edit-role-${item.id}`}
                              className="w-full h-9 bg-background px-3 text-sm"
                            >
                              <SelectValue>{editDraft.role}</SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              {TESTIMONIAL_ROLES.map((r) => (
                                <SelectItem key={r} value={r}>
                                  {r}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor={`edit-event-${item.id}`}
                            className={fieldLabelClass}
                          >
                            Event or venue
                          </label>
                          <input
                            id={`edit-event-${item.id}`}
                            type="text"
                            value={editDraft.event}
                            maxLength={120}
                            disabled={isBusy}
                            placeholder="e.g. Yaksha Sankranthi, Diwali Bonn"
                            onChange={(e) => {
                              setEditDraft({
                                ...editDraft,
                                event: e.target.value,
                              });
                              if (editError) setEditError(null);
                            }}
                            className={inputClass}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`edit-city-${item.id}`}
                            className={fieldLabelClass}
                          >
                            City
                          </label>
                          <input
                            id={`edit-city-${item.id}`}
                            type="text"
                            value={editDraft.city}
                            maxLength={80}
                            disabled={isBusy}
                            placeholder="e.g. Munich"
                            onChange={(e) => {
                              setEditDraft({
                                ...editDraft,
                                city: e.target.value,
                              });
                              if (editError) setEditError(null);
                            }}
                            className={inputClass}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`edit-country-${item.id}`}
                            className={fieldLabelClass}
                          >
                            Country
                          </label>
                          <input
                            id={`edit-country-${item.id}`}
                            type="text"
                            value={editDraft.country}
                            maxLength={80}
                            disabled={isBusy}
                            placeholder="e.g. Germany"
                            onChange={(e) => {
                              setEditDraft({
                                ...editDraft,
                                country: e.target.value,
                              });
                              if (editError) setEditError(null);
                            }}
                            className={inputClass}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`edit-language-${item.id}`}
                            className={fieldLabelClass}
                          >
                            Language
                          </label>
                          <Select
                            value={editDraft.language}
                            disabled={isBusy}
                            onValueChange={(value) => {
                              if (
                                value === "en" ||
                                value === "de" ||
                                value === "kn"
                              ) {
                                setEditDraft({
                                  ...editDraft,
                                  language: value,
                                });
                                if (editError) setEditError(null);
                              }
                            }}
                          >
                            <SelectTrigger
                              id={`edit-language-${item.id}`}
                              className="w-full h-9 bg-background px-3 text-sm"
                            >
                              <SelectValue>
                                {
                                  TESTIMONIAL_LANGUAGE_LABELS[
                                    editDraft.language
                                  ]
                                }
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              {TESTIMONIAL_LANGUAGES.map((langCode) => (
                                <SelectItem key={langCode} value={langCode}>
                                  {TESTIMONIAL_LANGUAGE_LABELS[langCode]}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="sm:col-span-2 lg:col-span-3">
                          <label
                            id={`edit-text-label-${item.id}`}
                            htmlFor={`edit-text-${item.id}`}
                            className={fieldLabelClass}
                          >
                            Testimonial text{" "}
                            <span className="text-crimson">*</span>
                          </label>
                          <AdminTestimonialTextEditor
                            key={item.id}
                            id={`edit-text-${item.id}`}
                            labelId={`edit-text-label-${item.id}`}
                            value={editDraft.text}
                            lang={editDraft.language}
                            disabled={isBusy}
                            minHeightClass="min-h-[120px]"
                            onChange={(nextText) => {
                              setEditDraft((prev) =>
                                prev ? { ...prev, text: nextText } : prev,
                              );
                              if (editError) setEditError(null);
                            }}
                          />
                        </div>
                      </div>

                      {editError && (
                        <p role="alert" className="text-xs text-crimson">
                          {editError}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          aria-label={`Cancel editing review from ${item.name}`}
                          onClick={cancelEditingDetails}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          variant="forest"
                          size="sm"
                          disabled={isBusy}
                          aria-label={`Save changes for ${item.name}`}
                        >
                          {isThisRowBusy &&
                          busyAction?.action === "editDetails" ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <Check
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          )}
                          Save changes
                        </Button>
                      </div>
                    </form>
                  )}

                  {/* Review body */}
                  {!isEditingThis && (
                    <div className="rounded-xl border border-border bg-background/60 p-4 text-sm text-foreground leading-relaxed">
                      <div
                        lang={item.language}
                        style={
                          item.language === "kn"
                            ? {
                                fontFamily:
                                  'var(--font-manrope), "Noto Sans Kannada", "Tunga", "Nirmala UI", sans-serif',
                              }
                            : undefined
                        }
                        className={cn(
                          "space-y-2.5",
                          longText && !isExpanded && "line-clamp-4",
                        )}
                      >
                        <FormattedTestimonialText
                          text={item.text}
                          mode="paragraphs"
                        />
                      </div>
                      {longText && (
                        <button
                          type="button"
                          onClick={() => toggleExpanded(item.id)}
                          aria-expanded={isExpanded}
                          aria-label={
                            isExpanded
                              ? `Show less of ${item.name}'s review`
                              : `Show more of ${item.name}'s review`
                          }
                          className="mt-2 text-xs font-medium text-forest-deep hover:underline underline-offset-4 cursor-pointer"
                        >
                          {isExpanded ? "Show less" : "Show more"}
                        </button>
                      )}
                    </div>
                  )}

                  {/* Row actions */}
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    {activeTab === "PENDING" && (
                      <>
                        <Button
                          type="button"
                          variant="forest"
                          size="sm"
                          disabled={isBusy}
                          aria-label={`Publish review from ${item.name}`}
                          onClick={() =>
                            handleStatusChange(item, "APPROVED", "publish")
                          }
                        >
                          {isThisRowBusy && busyAction?.action === "publish" ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          Publish
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          aria-label={`Archive review from ${item.name}`}
                          onClick={() =>
                            handleStatusChange(item, "REJECTED", "archive")
                          }
                        >
                          {isThisRowBusy && busyAction?.action === "archive" ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <Archive
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          )}
                          Archive
                        </Button>
                      </>
                    )}

                    {activeTab === "APPROVED" && (
                      <>
                        <Button
                          ref={(el) => {
                            const key = `${item.id}:up`;
                            if (el) {
                              moveButtonRefs.current.set(key, el);
                            } else {
                              moveButtonRefs.current.delete(key);
                            }
                          }}
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isFirst || isBusy}
                          aria-label={`Move ${item.name} up`}
                          onClick={() => handleMove(item, "up")}
                        >
                          {isThisRowBusy && busyAction?.action === "up" ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <ArrowUp
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          )}
                          Move up
                        </Button>
                        <Button
                          ref={(el) => {
                            const key = `${item.id}:down`;
                            if (el) {
                              moveButtonRefs.current.set(key, el);
                            } else {
                              moveButtonRefs.current.delete(key);
                            }
                          }}
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isLast || isBusy}
                          aria-label={`Move ${item.name} down`}
                          onClick={() => handleMove(item, "down")}
                        >
                          {isThisRowBusy && busyAction?.action === "down" ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <ArrowDown
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          )}
                          Move down
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          aria-label={`Move review from ${item.name} to draft`}
                          onClick={() =>
                            handleStatusChange(item, "PENDING", "draft")
                          }
                        >
                          {isThisRowBusy && busyAction?.action === "draft" ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <FileEdit
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          )}
                          Move to draft
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          aria-label={`Archive review from ${item.name}`}
                          onClick={() =>
                            handleStatusChange(item, "REJECTED", "archive")
                          }
                        >
                          {isThisRowBusy && busyAction?.action === "archive" ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <Archive
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          )}
                          Archive
                        </Button>
                      </>
                    )}

                    {activeTab === "REJECTED" && (
                      <>
                        <Button
                          type="button"
                          variant="forest"
                          size="sm"
                          disabled={isBusy}
                          aria-label={`Publish review from ${item.name}`}
                          onClick={() =>
                            handleStatusChange(item, "APPROVED", "publish")
                          }
                        >
                          {isThisRowBusy && busyAction?.action === "publish" ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          Publish
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          aria-label={`Move review from ${item.name} to draft`}
                          onClick={() =>
                            handleStatusChange(item, "PENDING", "draft")
                          }
                        >
                          {isThisRowBusy && busyAction?.action === "draft" ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <FileEdit
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          )}
                          Move to draft
                        </Button>
                      </>
                    )}

                    {!isEditingThis && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        aria-label={`Edit review from ${item.name}`}
                        onClick={() => startEditingDetails(item)}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isBusy}
                      aria-label={`Delete review from ${item.name}`}
                      className="text-crimson hover:bg-crimson/10 hover:text-crimson border-crimson/70 focus-visible:ring-crimson"
                      onClick={() => setDeleteTarget(item)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Permanent delete confirmation dialog */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && busyAction?.action !== "delete") {
            setDeleteTarget(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete review permanently?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the review from{" "}
              <span className="font-medium text-foreground">
                {deleteTarget?.name}
              </span>{" "}
              (including any stored email address, for GDPR erasure requests).
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busyAction?.action === "delete"}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              type="button"
              variant="destructive"
              disabled={busyAction?.action === "delete"}
              onClick={handleConfirmDelete}
            >
              {busyAction?.action === "delete" ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  Deleting…
                </>
              ) : (
                "Delete review"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
