const STORAGE_KEY = "workout-templates";

export type TemplateSet = {
  exercise_id: number;
  exercise_name: string;
  weight: number;
  reps: number;
  duration_seconds: number | null;
  rpe?: number | null;
  rir?: number | null;
  notes?: string | null;
  circuit_group?: number | null;
  circuit_position?: number;
};

export type WorkoutTemplate = {
  id: string;
  name: string;
  sets: TemplateSet[];
  createdAt: string;
};

export function getTemplates(): WorkoutTemplate[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTemplate(template: Omit<WorkoutTemplate, "id" | "createdAt">): WorkoutTemplate {
  const templates = getTemplates();
  const newTemplate: WorkoutTemplate = {
    ...template,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  templates.push(newTemplate);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
  return newTemplate;
}

export function deleteTemplate(id: string): void {
  const templates = getTemplates().filter((t) => t.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
}

export function updateTemplate(
  id: string,
  updates: Partial<Pick<WorkoutTemplate, "name" | "sets">>
): WorkoutTemplate | null {
  const templates = getTemplates();
  const idx = templates.findIndex((t) => t.id === id);
  if (idx < 0) return null;
  if (updates.name !== undefined) templates[idx].name = updates.name;
  if (updates.sets !== undefined) templates[idx].sets = updates.sets;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
  return templates[idx];
}
