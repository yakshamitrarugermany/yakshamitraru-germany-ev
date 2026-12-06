"use client";

import {
  deleteArtistAction,
  moveArtistAction,
} from "@/app/admin/(dashboard)/artists/actions";
import { CloudinaryImage } from "@/components/site/CloudinaryImage";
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
import { showAdminErrorToast, showAdminSuccessToast } from "@/lib/admin-toast";
import { getArtistInitials } from "@/lib/artists-utils";
import {
  ArrowDown,
  ArrowUp,
  Loader2,
  Pencil,
  Plus,
  Star,
  Trash2,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export interface AdminArtistRow {
  id: string;
  name: string;
  slug: string;
  mainRole: string;
  shortDescription: string | null;
  photoUrl: string | null;
  photoAlt: string | null;
  featured: boolean;
  sortOrder: number;
  eventCount: number;
}

interface AdminArtistsManagerProps {
  artists: AdminArtistRow[];
}

export function AdminArtistsManager({ artists }: AdminArtistsManagerProps) {
  const router = useRouter();
  const [busyAction, setBusyAction] = useState<{
    id: string;
    action: "up" | "down" | "delete";
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminArtistRow | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  const moveButtonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const pendingFocusRef = useRef<{
    id: string;
    preferred: "up" | "down";
  } | null>(null);

  const orderKey = artists.map((artist) => artist.id).join(",");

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

  async function handleMove(artist: AdminArtistRow, direction: "up" | "down") {
    setBusyAction({ id: artist.id, action: direction });
    try {
      const result = await moveArtistAction(artist.id, direction);
      if (result.success) {
        pendingFocusRef.current = { id: artist.id, preferred: direction };
        setLiveAnnouncement(
          `Moved ${artist.name} to position ${result.newPosition} of ${result.total}.`,
        );
        showAdminSuccessToast("Artist order updated.", "admin-artist-move");
        router.refresh();
      } else {
        showAdminErrorToast(result.error, "admin-artist-move-error");
      }
    } catch {
      showAdminErrorToast(
        "Could not reorder the artist right now. Please try again.",
        "admin-artist-move-error",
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
      const result = await deleteArtistAction(targetId);
      if (result.success) {
        setDeleteTarget(null);
        showAdminSuccessToast("Artist deleted.", "admin-artist-delete");
        router.refresh();
      } else {
        showAdminErrorToast(result.error, "admin-artist-delete-error");
      }
    } catch {
      showAdminErrorToast(
        "Could not delete the artist right now. Please try again.",
        "admin-artist-delete-error",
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

      {artists.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-10 md:p-14 text-center">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-forest-deep">
            <Users className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="mt-4 font-serif text-2xl text-forest-deep">
            No artists yet
          </h3>
          <p className="mt-2 mx-auto max-w-md text-sm text-ink-soft leading-relaxed">
            Add ensemble members here to manage their profiles, display order,
            featured spotlight, and event links.
          </p>
          <div className="mt-6 flex justify-center">
            <Button asChild variant="forest">
              <Link href="/admin/artists/new">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add artist
              </Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {artists.map((artist, index) => {
            const isFirst = index === 0;
            const isLast = index === artists.length - 1;
            const isThisRowBusy = busyAction?.id === artist.id;
            const initials = getArtistInitials(artist.name);

            return (
              <article
                key={artist.id}
                className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                  <div className="relative h-16 w-16 sm:h-20 sm:w-20 shrink-0 overflow-hidden rounded-xl border border-border bg-secondary">
                    {artist.photoUrl ? (
                      <CloudinaryImage
                        src={artist.photoUrl}
                        alt={artist.photoAlt?.trim() || artist.name}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="grid h-full w-full place-items-center font-serif text-xl sm:text-2xl text-forest-deep"
                      >
                        {initials}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-full border border-forest-deep/20 bg-forest-deep/10 px-2 py-0.5 font-mono text-xs font-medium text-forest-deep tabular-nums">
                        #{index + 1}
                      </span>
                      <h3 className="font-serif text-xl text-forest-deep truncate">
                        {artist.name}
                      </h3>
                      {artist.featured && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-saffron/40 bg-saffron/20 px-2.5 py-0.5 text-xs font-medium text-forest-deep">
                          <Star
                            className="h-3 w-3 fill-current"
                            aria-hidden="true"
                          />
                          Featured
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft">
                      <span className="font-medium text-foreground">
                        {artist.mainRole}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">/{artist.slug}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {artist.eventCount}{" "}
                        {artist.eventCount === 1 ? "event credit" : "event credits"}
                      </span>
                    </div>

                    {artist.shortDescription && (
                      <p className="text-xs text-ink-soft line-clamp-2 leading-relaxed">
                        {artist.shortDescription}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                  <Button
                    ref={(el) => {
                      const key = `${artist.id}:up`;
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
                    aria-label={`Move ${artist.name} up`}
                    onClick={() => handleMove(artist, "up")}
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
                      const key = `${artist.id}:down`;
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
                    aria-label={`Move ${artist.name} down`}
                    onClick={() => handleMove(artist, "down")}
                  >
                    {isThisRowBusy && busyAction?.action === "down" ? (
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    Down
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/admin/artists/${artist.id}/edit`}>
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isBusy}
                    aria-label={`Delete ${artist.name}`}
                    className="text-crimson hover:bg-crimson/10 hover:text-crimson border-crimson/70 focus-visible:ring-crimson"
                    onClick={() => setDeleteTarget(artist)}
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
            <AlertDialogTitle>Delete artist?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove{" "}
              <span className="font-medium text-foreground">
                {deleteTarget?.name}
              </span>{" "}
              and delete their uploaded Cloudinary portrait if one exists. Their
              name and role credits on existing events will remain preserved.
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
                "Delete artist"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
