const STORAGE_KEY = "workout-goals";

export type Goals = {
  workouts_per_week?: number;
  target_weight_kg?: number;
};

export function getGoals(): Goals {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export function saveGoals(goals: Goals): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(goals));
}

export function clearGoals(): void {
  localStorage.removeItem(STORAGE_KEY);
}
