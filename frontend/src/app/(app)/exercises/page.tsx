"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Dumbbell,
  Loader2,
  Plus,
  Pencil,
  Trash2,
  X,
  Search,
  ChevronLeft,
  ChevronRight,
  Library,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { EmptyState } from "@/components/EmptyState";
import { PullToRefresh } from "@/components/PullToRefresh";
import { ListSkeleton, Skeleton } from "@/components/Skeleton";
import { api, type Exercise } from "@/lib/api";
import { hapticLight } from "@/lib/haptic";
import { exerciseSchema, getValidationError } from "@/lib/validations";

const PAGE_SIZE = 10;

export default function ExercisesPage() {
  const { token } = useAuth();
  const [data, setData] = useState<{ items: Exercise[]; total: number } | null>(null);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<Exercise | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);

  const fetchExercises = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await api.getExercises(token, {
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
    fetchExercises();
  }, [fetchExercises]);

  async function handleDelete(id: number) {
    if (!token || !confirm("Delete this exercise? Workout history will keep the name.")) return;
    const prevData = data;
    setDeleting(id);
    setData((prev) =>
      prev ? { ...prev, items: prev.items.filter((e) => e.id !== id), total: prev.total - 1 } : null
    );
    try {
      await api.deleteExercise(token, id);
      hapticLight();
    } catch (e) {
      setData(prevData);
      setError(e instanceof Error ? e.message : "Failed to delete");
    } finally {
      setDeleting(null);
    }
  }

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
        <Skeleton className="mb-8 h-24" />
        <ListSkeleton rows={8} />
      </div>
    );
  }

  return (
    <PullToRefresh onRefresh={fetchExercises}>
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-fg">Exercises</h1>
      </div>

      {error && (
        <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">{error}</div>
      )}

      <div className="mb-6 rounded-xl p-4 glass">
        <h2 className="mb-4 font-semibold text-stone-700">Add exercise</h2>
        <ExerciseForm
          token={token!}
          onCreated={(ex) => {
            setData((prev) =>
              prev
                ? { ...prev, items: [ex, ...prev.items], total: prev.total + 1 }
                : { items: [ex], total: 1 }
            );
            setSearch("");
            setSearchInput("");
            setPage(0);
          }}
        />
      </div>

      <LibraryExercisePicker
        token={token!}
        onAdded={(ex) => {
          setData((prev) =>
            prev
              ? { ...prev, items: [ex, ...prev.items], total: prev.total + 1 }
              : { items: [ex], total: 1 }
          );
          setSearch("");
          setSearchInput("");
          setPage(0);
        }}
      />

      <div className="mb-4 mt-8 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
        <form onSubmit={handleSearch} className="flex min-w-0 flex-1 gap-2 sm:flex-initial">
          <div className="relative min-w-0 flex-1 sm:w-56 sm:flex-initial">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by name..."
              className="w-full min-w-0 rounded-lg border border-default py-2 pl-9 pr-4 text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent sm:w-56"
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
        <h2 className="border-b border-stone-200 px-4 py-3 font-semibold text-stone-700">
          Your exercises {data && `(${data.total})`}
        </h2>
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-link" />
          </div>
        ) : !data || !data.items || data.items.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Dumbbell}
              title={search ? "No exercises match your search" : "No exercises yet"}
              description={
                search
                  ? "Try a different search term or clear the filter above. You need at least one exercise to log workouts."
                  : "Add your first exercise above to get started. Exercises are the building blocks of your workouts—e.g. Bench Press, Squat, Treadmill."
              }
            />
          </div>
        ) : (
          <>
            <ul className="divide-y divide-stone-100">
              {(data.items ?? []).map((ex) => (
                <li
                  key={ex.id}
                  className="flex items-center justify-between gap-2 px-4 py-3 hover:bg-muted sm:gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-fg">{ex.name}</p>
                    {ex.description && (
                      <p className="text-sm text-stone-500">{ex.description}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      onClick={() => setEditing(ex)}
                      className="rounded-lg p-2 text-stone-500 hover:bg-accent-muted hover:text-accent-muted"
                      title="Edit"
                      aria-label={`Edit ${ex.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(ex.id)}
                      disabled={deleting === ex.id}
                      className="rounded-lg p-2 text-stone-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      title="Delete"
                      aria-label={`Delete ${ex.name}`}
                    >
                      {deleting === ex.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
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

      {editing && (
        <EditExerciseModal
          exercise={editing}
          token={token!}
          onClose={() => setEditing(null)}
          onSaved={(updated) => {
            setData((prev) =>
              prev
                ? {
                    ...prev,
                    items: prev.items.map((e) => (e.id === updated.id ? updated : e)),
                  }
                : null
            );
            setEditing(null);
          }}
        />
      )}
    </div>
    </PullToRefresh>
  );
}

function ExerciseForm({
  token,
  onCreated,
}: {
  token: string;
  onCreated: (ex: Exercise) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const parsed = exerciseSchema.safeParse({ name, description: description || undefined });
    if (!parsed.success) {
      setError(getValidationError(parsed.error));
      return;
    }
    setLoading(true);
    try {
      const ex = await api.createExercise(token, parsed.data);
      onCreated(ex);
      setName("");
      setDescription("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {error && (
        <div className="rounded-lg bg-red-50 p-2 text-sm text-red-700">
          {error}
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Exercise name (e.g. Bench Press)"
          required
          className="min-w-[200px] rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
        />
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description (optional)"
          className="min-w-[180px] rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
        />
        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-accent px-4 py-2 font-medium text-white transition hover:opacity-90 disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Add
            </>
          )}
        </button>
      </div>
    </form>
  );
}

function LibraryExercisePicker({
  token,
  onAdded,
}: {
  token: string;
  onAdded: (ex: Exercise) => void;
}) {
  const [open, setOpen] = useState(false);
  const [library, setLibrary] = useState<{ id: number; name: string; description: string | null }[]>([]);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    api
      .getLibraryExercises(token, search ? { search } : undefined)
      .then(setLibrary)
      .catch(() => setLibrary([]))
      .finally(() => setLoading(false));
  }, [open, token, search]);

  async function handleAdd(id: number) {
    setAdding(id);
    try {
      const ex = await api.addFromLibrary(token, id);
      onAdded(ex);
      setLibrary((prev) => prev.filter((l) => l.id !== id));
    } catch {
      // Already have it or error
    } finally {
      setAdding(null);
    }
  }

  return (
    <div className="mb-8 rounded-xl border border-default p-4">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between text-left font-medium text-fg"
      >
        <span className="flex items-center gap-2">
          <Library className="h-4 w-4 text-link" />
          Add from shared library
        </span>
        <span className="text-fg-muted">{open ? "−" : "+"}</span>
      </button>
      {open && (
        <div className="mt-4 space-y-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search library..."
            className="w-full rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle"
          />
          {loading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-6 w-6 animate-spin text-link" />
            </div>
          ) : library.length === 0 ? (
            <p className="py-4 text-sm text-fg-muted">
              No exercises in the library, or you already have them all.
            </p>
          ) : (
            <ul className="max-h-48 overflow-y-auto space-y-1">
              {library.map((le) => (
                <li
                  key={le.id}
                  className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 hover:bg-muted"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-fg">{le.name}</p>
                    {le.description && (
                      <p className="truncate text-sm text-fg-muted">{le.description}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAdd(le.id)}
                    disabled={adding === le.id}
                    className="shrink-0 rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
                  >
                    {adding === le.id ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function EditExerciseModal({
  exercise,
  token,
  onClose,
  onSaved,
}: {
  exercise: Exercise;
  token: string;
  onClose: () => void;
  onSaved: (e: Exercise) => void;
}) {
  const [name, setName] = useState(exercise.name);
  const [description, setDescription] = useState(exercise.description || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const modalRef = useRef<HTMLDivElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    firstInputRef.current?.focus();
    return () => {
      previousFocusRef.current?.focus();
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const focusable = modalRef.current?.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable?.length) return;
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
  }, [onClose]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const parsed = exerciseSchema.safeParse({ name, description: description || undefined });
    if (!parsed.success) {
      setError(getValidationError(parsed.error));
      return;
    }
    setLoading(true);
    try {
      const updated = await api.updateExercise(token, exercise.id, parsed.data);
      onSaved(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-exercise-title"
    >
      <div ref={modalRef} className="w-full max-w-md rounded-2xl bg-[var(--color-surface-elevated)] p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="edit-exercise-title" className="text-lg font-semibold text-fg">Edit exercise</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-fg-muted hover:bg-muted"
            aria-label="Close edit exercise"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm font-medium text-stone-600">
              Name
            </label>
            <input
              ref={firstInputRef}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full rounded-lg border border-default px-4 py-2 text-fg focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-stone-600">
              Description (optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-lg bg-accent px-4 py-2 font-medium text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {loading ? <Loader2 className="inline h-4 w-4 animate-spin" /> : "Save"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-default px-4 py-2 font-medium text-fg-muted hover:bg-muted"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
