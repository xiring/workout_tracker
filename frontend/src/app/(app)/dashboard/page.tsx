"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Dumbbell, Loader2, ChevronRight, TrendingUp, Target } from "lucide-react";
import { QuickLogModal } from "@/components/QuickLogModal";
import { useAuth } from "@/context/AuthContext";
import { EmptyState } from "@/components/EmptyState";
import { DashboardSkeleton } from "@/components/Skeleton";
import { getGoals } from "@/lib/goals";
import { api, type WorkoutListItem, type ProgressStats } from "@/lib/api";

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export default function DashboardPage() {
  const { token } = useAuth();
  const [workouts, setWorkouts] = useState<WorkoutListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [progress, setProgress] = useState<ProgressStats | null>(null);
  const [goals, setGoals] = useState(() => getGoals());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quickLogOpen, setQuickLogOpen] = useState(false);

  useEffect(() => {
    if (!token) return;
    Promise.all([
      api.getWorkouts(token, { skip: 0, limit: 5 }),
      api.getProgressStats(token, 2),
    ])
      .then(([workoutsRes, stats]) => {
        setWorkouts(workoutsRes?.items ?? []);
        setTotal(workoutsRes?.total ?? 0);
        setProgress(stats);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    setGoals(getGoals());
  }, []);

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (error) {
    return (
      <div className="rounded-lg bg-red-50 p-4 text-red-700 dark:bg-red-950/50 dark:text-red-400">{error}</div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-fg">Dashboard</h1>
        <button
          type="button"
          onClick={() => setQuickLogOpen(true)}
          className="rounded-lg border border-default px-4 py-2 text-sm font-medium text-fg transition hover:bg-muted"
        >
          Quick log
        </button>
      </div>

      <QuickLogModal
        open={quickLogOpen}
        onClose={() => setQuickLogOpen(false)}
        onSaved={() => {
          if (!token) return;
          Promise.all([
            api.getWorkouts(token, { skip: 0, limit: 5 }),
            api.getProgressStats(token, 2),
          ]).then(([workoutsRes, stats]) => {
            setWorkouts(workoutsRes?.items ?? []);
            setTotal(workoutsRes?.total ?? 0);
            setProgress(stats);
          });
        }}
      />

      <div className="mb-8 grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Link
          href="/workouts"
          className="flex items-center gap-4 rounded-xl p-6 glass transition hover:bg-white/80 dark:hover:bg-stone-800/50"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-accent-muted">
            <Dumbbell className="h-7 w-7 text-accent-muted" />
          </div>
          <div>
            <p className="text-sm font-medium text-fg-muted">Total workouts</p>
            <p className="text-2xl font-bold text-fg">{total}</p>
          </div>
          <ChevronRight className="ml-auto h-5 w-5 text-fg-subtle" />
        </Link>
        <Link
          href="/log"
          className="flex items-center gap-4 rounded-xl p-6 glass transition hover:bg-white/80 dark:hover:bg-stone-800/50"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-accent-muted">
            <Plus className="h-7 w-7 text-accent-muted" />
          </div>
          <div>
            <p className="text-sm font-medium text-fg-muted">Log workout</p>
            <p className="text-lg font-semibold text-fg">Add new</p>
          </div>
          <ChevronRight className="ml-auto h-5 w-5 text-fg-subtle" />
        </Link>
        <Link
          href="/progress"
          className="flex items-center gap-4 rounded-xl p-6 glass transition hover:bg-white/80 dark:hover:bg-stone-800/50"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-accent-muted">
            <TrendingUp className="h-7 w-7 text-accent-muted" />
          </div>
          <div>
            <p className="text-sm font-medium text-fg-muted">Progress</p>
            <p className="text-lg font-semibold text-fg">Track PRs</p>
          </div>
          <ChevronRight className="ml-auto h-5 w-5 text-fg-subtle" />
        </Link>
      </div>

      {(goals.workouts_per_week != null || goals.target_weight_kg != null) ? (
        <div className="mb-8 rounded-xl p-6 glass">
          <h2 className="mb-4 flex items-center gap-2 font-semibold text-fg">
            <Target className="h-5 w-5" />
            Goals
          </h2>
          <div className="flex flex-wrap gap-6">
            {goals.workouts_per_week != null && progress && (
              <div>
                <p className="text-sm text-fg-muted">Workouts this week</p>
                <p className="text-xl font-bold text-fg">
                  {progress.weekly_workouts[progress.weekly_workouts.length - 1]?.count ?? 0}
                  <span className="text-base font-normal text-fg-muted">
                    {" "}/ {goals.workouts_per_week} target
                  </span>
                </p>
              </div>
            )}
            {goals.target_weight_kg != null && (
              <div>
                <p className="text-sm text-fg-muted">Target weight</p>
                <p className="text-xl font-bold text-fg">
                  {goals.target_weight_kg} kg
                </p>
              </div>
            )}
          </div>
          <Link
            href="/profile#goals"
            className="mt-4 inline-block text-sm font-medium text-link hover:underline"
          >
            Edit goals
          </Link>
        </div>
      ) : (
        <div className="mb-8 rounded-xl p-6 glass">
          <h2 className="mb-2 flex items-center gap-2 font-semibold text-fg">
            <Target className="h-5 w-5" />
            Goals
          </h2>
          <p className="mb-4 text-sm text-fg-muted">
            Set workout and weight targets to track your progress.
          </p>
          <Link
            href="/profile#goals"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
          >
            Add goals
          </Link>
        </div>
      )}

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-fg-muted">Recent workouts</h2>
        {total > 0 && (
          <Link
            href="/workouts"
            className="text-sm font-medium text-link hover:underline"
          >
            View all
          </Link>
        )}
      </div>

      {(workouts ?? []).length === 0 ? (
        <EmptyState
          icon={Dumbbell}
          title="No workouts yet"
          description="Log your first workout to start tracking your progress. You can add exercises and record sets with weight and reps."
          action={{ label: "Log Workout", href: "/log" }}
          secondaryAction={{ label: "View Exercises", href: "/exercises" }}
        />
      ) : (
        <ul className="space-y-2">
          {(workouts ?? []).map((w) => (
            <li key={w.id}>
              <Link
                href={`/workouts/${w.id}`}
                className="flex items-center justify-between rounded-xl p-4 glass-subtle transition hover:bg-white/70 dark:hover:bg-stone-800/50"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent-muted">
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
                <ChevronRight className="h-5 w-5 text-fg-subtle" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
