"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Plus, Trash2, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api, type Exercise, type Workout } from "@/lib/api";

type SetRow = {
  exercise_id: number;
  weight: number;
  reps: number;
  duration_seconds: number | null;
  circuit_group: number | null;
  circuit_position: number;
};

export default function EditWorkoutPage() {
  const { token } = useAuth();
  const { addToast } = useToast();
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [sets, setSets] = useState<SetRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token || isNaN(id)) return;
    Promise.all([
      api.getWorkout(token, id),
      api.getExercises(token, { limit: 500 }),
    ])
      .then(([w, exRes]) => {
        setWorkout(w);
        setName(w.name ?? "");
        setNotes(w.notes ?? "");
        setSets(
          w.sets.map((s) => ({
            exercise_id: s.exercise_id,
            weight: s.weight,
            reps: s.reps,
            duration_seconds: s.duration_seconds ?? null,
            circuit_group: s.circuit_group ?? null,
            circuit_position: s.circuit_position ?? 0,
          }))
        );
        setExercises(exRes.items ?? []);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [token, id]);

  function addSet() {
    const firstId = exercises[0]?.id;
    setSets((prev) => [
      ...prev,
      {
        exercise_id: firstId ?? 0,
        weight: 0,
        reps: 0,
        duration_seconds: null,
        circuit_group: null,
        circuit_position: 0,
      },
    ]);
  }

  function removeSet(index: number) {
    setSets((prev) => prev.filter((_, i) => i !== index));
  }

  function updateSet(index: number, field: keyof SetRow, value: number | string | null) {
    setSets((prev) =>
      prev.map((s, i) => (i === index ? { ...s, [field]: value } : s))
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    if (sets.length === 0) {
      setError("Add at least one set");
      return;
    }
    const invalidSet = sets.find(
      (s) =>
        !(s.duration_seconds && s.duration_seconds > 0) &&
        !(s.weight > 0 || s.reps > 0)
    );
    if (invalidSet) {
      setError("Each set needs weight+reps or time (min)");
      return;
    }
    setError("");
    setSaving(true);
    try {
      await api.updateWorkout(token, id, {
        name: name || undefined,
        notes: notes || undefined,
        sets: sets.map((s) => ({
          exercise_id: s.exercise_id,
          weight: s.weight,
          reps: s.reps,
          duration_seconds: s.duration_seconds && s.duration_seconds > 0 ? s.duration_seconds : null,
          circuit_group: s.circuit_group ?? null,
          circuit_position: s.circuit_position,
        })),
      });
      addToast("Workout updated.", "success");
      router.push(`/workouts/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-10 w-10 animate-spin text-link" />
      </div>
    );
  }

  if (error && !workout) {
    return (
      <div className="rounded-lg bg-red-50 p-4 text-red-700">
        {error}
        <Link href={`/workouts/${id}`} className="ml-2 underline">
          Back to workout
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link
        href={`/workouts/${id}`}
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-stone-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Workout
      </Link>
      <h1 className="mb-8 text-2xl font-bold text-stone-800">Edit Workout</h1>
      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}
        <div className="rounded-xl p-4 glass">
          <h2 className="mb-4 font-semibold text-stone-700">Workout details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-stone-600">
                Name (optional)
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Push Day"
                className="w-full rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium text-stone-600">
                Notes (optional)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="How did it feel?"
                rows={2}
                className="w-full rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl p-4 glass">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-stone-700">Sets</h2>
            <button
              type="button"
              onClick={addSet}
              className="flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              Add set
            </button>
          </div>

          {sets.length === 0 ? (
            <p className="py-8 text-center text-stone-500">
              Click &quot;Add set&quot; to add your first set.
            </p>
          ) : (
            <div className="space-y-3">
              {sets.map((s, i) => (
                <div
                  key={i}
                  className="flex flex-wrap items-center gap-3 rounded-lg border border-stone-200 bg-stone-50 p-3"
                >
                  <select
                    value={s.exercise_id}
                    onChange={(e) =>
                      updateSet(i, "exercise_id", Number(e.target.value))
                    }
                    className="min-w-[140px] rounded-lg border border-default px-3 py-2 text-sm text-fg focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                  >
                    {exercises.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={s.weight || ""}
                    onChange={(e) =>
                      updateSet(i, "weight", parseFloat(e.target.value) || 0)
                    }
                    placeholder="Weight (kg)"
                    className="w-24 rounded-lg border border-default px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                  <input
                    type="number"
                    min={0}
                    value={s.reps || ""}
                    onChange={(e) =>
                      updateSet(i, "reps", parseInt(e.target.value, 10) || 0)
                    }
                    placeholder="Reps"
                    className="w-20 rounded-lg border border-default px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                  <span className="text-stone-400">or</span>
                  <input
                    type="number"
                    min={0}
                    value={s.duration_seconds ? Math.round(s.duration_seconds / 60) : ""}
                    onChange={(e) => {
                      const mins = parseInt(e.target.value, 10);
                      updateSet(i, "duration_seconds", mins > 0 ? mins * 60 : null);
                    }}
                    placeholder="Time (min)"
                    className="w-24 rounded-lg border border-default px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                  <button
                    type="button"
                    onClick={() => removeSet(i)}
                    className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving || sets.length === 0}
            className="flex items-center gap-2 rounded-lg bg-accent px-6 py-3 font-medium text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              "Save Changes"
            )}
          </button>
          <Link
            href={`/workouts/${id}`}
            className="rounded-lg border border-default px-6 py-3 font-medium text-stone-600 transition hover:bg-stone-100"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
