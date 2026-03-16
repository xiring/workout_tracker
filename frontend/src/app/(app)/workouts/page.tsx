"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Dumbbell,
  Loader2,
  ChevronRight,
  Search,
  ChevronLeft,
  Plus,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { EmptyState } from "@/components/EmptyState";
import { PullToRefresh } from "@/components/PullToRefresh";
import { ListSkeleton, Skeleton } from "@/components/Skeleton";
import { api, type WorkoutListItem } from "@/lib/api";

const PAGE_SIZE = 10;

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function WorkoutsPage() {
  const { token } = useAuth();
  const [data, setData] = useState<{ items: WorkoutListItem[]; total: number } | null>(null);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchWorkouts = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await api.getWorkouts(token, {
        skip: page * PAGE_SIZE,
        limit: PAGE_SIZE,
        search: search || undefined,
      });
      setData({ items: res.items, total: res.total });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [token, page, search]);

  useEffect(() => {
    fetchWorkouts();
  }, [fetchWorkouts]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(0);
  }

  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 0;

  if (loading && !data) {
    return (
      <div>
        <Skeleton className="mb-8 h-8 w-32" />
        <ListSkeleton rows={8} />
      </div>
    );
  }

  return (
    <PullToRefresh onRefresh={fetchWorkouts}>
    <div>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold text-fg">Workouts</h1>
        <Link
          href="/log"
          className="flex min-h-[44px] w-fit items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2 font-medium text-white transition hover:opacity-90"
        >
          <Plus className="h-5 w-5" />
          Log Workout
        </Link>
      </div>

      {error && (
        <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700 dark:bg-red-950/50 dark:text-red-400">{error}</div>
      )}

      <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
        <form onSubmit={handleSearch} className="flex min-w-0 flex-1 gap-2 sm:flex-initial">
          <div className="relative min-w-0 flex-1 sm:w-56 sm:flex-initial">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search workouts..."
              className="w-full min-w-0 rounded-lg border border-default py-2 pl-9 pr-4 text-fg placeholder:text-fg-subtle sm:w-56"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] shrink-0 rounded-lg bg-muted px-4 py-2 text-sm font-medium text-fg hover:opacity-90"
          >
            Filter
          </button>
        </form>
        {search && (
          <button
            onClick={() => {
              setSearch("");
              setSearchInput("");
              setPage(0);
            }}
            className="text-sm text-link hover:underline"
          >
            Clear filter
          </button>
        )}
      </div>

      <div className="rounded-xl glass">
        <h2 className="border-b border-default px-4 py-3 font-semibold text-fg-muted">
          Your workouts {data && `(${data.total})`}
        </h2>
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-link" />
          </div>
        ) : !data || !data.items || data.items.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Dumbbell}
              title={search ? "No workouts match your search" : "No workouts yet"}
              description={
                search
                  ? "Try a different search term or clear the filter to see all workouts."
                  : "Log your first workout to start building your history. You can add exercises, sets, and track your progress over time."
              }
              action={!search ? { label: "Log Workout", href: "/log" } : undefined}
              secondaryAction={search ? undefined : { label: "Add Exercises", href: "/exercises" }}
            />
          </div>
        ) : (
          <>
            <ul className="divide-y divide-stone-200 dark:divide-stone-700">
              {(data.items ?? []).map((w) => (
                <li key={w.id}>
                  <Link
                    href={`/workouts/${w.id}`}
                    className="flex items-center justify-between gap-4 px-4 py-4 transition hover:bg-stone-50 dark:hover:bg-stone-800/50"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-accent-muted">
                        <Dumbbell className="h-6 w-6 text-accent-muted" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-fg">
                          {w.name || "Workout"}
                        </h3>
                        <p className="text-sm text-fg-muted">
                          {formatDate(w.started_at)} · {w.set_count} sets
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-fg-subtle" />
                  </Link>
                </li>
              ))}
            </ul>
            {totalPages > 1 && (
              <div className="flex flex-col gap-3 border-t border-default px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-fg-muted">
                  Page {page + 1} of {totalPages}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    disabled={page === 0}
                    className="min-h-[44px] flex-1 rounded-lg border border-default px-3 py-2 text-sm font-medium text-fg disabled:opacity-50 hover:bg-muted sm:flex-initial"
                  >
                    <span className="flex items-center justify-center gap-1">
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </span>
                  </button>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                    disabled={page >= totalPages - 1}
                    className="min-h-[44px] flex-1 rounded-lg border border-default px-3 py-2 text-sm font-medium text-fg disabled:opacity-50 hover:bg-muted sm:flex-initial"
                  >
                    <span className="flex items-center justify-center gap-1">
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </span>
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
    </PullToRefresh>
  );
}
