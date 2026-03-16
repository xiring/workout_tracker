const STORAGE_KEY = "workout-rest-presets";

const DEFAULT_PRESETS = [30, 60, 90, 120, 180];

export function getRestPresets(): number[] {
  if (typeof window === "undefined") return DEFAULT_PRESETS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PRESETS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_PRESETS;
    const nums = parsed.filter((n: unknown) => typeof n === "number" && n >= 10 && n <= 300);
    return nums.length > 0 ? nums : DEFAULT_PRESETS;
  } catch {
    return DEFAULT_PRESETS;
  }
}

export function saveRestPresets(presets: number[]): void {
  const valid = presets.filter((n) => n >= 10 && n <= 300).slice(0, 8);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(valid));
}

export function addRestPreset(seconds: number): number[] {
  const presets = getRestPresets();
  const clamped = Math.max(10, Math.min(300, Math.round(seconds)));
  if (presets.includes(clamped)) return presets;
  const next = [...presets, clamped].sort((a, b) => a - b).slice(-8);
  saveRestPresets(next);
  return next;
}

export function removeRestPreset(seconds: number): number[] {
  const presets = getRestPresets().filter((p) => p !== seconds);
  saveRestPresets(presets.length > 0 ? presets : DEFAULT_PRESETS);
  return getRestPresets();
}

export function formatRestPreset(sec: number): string {
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  const remainder = sec % 60;
  return remainder ? `${mins}m ${remainder}s` : `${mins}m`;
}
