"use client";

import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import { TrendingUp, Trophy, Calendar, Loader2, Flame } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { EmptyState } from "@/components/EmptyState";
import { Skeleton } from "@/components/Skeleton";
import { api, type ProgressStats } from "@/lib/api";

const CHART_COLOR = "#5E91E2";
const CHART_COLOR_ALT = "#93CC6D";

function formatWeekLabel(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatDuration(sec: number): string {
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const remainder = mins % 60;
  return remainder ? `${hrs}h ${remainder}m` : `${hrs}h`;
}

export default function ProgressPage() {
  const { token } = useAuth();
  const [stats, setStats] = useState<ProgressStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return;
    api
      .getProgressStats(token, 12)
      .then(setStats)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg bg-red-50 p-4 text-red-700">{error}</div>
    );
  }

  if (!stats) return null;

  const chartWorkouts = stats.weekly_workouts.map((w) => ({
    week: formatWeekLabel(w.week_start),
    workouts: w.count,
    full: w.week_start,
  }));
  const chartVolume = stats.weekly_volume.map((v) => ({
    week: formatWeekLabel(v.week_start),
    volume: Math.round(v.volume),
    cardio: Math.round(v.duration_seconds / 60),
    full: v.week_start,
  }));

  const strengthExercises = stats.exercise_stats.filter(
    (e) => e.max_weight > 0 || e.max_reps > 0 || e.max_volume > 0
  );
  const cardioExercises = stats.exercise_stats.filter(
    (e) => e.total_duration_seconds > 0
  );

  return (
    <div>
      <h1 className="mb-8 text-2xl font-bold text-fg">Progress Tracker</h1>

      {stats.total_workouts === 0 ? (
        <EmptyState
          icon={TrendingUp}
          title="No progress data yet"
          description="Log workouts to see your personal records, weekly volume charts, and cardio totals. Your progress will appear here once you have at least one workout."
          action={{ label: "Log Workout", href: "/log" }}
          secondaryAction={{ label: "View Workouts", href: "/workouts" }}
        />
      ) : (
        <div className="space-y-8">
          {/* Summary cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl p-6 glass">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-muted">
                  <Calendar className="h-6 w-6 text-accent-muted" />
                </div>
                <div>
                  <p className="text-sm font-medium text-fg-muted">
                    Workouts (12 weeks)
                  </p>
                  <p className="text-2xl font-bold text-fg">
                    {stats.total_workouts}
                  </p>
                </div>
              </div>
            </div>
            <div className="rounded-xl p-6 glass">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-muted">
                  <Trophy className="h-6 w-6 text-accent-muted" />
                </div>
                <div>
                  <p className="text-sm font-medium text-fg-muted">
                    Exercises tracked
                  </p>
                  <p className="text-2xl font-bold text-fg">
                    {stats.exercise_stats.length}
                  </p>
                </div>
              </div>
            </div>
            {(stats.streak_days ?? 0) > 0 && (
              <div className="rounded-xl p-6 glass">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-100 dark:bg-orange-950/50">
                    <Flame className="h-6 w-6 text-orange-500" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-fg-muted">
                      Streak
                    </p>
                    <p className="text-2xl font-bold text-fg">
                      {stats.streak_days} day{stats.streak_days !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Workouts per week */}
          <div className="rounded-xl p-6 glass">
            <h2 className="mb-2 flex items-center gap-2 font-semibold text-fg">
              <Calendar className="h-5 w-5" />
              Workouts per week
            </h2>
            <p className="mb-4 text-sm text-fg-muted">
              Frequency over the last 12 weeks
            </p>
            <div className="h-48 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartWorkouts} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.5} />
                  <XAxis
                    dataKey="week"
                    tick={{ fontSize: 11, fill: "var(--color-fg-subtle)" }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "var(--color-fg-subtle)" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--color-surface-elevated)",
                      border: "1px solid var(--color-border)",
                      borderRadius: "8px",
                    }}
                    labelStyle={{ color: "var(--color-fg)" }}
                    formatter={(value: unknown) => [
                      `${Number(value ?? 0)} workout${Number(value ?? 0) !== 1 ? "s" : ""}`,
                      "Workouts",
                    ]}
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.full
                        ? formatWeekLabel(payload[0].payload.full)
                        : ""
                    }
                  />
                  <Bar dataKey="workouts" fill={CHART_COLOR} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Volume & cardio - line chart + bar */}
          <div className="rounded-xl p-6 glass">
            <h2 className="mb-2 flex items-center gap-2 font-semibold text-fg">
              <TrendingUp className="h-5 w-5" />
              Volume & cardio over time
            </h2>
            <p className="mb-4 text-sm text-fg-muted">
              Weekly volume (kg) and cardio (min)
            </p>
            <div className="h-56 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartVolume} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.5} />
                  <XAxis
                    dataKey="week"
                    tick={{ fontSize: 11, fill: "var(--color-fg-subtle)" }}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="left"
                    tick={{ fontSize: 11, fill: "var(--color-fg-subtle)" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : String(v))}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fontSize: 11, fill: "var(--color-fg-subtle)" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--color-surface-elevated)",
                      border: "1px solid var(--color-border)",
                      borderRadius: "8px",
                    }}
                    labelStyle={{ color: "var(--color-fg)" }}
                    formatter={(value: unknown, name?: unknown) => {
                      const v = Number(value ?? 0);
                      const isVolume = String(name) === "volume";
                      return [
                        isVolume ? `${v.toLocaleString()} kg` : `${v} min`,
                        isVolume ? "Volume" : "Cardio",
                      ];
                    }}
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.full
                        ? formatWeekLabel(payload[0].payload.full)
                        : ""
                    }
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="volume"
                    stroke={CHART_COLOR}
                    strokeWidth={2}
                    dot={{ fill: CHART_COLOR, r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="cardio"
                    stroke={CHART_COLOR_ALT}
                    strokeWidth={2}
                    dot={{ fill: CHART_COLOR_ALT, r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Personal records - strength */}
          {strengthExercises.length > 0 && (
            <div className="rounded-xl p-6 glass">
              <h2 className="mb-4 flex items-center gap-2 font-semibold text-fg">
                <Trophy className="h-5 w-5" />
                Personal records (strength)
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-fg">
                  <thead>
                    <tr className="border-b border-default text-left text-fg-muted">
                      <th className="pb-2 font-semibold">Exercise</th>
                      <th className="pb-2 font-semibold">Max weight</th>
                      <th className="pb-2 font-semibold">Max reps</th>
                      <th className="pb-2 font-semibold">Est. 1RM</th>
                      <th className="pb-2 font-semibold">Best set volume</th>
                      <th className="pb-2 font-semibold">Workouts</th>
                    </tr>
                  </thead>
                  <tbody>
                    {strengthExercises.map((e) => (
                      <tr
                        key={e.exercise_id}
                        className="border-b border-stone-200 dark:border-stone-700 last:border-0"
                      >
                        <td className="py-3 font-medium text-fg">
                          {e.exercise_name}
                        </td>
                        <td className="py-3 text-fg">
                          {e.max_weight} kg
                          {e.pr_weight_at && (
                            <span className="ml-1 block text-xs text-fg-muted">
                              {new Date(e.pr_weight_at).toLocaleDateString()}
                            </span>
                          )}
                        </td>
                        <td className="py-3 text-fg">
                          {e.max_reps}
                          {e.pr_reps_at && (
                            <span className="ml-1 block text-xs text-fg-muted">
                              {new Date(e.pr_reps_at).toLocaleDateString()}
                            </span>
                          )}
                        </td>
                        <td className="py-3 text-fg">
                          {e.estimated_1rm ? `${e.estimated_1rm.toFixed(1)} kg` : "—"}
                        </td>
                        <td className="py-3 font-semibold text-fg">
                          {e.max_volume.toLocaleString()} kg
                          {e.pr_volume_at && (
                            <span className="ml-1 block text-xs font-normal text-fg-muted">
                              {new Date(e.pr_volume_at).toLocaleDateString()}
                            </span>
                          )}
                        </td>
                        <td className="py-3 text-fg-muted">{e.workout_count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Cardio totals */}
          {cardioExercises.length > 0 && (
            <div className="rounded-xl p-6 glass">
              <h2 className="mb-4 flex items-center gap-2 font-semibold text-fg">
                <TrendingUp className="h-5 w-5" />
                Cardio totals
              </h2>
              <div className="space-y-2">
                {cardioExercises.map((e) => (
                  <div
                    key={e.exercise_id}
                    className="flex items-center justify-between rounded-lg border border-default bg-muted px-4 py-3"
                  >
                    <span className="font-medium text-fg">
                      {e.exercise_name}
                    </span>
                    <span className="text-fg-muted">
                      {formatDuration(e.total_duration_seconds)} total ·{" "}
                      {e.workout_count} workouts
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
