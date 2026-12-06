"use client";

import {
  deleteMilestoneAction,
  moveMilestoneAction,
  setMilestoneStatusAction,
} from "@/app/admin/(dashboard)/our-journey/actions";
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
import type { PostStatus } from "@/generated/prisma/enums";
import { showAdminErrorToast, showAdminSuccessToast } from "@/lib/admin-toast";
import {
  MILESTONE_STATUS_BADGE_STYLES,
  MILESTONE_STATUS_LABELS,
} from "@/lib/milestones-utils";
import { cn } from "@/lib/utils";
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Check,
  Compass,
  FileEdit,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export interface AdminMilestoneRow {
  id: string;
  dateLabel: string;
  title: string;
  description: string;
  status: PostStatus;
  sortOrder: number;
}

type StatusFilter = "ALL" | PostStatus;

interface AdminMilestonesManagerProps {
  milestones: AdminMilestoneRow[];
}

const FILTER_TABS: Array<{ value: StatusFilter; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "PUBLISHED", label: "Published" },
  { value: "DRAFT", label: "Draft" },
  { value: "ARCHIVED", label: "Archived" },
];

export function AdminMilestonesManager({
  milestones,
}: AdminMilestonesManagerProps) {
  const router = useRouter();
  const [activeFilter, setActiveFilter] = useState<StatusFilter>("ALL");
  const [busyAction, setBusyAction] = useState<{
    id: string;
    action: "up" | "down" | "status" | "delete";
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminMilestoneRow | null>(
    null,
  );
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  const moveButtonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const pendingFocusRef = useRef<{
    id: string;
    preferred: "up" | "down";
  } | null>(null);

  const orderKey = milestones.map((m) => m.id).join(",");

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
  }, [orderKey]);

  const counts: Record<StatusFilter, number> = {
    ALL: milestones.length,
    PUBLISHED: milestones.filter((m) => m.status === "PUBLISHED").length,
    DRAFT: milestones.filter((m) => m.status === "DRAFT").length,
    ARCHIVED: milestones.filter((m) => m.status === "ARCHIVED").length,
  };

  const visibleMilestones =
    activeFilter === "ALL"
      ? milestones
      : milestones.filter((m) => m.status === activeFilter);

  const globalIndexById = new Map(
    milestones.map((m, idx) => [m.id, idx] as const),
  );

  async function handleMove(
    milestone: AdminMilestoneRow,
    direction: "up" | "down",
  ) {
    setBusyAction({ id: milestone.id, action: direction });
    try {
      const result = await moveMilestoneAction(milestone.id, direction);
      if (result.success) {
        pendingFocusRef.current = { id: milestone.id, preferred: direction };
        setLiveAnnouncement(
          `Moved "${milestone.title}" to position ${result.newPosition} of ${result.total}.`,
        );
        showAdminSuccessToast(
          "Milestone order updated.",
          "admin-milestone-move",
        );
        router.refresh();
      } else {
        showAdminErrorToast(result.error, "admin-milestone-move-error");
      }
    } catch {
      showAdminErrorToast(
        "Could not reorder the milestone right now. Please try again.",
        "admin-milestone-move-error",
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function handleStatusChange(
    milestone: AdminMilestoneRow,
    nextStatus: PostStatus,
  ) {
    setBusyAction({ id: milestone.id, action: "status" });
    try {
      const result = await setMilestoneStatusAction(milestone.id, nextStatus);
      if (result.success) {
        const toastMsg =
          nextStatus === "PUBLISHED"
            ? "Milestone published."
            : nextStatus === "DRAFT"
              ? "Milestone moved to draft."
              : "Milestone archived.";
        setLiveAnnouncement(`"${milestone.title}" is now ${MILESTONE_STATUS_LABELS[nextStatus]}.`);
        showAdminSuccessToast(toastMsg, "admin-milestone-status");
        router.refresh();
      } else {
        showAdminErrorToast(result.error, "admin-milestone-status-error");
      }
    } catch {
      showAdminErrorToast(
        "Could not update milestone status right now. Please try again.",
        "admin-milestone-status-error",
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
      const result = await deleteMilestoneAction(targetId);
      if (result.success) {
        setDeleteTarget(null);
        showAdminSuccessToast("Milestone deleted.", "admin-milestone-delete");
        router.refresh();
      } else {
        showAdminErrorToast(result.error, "admin-milestone-delete-error");
      }
    } catch {
      showAdminErrorToast(
        "Could not delete the milestone right now. Please try again.",
        "admin-milestone-delete-error",
      );
    } finally {
      setBusyAction(null);
    }
  }

  const isBusy = busyAction !== null;

  return (
    <div className="space-y-4">
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {liveAnnouncement}
      </div>

      {/* Status filter tabs */}
      <div
        role="tablist"
        aria-label="Filter milestones by status"
        className="flex flex-wrap items-center gap-2"
      >
        {FILTER_TABS.map((tab) => {
          const isActive = activeFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveFilter(tab.value)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                isActive
                  ? "border-forest-deep bg-forest-deep text-cream"
                  : "border-border bg-card text-foreground hover:border-saffron-deep/60 hover:bg-saffron/10",
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[11px] tabular-nums",
                  isActive
                    ? "bg-cream/15 text-cream"
                    : "bg-secondary text-ink-soft",
                )}
              >
                {counts[tab.value]}
              </span>
            </button>
          );
        })}
      </div>

      {activeFilter !== "ALL" && milestones.length > 1 && (
        <p className="text-xs text-ink-soft">
          Switch to the <strong className="font-medium text-foreground">All</strong>{" "}
          tab to reorder milestones along the full timeline.
        </p>
      )}

      {visibleMilestones.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-10 md:p-14 text-center">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-forest-deep">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="mt-4 font-serif text-2xl text-forest-deep">
            {activeFilter === "ALL"
              ? "No milestones yet"
              : `No ${MILESTONE_STATUS_LABELS[activeFilter].toLowerCase()} milestones`}
          </h3>
          <p className="mt-2 mx-auto max-w-md text-sm text-ink-soft leading-relaxed">
            {activeFilter === "ALL"
              ? "Add timeline milestones here to manage the journey shown on the public Our Journey page."
              : "Milestones matching this status will appear here."}
          </p>
          {activeFilter === "ALL" && (
            <div className="mt-6 flex justify-center">
              <Button asChild variant="forest">
                <Link href="/admin/our-journey/new">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add milestone
                </Link>
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {visibleMilestones.map((milestone) => {
            const globalIndex = globalIndexById.get(milestone.id) ?? 0;
            const isFirst = globalIndex === 0;
            const isLast = globalIndex === milestones.length - 1;
            const isThisRowBusy = busyAction?.id === milestone.id;

            return (
              <article
                key={milestone.id}
                className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-full border border-forest-deep/20 bg-forest-deep/10 px-2 py-0.5 font-mono text-xs font-medium text-forest-deep tabular-nums">
                        #{globalIndex + 1}
                      </span>
                      <span className="inline-flex items-center rounded-full border border-[#B8863B] bg-[#FAF6EE] px-2.5 py-0.5 font-serif text-sm font-semibold tabular-nums text-[#7A1F2B]">
                        {milestone.dateLabel}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
                          MILESTONE_STATUS_BADGE_STYLES[milestone.status],
                        )}
                      >
                        {MILESTONE_STATUS_LABELS[milestone.status]}
                      </span>
                    </div>

                    <h3 className="font-serif text-xl text-forest-deep leading-snug break-words">
                      {milestone.title}
                    </h3>

                    <p className="text-sm text-ink-soft leading-relaxed whitespace-pre-line break-words">
                      {milestone.description}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                    {activeFilter === "ALL" && (
                      <>
                        <Button
                          ref={(el) => {
                            const key = `${milestone.id}:up`;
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
                          aria-label={`Move ${milestone.title} up`}
                          onClick={() => handleMove(milestone, "up")}
                        >
                          {isThisRowBusy && busyAction?.action === "up" ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          Up
                        </Button>
                        <Button
                          ref={(el) => {
                            const key = `${milestone.id}:down`;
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
                          aria-label={`Move ${milestone.title} down`}
                          onClick={() => handleMove(milestone, "down")}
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
                          Down
                        </Button>
                      </>
                    )}

                    {milestone.status !== "PUBLISHED" && (
                      <Button
                        type="button"
                        variant="forest"
                        size="sm"
                        disabled={isBusy}
                        onClick={() =>
                          handleStatusChange(milestone, "PUBLISHED")
                        }
                      >
                        {isThisRowBusy && busyAction?.action === "status" ? (
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        Publish
                      </Button>
                    )}

                    {milestone.status !== "DRAFT" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(milestone, "DRAFT")}
                      >
                        <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
                        Move to draft
                      </Button>
                    )}

                    {milestone.status !== "ARCHIVED" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() =>
                          handleStatusChange(milestone, "ARCHIVED")
                        }
                      >
                        <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                        Archive
                      </Button>
                    )}

                    <Button asChild variant="outline" size="sm">
                      <Link href={`/admin/our-journey/${milestone.id}/edit`}>
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </Link>
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isBusy}
                      aria-label={`Delete ${milestone.title}`}
                      className="text-crimson hover:bg-crimson/10 hover:text-crimson border-crimson/70 focus-visible:ring-crimson"
                      onClick={() => setDeleteTarget(milestone)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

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
            <AlertDialogTitle>Delete milestone?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove{" "}
              <span className="font-medium text-foreground">
                {deleteTarget?.dateLabel} — {deleteTarget?.title}
              </span>{" "}
              from the timeline. This action cannot be undone.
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
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Deleting…
                </>
              ) : (
                "Delete milestone"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
