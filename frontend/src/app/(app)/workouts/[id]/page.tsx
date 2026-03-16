"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Dumbbell, Loader2, Clock, TrendingUp, Trash2, Pencil, Copy } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api, type Workout, type WorkoutSet } from "@/lib/api";
import { hapticLight } from "@/lib/haptic";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDuration(start: string, end: string | null) {
  if (!end) return null;
  const ms = new Date(end).getTime() - new Date(start).getTime();
  const mins = Math.round(ms / 60000);
  if (mins < 1) return null;
  if (mins < 60) return `${mins} min`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

function volume(sets: WorkoutSet[]) {
  return sets.reduce((sum, s) => sum + s.weight * s.reps, 0);
}

function formatDurationSeconds(sec: number | null | undefined): string | null {
  if (!sec || sec <= 0) return null;
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  const remainder = sec % 60;
  if (remainder === 0) return `${mins} min`;
  return `${mins}m ${remainder}s`;
}

export default function WorkoutDetailPage() {
  const { token } = useAuth();
  const { addToast } = useToast();
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [duplicating, setDuplicating] = useState(false);

  useEffect(() => {
    if (!token || isNaN(id)) return;
    api
      .getWorkout(token, id)
      .then(setWorkout)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [token, id]);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-10 w-10 animate-spin text-link" />
      </div>
    );
  }

  if (error || !workout) {
    return (
      <div className="rounded-lg bg-red-50 p-4 text-red-700">
        {error || "Workout not found"}
      </div>
    );
  }

  // Group sets by exercise (for display)
  const byExercise = workout.sets.reduce(
    (acc, s) => {
      const key = s.exercise_name || `Exercise ${s.exercise_id}`;
      if (!acc[key]) acc[key] = [];
      acc[key].push(s);
      return acc;
    },
    {} as Record<string, typeof workout.sets>
  );

  function circuitLabel(s: WorkoutSet): string {
    if (s.circuit_group == null) return "";
    const letter = String.fromCharCode(65 + ((s.circuit_group ?? 1) % 26));
    return ` ${letter}${(s.circuit_position ?? 0) + 1}`;
  }

  const totalVolume = volume(workout.sets);
  const duration = formatDuration(workout.started_at, workout.completed_at);

  async function handleDelete() {
    if (!token || !confirm("Delete this workout? This cannot be undone.")) return;
    setDeleting(true);
    router.push("/workouts");
    api
      .deleteWorkout(token, id)
      .then(() => {
        hapticLight();
        addToast("Workout deleted.", "success");
      })
      .catch((e) => addToast(e instanceof Error ? e.message : "Failed to delete", "error"))
      .finally(() => setDeleting(false));
  }

  async function handleDuplicate() {
    if (!token || !workout) return;
    setDuplicating(true);
    try {
      const newWorkout = await api.createWorkout(token, {
        name: workout.name ? `${workout.name} (copy)` : undefined,
        notes: workout.notes ?? undefined,
        sets: workout.sets.map((s) => ({
          exercise_id: s.exercise_id,
          weight: s.weight,
          reps: s.reps,
          duration_seconds: s.duration_seconds ?? null,
          circuit_group: s.circuit_group ?? null,
          circuit_position: s.circuit_position ?? 0,
        })),
      });
      addToast("Workout duplicated.", "success");
      router.push(`/workouts/${newWorkout.id}`);
    } catch (e) {
      addToast(e instanceof Error ? e.message : "Failed to duplicate", "error");
    } finally {
      setDuplicating(false);
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/workouts"
          className="inline-flex items-center gap-2 text-sm font-medium text-fg-muted hover:text-fg"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Workouts
        </Link>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleDuplicate}
            disabled={duplicating}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-default px-3 py-2 text-sm font-medium text-fg transition hover:bg-muted disabled:opacity-50"
          >
            {duplicating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />}
            Duplicate
          </button>
          <Link
            href={`/workouts/${id}/edit`}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-default px-3 py-2 text-sm font-medium text-fg transition hover:bg-muted"
          >
            <Pencil className="h-4 w-4" />
            Edit
          </Link>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            Delete
          </button>
        </div>
      </div>

      <div className="mb-8 rounded-2xl p-6 glass">
        <div className="mb-4 flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-accent-muted">
            <Dumbbell className="h-7 w-7 text-accent-muted" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold text-stone-800">
              {workout.name || "Workout"}
            </h1>
            <p className="mt-1 text-stone-600">
              {formatDate(workout.started_at)} · {formatTime(workout.started_at)}
            </p>
            {workout.notes && (
              <p className="mt-3 text-stone-600">{workout.notes}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-4 rounded-xl bg-muted p-4">
          <div className="flex items-center gap-2">
            <Dumbbell className="h-5 w-5 text-stone-500" />
            <span className="text-sm font-medium text-stone-700">
              {workout.sets.length} sets
            </span>
          </div>
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-stone-500" />
            <span className="text-sm font-medium text-stone-700">
              {totalVolume.toLocaleString()} kg volume
            </span>
          </div>
          {duration && (
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-stone-500" />
              <span className="text-sm font-medium text-stone-700">{duration}</span>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-6">
        {Object.entries(byExercise).map(([name, sets]) => (
          <div
            key={name}
            className="rounded-xl p-4 glass"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold text-stone-800">
                {name}
                {sets[0]?.circuit_group != null && (
                  <span className="ml-2 rounded bg-accent/20 px-1.5 py-0.5 text-xs font-bold text-accent">
                    Circuit {String.fromCharCode(65 + ((sets[0].circuit_group ?? 1) % 26))}
                  </span>
                )}
              </h2>
              <span className="text-sm font-medium text-stone-700">
                {volume(sets) > 0
                  ? `${volume(sets).toLocaleString()} kg`
                  : sets.some((s) => s.duration_seconds && s.duration_seconds > 0)
                    ? `${sets.reduce((sum, s) => sum + (s.duration_seconds ?? 0), 0) / 60} min total`
                    : "—"}
              </span>
            </div>
            <div className="overflow-x-auto">
            <table className="w-full min-w-[280px] text-sm text-fg">
              <thead>
                <tr className="border-b border-stone-200 text-left text-stone-600">
                  <th className="pb-2 font-semibold">Set</th>
                  <th className="pb-2 font-semibold">Weight (kg)</th>
                  <th className="pb-2 font-semibold">Reps</th>
                  <th className="pb-2 font-semibold">Time</th>
                  <th className="pb-2 font-semibold text-right">Volume</th>
                </tr>
              </thead>
              <tbody>
                {sets.map((s, i) => {
                  const isTimeBased = s.duration_seconds != null && s.duration_seconds > 0;
                  const timeStr = formatDurationSeconds(s.duration_seconds);
                  return (
                    <tr key={s.id} className="border-b border-stone-100 last:border-0">
                      <td className="py-3 font-medium">
                        {i + 1}
                        {circuitLabel(s) && (
                          <span className="ml-1 text-accent">{circuitLabel(s)}</span>
                        )}
                      </td>
                      <td className="py-3 font-medium">{isTimeBased ? "—" : s.weight}</td>
                      <td className="py-3 font-medium">{isTimeBased ? "—" : s.reps}</td>
                      <td className="py-3 font-medium">{timeStr ?? "—"}</td>
                      <td className="py-3 text-right font-semibold">
                        {isTimeBased ? "—" : (s.weight * s.reps).toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
