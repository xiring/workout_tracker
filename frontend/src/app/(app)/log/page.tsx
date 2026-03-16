"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Loader2, Bookmark, BookmarkPlus, Pencil, Settings2, X, Check, Timer, Link2, Unlink } from "lucide-react";
import { PlateCalculator } from "@/components/PlateCalculator";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { hapticLight } from "@/lib/haptic";
import { getValidationError, logWorkoutSchema } from "@/lib/validations";
import { api, type Exercise, type TemplateSet } from "@/lib/api";
import {
  getRestPresets,
  addRestPreset,
  formatRestPreset,
} from "@/lib/restPresets";

type WorkoutTemplate = {
  id: number;
  name: string;
  sets: TemplateSet[];
};

type SetRow = {
  exercise_id: number;
  weight: number;
  reps: number;
  duration_seconds: number | null;
  rpe: number | null;
  rir: number | null;
  notes: string | null;
  circuit_group: number | null;
  circuit_position: number;
};

export default function LogWorkoutPage() {
  const { token } = useAuth();
  const { addToast } = useToast();
  const router = useRouter();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [exercisesLoading, setExercisesLoading] = useState(true);
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [sets, setSets] = useState<SetRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [templatesLoading, setTemplatesLoading] = useState(true);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [manageTemplatesOpen, setManageTemplatesOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");
  const [restSeconds, setRestSeconds] = useState(60);
  const [restPresets, setRestPresets] = useState<number[]>(() => getRestPresets());
  const [restTimerActive, setRestTimerActive] = useState(false);
  const [restSecondsLeft, setRestSecondsLeft] = useState(0);
  const manageButtonRef = useRef<HTMLButtonElement>(null);
  const managePanelRef = useRef<HTMLDivElement>(null);
  const nextCircuitIdRef = useRef(1);

  useEffect(() => {
    if (!token) {
      setTemplatesLoading(false);
      return;
    }
    setTemplatesLoading(true);
    api
      .getTemplates(token)
      .then(setTemplates)
      .catch(() => setTemplates([]))
      .finally(() => setTemplatesLoading(false));
  }, [token]);

  useEffect(() => {
    if (manageTemplatesOpen && managePanelRef.current) {
      const first = managePanelRef.current.querySelector<HTMLElement>(
        'button, [href], input, [tabindex]:not([tabindex="-1"])'
      );
      first?.focus();
    }
  }, [manageTemplatesOpen]);

  useEffect(() => {
    if (!manageTemplatesOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setManageTemplatesOpen(false);
        setEditingId(null);
        manageButtonRef.current?.focus();
        return;
      }
      if (e.key !== "Tab") return;
      const panel = managePanelRef.current;
      if (!panel) return;
      const focusable = panel.querySelectorAll<HTMLElement>(
        'button, [href], input, [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [manageTemplatesOpen]);

  useEffect(() => {
    if (!restTimerActive || restSecondsLeft <= 0) return;
    const id = setInterval(() => {
      setRestSecondsLeft((s) => {
        if (s <= 1) {
          setRestTimerActive(false);
          if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(200);
          addToast("Rest over! Ready for next set.", "success", 2000);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [restTimerActive, restSecondsLeft, addToast]);

  useEffect(() => {
    if (!token) return;
    setExercisesLoading(true);
    api
      .getExercises(token, { limit: 500 })
      .then((res) => setExercises(res.items ?? []))
      .catch((err) => {
        console.error(err);
        setExercises([]);
      })
      .finally(() => setExercisesLoading(false));
  }, [token]);

  const baseSet = (): SetRow => ({
    exercise_id: exercises[0]?.id ?? 0,
    weight: 0,
    reps: 0,
    duration_seconds: null,
    rpe: null,
    rir: null,
    notes: null,
    circuit_group: null,
    circuit_position: 0,
  });

  function addSet() {
    setSets((prev) => [...prev, baseSet()]);
  }

  function addSuperset() {
    const firstId = exercises[0]?.id ?? 0;
    const secondId = exercises[1]?.id ?? firstId;
    const g = nextCircuitIdRef.current++;
    setSets((prev) => [
      ...prev,
      { ...baseSet(), exercise_id: firstId, circuit_group: g, circuit_position: 0 },
      { ...baseSet(), exercise_id: secondId, circuit_group: g, circuit_position: 1 },
    ]);
    addToast("Superset added (A1/A2). Alternate between exercises.", "info", 3000);
  }

  function addToCircuit(index: number) {
    const s = sets[index];
    if (!s?.circuit_group) return;
    const maxPos = Math.max(
      ...sets.filter((x) => x.circuit_group === s.circuit_group).map((x) => x.circuit_position),
      0
    );
    setSets((prev) => [
      ...prev,
      { ...baseSet(), circuit_group: s.circuit_group, circuit_position: maxPos + 1 },
    ]);
  }

  function removeFromCircuit(index: number) {
    setSets((prev) =>
      prev.map((s, i) =>
        i === index ? { ...s, circuit_group: null, circuit_position: 0 } : s
      )
    );
  }

  function removeSet(index: number) {
    setSets((prev) => prev.filter((_, i) => i !== index));
  }

  function updateSet(index: number, field: keyof SetRow, value: number | string | null) {
    setSets((prev) =>
      prev.map((s, i) => (i === index ? { ...s, [field]: value } : s))
    );
  }

  async function refreshTemplates() {
    if (!token) return;
    try {
      const list = await api.getTemplates(token);
      setTemplates(list);
    } catch {
      setTemplates([]);
    }
  }

  async function handleDeleteTemplate(id: number) {
    if (!token) return;
    try {
      await api.deleteTemplate(token, id);
      await refreshTemplates();
      addToast("Template deleted.", "success");
    } catch (e) {
      addToast(e instanceof Error ? e.message : "Failed to delete", "error");
    }
  }

  async function handleRenameTemplate(id: number, newName: string) {
    const trimmed = newName.trim();
    if (!trimmed) {
      addToast("Template name cannot be empty", "error");
      return;
    }
    if (!token) return;
    try {
      await api.updateTemplate(token, id, { name: trimmed });
      await refreshTemplates();
      setEditingId(null);
      setEditingName("");
      addToast("Template renamed.", "success");
    } catch (e) {
      addToast(e instanceof Error ? e.message : "Failed to rename", "error");
    }
  }

  function applyTemplate(t: WorkoutTemplate) {
    const exerciseIdByName = new Map(exercises.map((e) => [e.name, e.id]));
    const fallbackId = exercises[0]?.id ?? 0;
    const rows: SetRow[] = t.sets.map((s) => {
      const resolved =
        s.exercise_name && exerciseIdByName.get(s.exercise_name) != null
          ? exerciseIdByName.get(s.exercise_name)!
          : s.exercise_id;
      const id = typeof resolved === "number" ? resolved : fallbackId;
      return {
        exercise_id: id,
        weight: s.weight,
        reps: s.reps,
        duration_seconds: s.duration_seconds ?? null,
        rpe: null,
        rir: null,
        notes: null,
        circuit_group: s.circuit_group ?? null,
        circuit_position: s.circuit_position ?? 0,
      };
    });
    setSets(rows);
    setName(t.name);
    addToast(`Loaded "${t.name}"`, "success", 2000);
  }

  async function handleSaveAsTemplate() {
    if (sets.length === 0) {
      addToast("Add at least one set to save as template", "error");
      return;
    }
    if (!token) return;
    const exerciseById = new Map(exercises.map((e) => [e.id, e.name]));
    const templateSets: TemplateSet[] = sets.map((s) => ({
      exercise_id: s.exercise_id,
      exercise_name: exerciseById.get(s.exercise_id) ?? `Exercise ${s.exercise_id}`,
      weight: s.weight,
      reps: s.reps,
      duration_seconds: s.duration_seconds,
      circuit_group: s.circuit_group ?? undefined,
      circuit_position: s.circuit_position,
    }));
    setSavingTemplate(true);
    try {
      const t = await api.createTemplate(token, {
        name: name || "Untitled",
        sets: templateSets,
      });
      await refreshTemplates();
      addToast(`Saved "${t.name}" as template`, "success");
    } catch (e) {
      addToast(e instanceof Error ? e.message : "Failed to save template", "error");
    } finally {
      setSavingTemplate(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    const payload = {
      name: name || undefined,
      notes: notes || undefined,
      sets: sets.map((s) => ({
        exercise_id: s.exercise_id,
        weight: s.weight,
        reps: s.reps,
        duration_seconds: s.duration_seconds && s.duration_seconds > 0 ? s.duration_seconds : null,
        rpe: s.rpe != null && s.rpe >= 1 && s.rpe <= 10 ? s.rpe : null,
        rir: s.rir != null && s.rir >= 0 && s.rir <= 10 ? s.rir : null,
        notes: s.notes?.trim() || null,
        circuit_group: s.circuit_group ?? null,
        circuit_position: s.circuit_position,
      })),
    };
    const parsed = logWorkoutSchema.safeParse(payload);
    if (!parsed.success) {
      setError(getValidationError(parsed.error));
      return;
    }
    setError("");
    setLoading(true);
    addToast("Saving workout...", "info", 2000);
    router.push("/dashboard");
    api
      .createWorkout(token, parsed.data)
      .then(() => {
        hapticLight();
        addToast("Workout saved!", "success");
      })
      .catch((err) => addToast(err instanceof Error ? err.message : "Failed to save", "error"))
      .finally(() => setLoading(false));
  }

  if (exercisesLoading && token) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-10 w-10 animate-spin text-link" />
      </div>
    );
  }

  if (exercises.length === 0 && token) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-default p-8 text-center glass-subtle">
        <h2 className="mb-2 text-lg font-semibold text-fg">
          Create exercises first
        </h2>
        <p className="mb-4 text-fg-muted">
          You need at least one exercise to log a workout. Add one below.
        </p>
        <div className="flex justify-center">
          <ExerciseForm token={token} onCreated={(e) => setExercises((prev) => [...prev, e])} />
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-8 text-2xl font-bold text-fg">Log Workout</h1>
      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-400">
            {error}
          </div>
        )}
        <div className="rounded-xl p-4 glass">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-semibold text-fg-muted">Workout details</h2>
            <div className="flex flex-wrap gap-2">
              {(templatesLoading || templates.length > 0) && (
                <select
                  disabled={templatesLoading}
                  className="rounded-lg border border-default bg-transparent px-3 py-2 text-sm text-fg"
                  onChange={(e) => {
                    const id = e.target.value;
                    if (id) {
                      const t = templates.find((x) => x.id === Number(id));
                      if (t) applyTemplate(t);
                      e.target.value = "";
                    }
                  }}
                >
                  <option value="">
                    {templatesLoading ? "Loading templates…" : "Use template..."}
                  </option>
                  {templates.map((t) => (
                    <option key={t.id} value={String(t.id)}>
                      {t.name} ({t.sets.length} sets)
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={handleSaveAsTemplate}
                disabled={savingTemplate || sets.length === 0}
                className="inline-flex items-center gap-2 rounded-lg border border-default px-3 py-2 text-sm font-medium text-fg transition hover:bg-muted disabled:opacity-50"
              >
                {savingTemplate ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <BookmarkPlus className="h-4 w-4" />
                )}
                Save as template
              </button>
            </div>
          </div>
          {!templatesLoading && templates.length > 0 && (
            <div className="mb-4 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                {templates.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => applyTemplate(t)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-accent-muted px-3 py-1.5 text-sm font-medium text-accent-muted transition hover:opacity-90"
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    {t.name}
                  </button>
                ))}
                <button
                  ref={manageButtonRef}
                  type="button"
                  onClick={() => setManageTemplatesOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-default px-3 py-1.5 text-sm font-medium text-fg-muted transition hover:bg-muted"
                  aria-label="Manage templates"
                  aria-expanded={manageTemplatesOpen}
                >
                  <Settings2 className="h-3.5 w-3.5" />
                  Manage
                </button>
              </div>
              {manageTemplatesOpen && (
                <div
                  ref={managePanelRef}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="manage-templates-title"
                  className="rounded-lg border border-default bg-muted/50 p-4"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <h3 id="manage-templates-title" className="font-medium text-fg">Manage templates</h3>
                    <button
                      type="button"
                      onClick={() => {
                        setManageTemplatesOpen(false);
                        setEditingId(null);
                        manageButtonRef.current?.focus();
                      }}
                      className="rounded p-1 text-fg-subtle hover:bg-muted"
                      aria-label="Close manage templates"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <ul className="space-y-2" role="list">
                    {templates.map((t) => (
                      <li
                        key={t.id}
                        className="flex flex-col gap-1 rounded-lg border border-default bg-surface px-3 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-2"
                      >
                        {editingId === t.id ? (
                          <div className="flex w-full items-center gap-2">
                            <input
                              type="text"
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleRenameTemplate(t.id, editingName);
                                if (e.key === "Escape") setEditingId(null);
                              }}
                              className="min-w-0 flex-1 rounded border border-default px-2 py-1 text-sm"
                              autoFocus
                              aria-label="Template name"
                            />
                            <button
                              type="button"
                              onClick={() => handleRenameTemplate(t.id, editingName)}
                              className="rounded p-1 text-link hover:bg-muted"
                              title="Save"
                              aria-label="Save rename"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium text-fg">{t.name}</span>
                              <p className="mt-0.5 truncate text-xs text-fg-muted">
                                {t.sets.length} {t.sets.length === 1 ? "set" : "sets"}
                                {t.sets.length > 0 && (() => {
                                  const names = [...new Set(t.sets.map((s) => s.exercise_name).filter(Boolean))];
                                  return <> · {names.slice(0, 3).join(", ")}{names.length > 3 ? "…" : ""}</>;
                                })()}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1 self-end sm:self-center">
                              <button
                                type="button"
                                onClick={() => {
                                  applyTemplate(t);
                                  setManageTemplatesOpen(false);
                                }}
                                className="rounded px-2 py-1 text-xs font-medium text-link hover:bg-accent-muted"
                                aria-label={`Apply template ${t.name}`}
                              >
                                Use
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(t.id);
                                  setEditingName(t.name);
                                }}
                                className="rounded p-1.5 text-fg-muted hover:bg-muted"
                                title="Rename"
                                aria-label={`Rename template ${t.name}`}
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(`Delete "${t.name}"?`)) handleDeleteTemplate(t.id);
                                }}
                                className="rounded p-1.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
                                title="Delete"
                                aria-label={`Delete template ${t.name}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-fg-muted">
                Name (optional)
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Push Day"
                className="w-full rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium text-fg-muted">
                Notes (optional)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="How did it feel?"
                rows={2}
                className="w-full rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle"
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl p-4 glass">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold text-fg-muted flex items-center gap-2">
              Sets
              <PlateCalculator />
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {restTimerActive ? (
                <div
                  className="flex items-center gap-2 rounded-lg border border-default bg-muted px-3 py-2"
                  role="timer"
                  aria-live="polite"
                  aria-label={`Rest timer: ${Math.floor(restSecondsLeft / 60)} minutes ${restSecondsLeft % 60} seconds remaining`}
                >
                  <Timer className="h-4 w-4 text-link" aria-hidden />
                  <span className="font-mono text-sm font-medium">
                    {Math.floor(restSecondsLeft / 60)}:{(restSecondsLeft % 60).toString().padStart(2, "0")}
                  </span>
                  <button
                    type="button"
                    onClick={() => setRestTimerActive(false)}
                    className="text-xs text-fg-muted hover:text-fg"
                    aria-label="Skip rest timer"
                  >
                    Skip
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {restPresets.map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => {
                          setRestSeconds(sec);
                          setRestSecondsLeft(sec);
                          setRestTimerActive(true);
                        }}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                          restSeconds === sec
                            ? "bg-accent text-white"
                            : "border border-default text-fg hover:bg-muted"
                        }`}
                        title={`Rest ${formatRestPreset(sec)}`}
                      >
                        {formatRestPreset(sec)}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min={10}
                    max={300}
                    step={15}
                    value={restSeconds}
                    onChange={(e) => setRestSeconds(Math.max(10, Math.min(300, parseInt(e.target.value, 10) || 60)))}
                    className="w-14 rounded border border-default px-2 py-1 text-center text-sm"
                    title="Rest duration (seconds)"
                  />
                  <span className="text-xs text-fg-subtle">sec</span>
                  <button
                    type="button"
                    onClick={() => {
                      setRestPresets(addRestPreset(restSeconds));
                    }}
                    className="text-xs text-fg-muted hover:text-fg"
                    title="Save current as preset"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRestSecondsLeft(restSeconds);
                      setRestTimerActive(true);
                    }}
                    className="flex items-center gap-1.5 rounded-lg border border-default px-3 py-2 text-sm font-medium text-fg transition hover:bg-muted"
                  >
                    <Timer className="h-4 w-4" />
                    Rest
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={addSuperset}
                className="flex items-center gap-2 rounded-lg border border-default px-4 py-2 text-sm font-medium text-fg transition hover:bg-muted"
                title="Add two exercises to alternate (superset/circuit)"
              >
                <Link2 className="h-4 w-4" />
                Add superset
              </button>
              <button
                type="button"
                onClick={addSet}
                className="flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
              >
                <Plus className="h-4 w-4" />
                Add set
              </button>
            </div>
          </div>

          {sets.length === 0 ? (
            <p className="py-8 text-center text-fg-muted">
              Click &quot;Add set&quot; to add your first set.
            </p>
          ) : (
            <div className="space-y-3">
              {sets.map((s, i) => (
                <div
                  key={i}
                  className={`flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:flex-wrap sm:items-center ${
                    s.circuit_group != null ? "border-accent bg-accent-muted/30" : "border-default bg-muted"
                  }`}
                >
                  {s.circuit_group != null && (
                    <div className="flex items-center gap-1">
                      <span className="flex h-7 min-w-[2rem] items-center justify-center rounded bg-accent/20 px-1.5 text-xs font-bold text-accent">
                        {String.fromCharCode(65 + ((s.circuit_group ?? 1) % 26))}
                        {s.circuit_position + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => addToCircuit(i)}
                        className="rounded p-1 text-fg-muted hover:bg-muted hover:text-fg"
                        title="Add another exercise to this circuit"
                        aria-label="Add to circuit"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCircuit(i)}
                        className="rounded p-1 text-fg-muted hover:bg-muted hover:text-fg"
                        title="Remove from circuit"
                        aria-label="Remove from circuit"
                      >
                        <Unlink className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                  <select
                    value={s.exercise_id}
                    onChange={(e) =>
                      updateSet(i, "exercise_id", Number(e.target.value))
                    }
                    className="min-w-0 flex-1 rounded-lg border border-default px-3 py-2 text-sm text-fg sm:min-w-[140px] sm:flex-initial"
                  >
                    {exercises.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.name}
                      </option>
                    ))}
                  </select>
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={s.weight || ""}
                      onChange={(e) =>
                        updateSet(i, "weight", parseFloat(e.target.value) || 0)
                      }
                      placeholder="Weight (kg)"
                      className="w-20 rounded-lg border border-default px-3 py-2 text-sm text-fg placeholder:text-fg-subtle sm:w-24"
                    />
                    <input
                      type="number"
                      min={0}
                      value={s.reps || ""}
                      onChange={(e) =>
                        updateSet(i, "reps", parseInt(e.target.value, 10) || 0)
                      }
                      placeholder="Reps"
                      className="w-16 rounded-lg border border-default px-3 py-2 text-sm text-fg placeholder:text-fg-subtle sm:w-20"
                    />
                    <span className="text-fg-subtle text-sm">or</span>
                    <input
                      type="number"
                      min={0}
                      value={s.duration_seconds ? Math.round(s.duration_seconds / 60) : ""}
                      onChange={(e) => {
                        const mins = parseInt(e.target.value, 10);
                        updateSet(i, "duration_seconds", mins > 0 ? mins * 60 : null);
                      }}
                      placeholder="Min"
                      className="w-16 rounded-lg border border-default px-3 py-2 text-sm text-fg placeholder:text-fg-subtle sm:w-24"
                    />
                    <span className="text-fg-subtle text-xs">RPE</span>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      step={0.5}
                      value={s.rpe ?? ""}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        updateSet(i, "rpe", Number.isNaN(v) || v < 1 || v > 10 ? null : v);
                      }}
                      placeholder="—"
                      className="w-12 rounded border border-default px-2 py-1 text-center text-sm"
                      title="Rate perceived exertion (1-10)"
                    />
                    <span className="text-fg-subtle text-xs">RIR</span>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={s.rir ?? ""}
                      onChange={(e) => {
                        const v = parseInt(e.target.value, 10);
                        updateSet(i, "rir", Number.isNaN(v) || v < 0 || v > 10 ? null : v);
                      }}
                      placeholder="—"
                      className="w-12 rounded border border-default px-2 py-1 text-center text-sm"
                      title="Reps in reserve"
                    />
                  </div>
                  <input
                    type="text"
                    value={s.notes ?? ""}
                    onChange={(e) => updateSet(i, "notes", e.target.value || null)}
                    placeholder="Notes (e.g. felt easy)"
                    className="min-w-0 flex-1 rounded-lg border border-default px-3 py-2 text-sm text-fg placeholder:text-fg-subtle sm:min-w-[140px]"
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

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="submit"
            disabled={loading || sets.length === 0}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-accent px-6 py-3 font-medium text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              "Save Workout"
            )}
          </button>
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="min-h-[44px] rounded-lg border border-default px-6 py-3 font-medium text-fg-muted transition hover:bg-muted"
          >
            Cancel
          </button>
        </div>
      </form>

      <div className="mt-12 rounded-xl p-4 glass">
        <h2 className="mb-4 font-semibold text-fg-muted">Add exercise</h2>
        <ExerciseForm token={token} onCreated={(e) => setExercises((prev) => [...prev, e])} />
      </div>
    </div>
  );
}

function ExerciseForm({
  token,
  onCreated,
}: {
  token: string | null;
  onCreated: (e: Exercise) => void;
}) {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError("");
    setLoading(true);
    try {
      const ex = await api.createExercise(token, { name });
      onCreated(ex);
      setName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      {error && (
        <div className="w-full rounded-lg bg-red-50 p-2 text-sm text-red-700">
          {error}
        </div>
      )}
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Exercise name (e.g. Bench Press)"
        required
          className="min-w-0 flex-1 rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle sm:min-w-[200px] sm:flex-initial"
      />
      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-stone-700 px-4 py-2 font-medium text-white transition hover:bg-stone-800 disabled:opacity-50"
      >
        {loading ? <Loader2 className="inline h-4 w-4 animate-spin" /> : "Add"}
      </button>
    </form>
  );
}
