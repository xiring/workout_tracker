"use client";

import { useEffect, useState } from "react";
import { X, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api, type Exercise } from "@/lib/api";
import { hapticLight } from "@/lib/haptic";

type Props = {
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
};

export function QuickLogModal({ open, onClose, onSaved }: Props) {
  const { token } = useAuth();
  const { addToast } = useToast();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [exerciseId, setExerciseId] = useState<number>(0);
  const [weight, setWeight] = useState("");
  const [reps, setReps] = useState("");
  const [durationMins, setDurationMins] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && token) {
      api.getExercises(token, { limit: 500 }).then((r) => {
        setExercises(r.items ?? []);
        setExerciseId(r.items?.[0]?.id ?? 0);
      });
    }
  }, [open, token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !exerciseId) return;
    const w = parseFloat(weight) || 0;
    const r = parseInt(reps, 10) || 0;
    const dur = parseInt(durationMins, 10);
    const durationSeconds = dur > 0 ? dur * 60 : null;

    if (w === 0 && r === 0 && !durationSeconds) {
      addToast("Enter weight/reps or duration", "error");
      return;
    }

    setLoading(true);
    try {
      await api.createWorkout(token, {
        sets: [
          {
            exercise_id: exerciseId,
            weight: w,
            reps: r,
            duration_seconds: durationSeconds,
          },
        ],
      });
      hapticLight();
      addToast("Set logged!", "success");
      setWeight("");
      setReps("");
      setDurationMins("");
      onSaved?.();
      onClose();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Failed to save", "error");
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quick log"
    >
      <div
        className="w-full max-w-md rounded-xl bg-[var(--color-surface-elevated)] p-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-fg">Quick log</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-fg-muted hover:bg-muted hover:text-fg"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm text-fg-muted">Exercise</label>
            <select
              value={exerciseId}
              onChange={(e) => setExerciseId(Number(e.target.value))}
              className="w-full rounded-lg border border-default px-4 py-2 text-fg"
            >
              {exercises.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm text-fg-muted">Weight (kg)</label>
              <input
                type="number"
                min={0}
                step={0.5}
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="0"
                className="w-full rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm text-fg-muted">Reps</label>
              <input
                type="number"
                min={0}
                value={reps}
                onChange={(e) => setReps(e.target.value)}
                placeholder="0"
                className="w-full rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm text-fg-muted">Or duration (min)</label>
            <input
              type="number"
              min={0}
              value={durationMins}
              onChange={(e) => setDurationMins(e.target.value)}
              placeholder="Cardio minutes"
              className="w-full rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading || exercises.length === 0}
              className="flex-1 rounded-lg bg-accent px-4 py-2 font-medium text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {loading ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : "Log set"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-default px-4 py-2 font-medium text-fg-muted transition hover:bg-muted"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
