export { API_BASE } from "./config";
import { API_BASE } from "./config";

/** Resolve profile photo URL - prepend API base for relative paths */
export function getProfilePhotoUrl(url: string | null | undefined): string {
  if (!url) return "";
  return url.startsWith("http") ? url : `${API_BASE}${url}`;
}

import { offlineRequest } from "./offlineApi";

async function request<T>(
  path: string,
  options: RequestInit & { token?: string } = {}
): Promise<T> {
  const { token, ...init } = options;
  const method = (init.method || "GET").toUpperCase();
  const body = init.body as string | undefined;

  if (token && typeof window !== "undefined") {
    return offlineRequest<T>(method, path, { token, body });
  }

  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...init.headers,
  };
  if (token) {
    (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    const msg = Array.isArray(err.detail)
      ? err.detail[0]?.msg || "Validation error"
      : err.detail;
    throw new Error(msg || "Request failed");
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export type User = {
  id: number;
  email: string;
  name?: string | null;
  profile_photo_url?: string | null;
  weight_kg?: number | null;
  height_cm?: number | null;
  date_of_birth?: string | null;
  email_verified?: boolean;
};
export type Exercise = { id: number; name: string; description: string | null };
export type WorkoutSet = {
  id: number;
  exercise_id: number;
  exercise_name?: string;
  weight: number;
  reps: number;
  duration_seconds?: number | null;
  set_order: number;
  rpe?: number | null;
  rir?: number | null;
  notes?: string | null;
  circuit_group?: number | null;
  circuit_position?: number;
};
export type Workout = {
  id: number;
  name: string | null;
  notes: string | null;
  started_at: string;
  completed_at: string | null;
  created_at: string;
  sets: WorkoutSet[];
};
export type WorkoutListItem = {
  id: number;
  name: string | null;
  started_at: string;
  set_count: number;
};

export type PaginatedExercises = {
  items: Exercise[];
  total: number;
  skip: number;
  limit: number;
};

export type PaginatedWorkouts = {
  items: WorkoutListItem[];
  total: number;
  skip: number;
  limit: number;
};

export type BodyMeasurement = {
  id: number;
  measured_at: string;
  weight_kg?: number | null;
  waist_cm?: number | null;
  chest_cm?: number | null;
  hip_cm?: number | null;
  neck_cm?: number | null;
  bicep_cm?: number | null;
  thigh_cm?: number | null;
  body_fat_percent?: number | null;
  notes?: string | null;
};

export type TemplateSet = {
  exercise_id: number;
  exercise_name?: string | null;
  weight: number;
  reps: number;
  duration_seconds?: number | null;
  circuit_group?: number | null;
  circuit_position?: number;
};

export type ProgressStats = {
  exercise_stats: {
    exercise_id: number;
    exercise_name: string;
    max_weight: number;
    max_reps: number;
    max_volume: number;
    estimated_1rm?: number;
    pr_weight_at?: string | null;
    pr_reps_at?: string | null;
    pr_volume_at?: string | null;
    total_duration_seconds: number;
    workout_count: number;
  }[];
  weekly_workouts: { week_start: string; count: number }[];
  weekly_volume: { week_start: string; volume: number; duration_seconds: number }[];
  total_workouts: number;
  streak_days?: number;
};

export const api = {
  async register(email: string, password: string): Promise<User> {
    return request<User>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },
  async login(email: string, password: string): Promise<{ access_token: string }> {
    return request<{ access_token: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },
  async forgotPassword(email: string): Promise<{ message: string }> {
    return request<{ message: string }>("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },
  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    return request<{ message: string }>("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, new_password: newPassword }),
    });
  },
  async verifyEmail(token: string): Promise<{ message: string }> {
    return request<{ message: string }>(`/auth/verify-email?token=${encodeURIComponent(token)}`);
  },
  async resendVerification(token: string): Promise<{ message: string }> {
    return request<{ message: string }>("/auth/resend-verification", {
      method: "POST",
      token,
    });
  },
  async getMe(token: string): Promise<User> {
    return request<User>("/auth/me", { token });
  },
  async uploadProfilePhoto(token: string, file: File): Promise<{ url: string }> {
    const formData = new FormData();
    formData.append("file", file);
    const headers: HeadersInit = {};
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    const res = await fetch(`${API_BASE}/auth/upload-photo`, {
      method: "POST",
      headers,
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || "Upload failed");
    }
    return res.json();
  },
  async updateProfile(
    token: string,
    data: {
      email?: string;
      password?: string;
      name?: string | null;
      profile_photo_url?: string | null;
      weight_kg?: number | null;
      height_cm?: number | null;
      date_of_birth?: string | null;
    }
  ): Promise<User> {
    return request<User>("/auth/me", {
      method: "PATCH",
      token,
      body: JSON.stringify(data),
    });
  },
  async getExercises(
    token: string,
    params?: { skip?: number; limit?: number; search?: string }
  ): Promise<PaginatedExercises> {
    const searchParams = new URLSearchParams();
    if (params?.skip != null) searchParams.set("skip", String(params.skip));
    if (params?.limit != null) searchParams.set("limit", String(params.limit));
    if (params?.search) searchParams.set("search", params.search);
    const qs = searchParams.toString();
    const res = await request<PaginatedExercises | Exercise[]>(
      `/exercises${qs ? `?${qs}` : ""}`,
      { token }
    );
    // Backward compat: backend may return array directly
    if (Array.isArray(res)) {
      return { items: res, total: res.length, skip: 0, limit: res.length };
    }
    return { items: res?.items ?? [], total: res?.total ?? 0, skip: res?.skip ?? 0, limit: res?.limit ?? 20 };
  },
  async createExercise(
    token: string,
    data: { name: string; description?: string }
  ): Promise<Exercise> {
    return request<Exercise>("/exercises", {
      method: "POST",
      token,
      body: JSON.stringify(data),
    });
  },
  async getLibraryExercises(
    token: string,
    params?: { search?: string }
  ): Promise<{ id: number; name: string; description: string | null }[]> {
    const qs = params?.search ? `?search=${encodeURIComponent(params.search)}` : "";
    return request<{ id: number; name: string; description: string | null }[]>(
      `/exercises/library${qs}`,
      { token }
    );
  },
  async addFromLibrary(token: string, libraryExerciseId: number): Promise<Exercise> {
    return request<Exercise>(`/exercises/from-library/${libraryExerciseId}`, {
      method: "POST",
      token,
    });
  },
  async updateExercise(
    token: string,
    id: number,
    data: { name?: string; description?: string }
  ): Promise<Exercise> {
    return request<Exercise>(`/exercises/${id}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(data),
    });
  },
  async deleteExercise(token: string, id: number): Promise<void> {
    return request<void>(`/exercises/${id}`, { method: "DELETE", token });
  },
  async getWorkouts(
    token: string,
    params?: { skip?: number; limit?: number; search?: string }
  ): Promise<PaginatedWorkouts> {
    const searchParams = new URLSearchParams();
    if (params?.skip != null) searchParams.set("skip", String(params.skip));
    if (params?.limit != null) searchParams.set("limit", String(params.limit));
    if (params?.search) searchParams.set("search", params.search);
    const qs = searchParams.toString();
    const res = await request<PaginatedWorkouts | WorkoutListItem[]>(
      `/workouts${qs ? `?${qs}` : ""}`,
      { token }
    );
    // Backward compat: backend may return array directly
    if (Array.isArray(res)) {
      return { items: res, total: res.length, skip: 0, limit: res.length };
    }
    return { items: res?.items ?? [], total: res?.total ?? 0, skip: res?.skip ?? 0, limit: res?.limit ?? 20 };
  },
  async getWorkout(token: string, id: number): Promise<Workout> {
    return request<Workout>(`/workouts/${id}`, { token });
  },
  async updateWorkout(
    token: string,
    id: number,
    data: {
      name?: string;
      notes?: string;
      sets?: {
        exercise_id: number;
        weight: number;
        reps: number;
        duration_seconds?: number | null;
        rpe?: number | null;
        rir?: number | null;
        notes?: string | null;
        circuit_group?: number | null;
        circuit_position?: number;
      }[];
    }
  ): Promise<Workout> {
    return request<Workout>(`/workouts/${id}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(data),
    });
  },
  async deleteWorkout(token: string, id: number): Promise<void> {
    return request<void>(`/workouts/${id}`, { method: "DELETE", token });
  },
  async getTemplates(token: string): Promise<{ id: number; name: string; sets: TemplateSet[] }[]> {
    return request<{ id: number; name: string; sets: TemplateSet[] }[]>("/templates", { token });
  },
  async createTemplate(
    token: string,
    data: { name: string; sets: TemplateSet[] }
  ): Promise<{ id: number; name: string; sets: TemplateSet[] }> {
    return request<{ id: number; name: string; sets: TemplateSet[] }>("/templates", {
      method: "POST",
      token,
      body: JSON.stringify(data),
    });
  },
  async updateTemplate(
    token: string,
    id: number,
    data: { name?: string; sets?: TemplateSet[] }
  ): Promise<{ id: number; name: string; sets: TemplateSet[] }> {
    return request<{ id: number; name: string; sets: TemplateSet[] }>(`/templates/${id}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(data),
    });
  },
  async deleteTemplate(token: string, id: number): Promise<void> {
    return request<void>(`/templates/${id}`, { method: "DELETE", token });
  },
  async createWorkoutFromTemplate(
    token: string,
    templateId: number
  ): Promise<{ id: number; message: string }> {
    return request<{ id: number; message: string }>(
      `/templates/${templateId}/to-workout`,
      { method: "POST", token }
    );
  },
  async getProgressStats(
    token: string,
    weeks?: number
  ): Promise<ProgressStats> {
    const qs = weeks != null ? `?weeks=${weeks}` : "";
    return request<ProgressStats>(`/workouts/progress/stats${qs}`, { token });
  },
  async createWorkout(
    token: string,
    data: {
      name?: string;
      notes?: string;
      sets: {
        exercise_id: number;
        weight: number;
        reps: number;
        duration_seconds?: number | null;
        rpe?: number | null;
        rir?: number | null;
        notes?: string | null;
        circuit_group?: number | null;
        circuit_position?: number;
      }[];
    }
  ): Promise<Workout> {
    return request<Workout>("/workouts", {
      method: "POST",
      token,
      body: JSON.stringify(data),
    });
  },
  async getMeasurements(
    token: string,
    params?: { limit?: number }
  ): Promise<BodyMeasurement[]> {
    const qs = params?.limit != null ? `?limit=${params.limit}` : "";
    return request<BodyMeasurement[]>(`/measurements${qs}`, { token });
  },
  async createMeasurement(
    token: string,
    data: {
      measured_at: string;
      weight_kg?: number | null;
      waist_cm?: number | null;
      chest_cm?: number | null;
      hip_cm?: number | null;
      neck_cm?: number | null;
      bicep_cm?: number | null;
      thigh_cm?: number | null;
      body_fat_percent?: number | null;
      notes?: string | null;
    }
  ): Promise<BodyMeasurement> {
    return request<BodyMeasurement>("/measurements", {
      method: "POST",
      token,
      body: JSON.stringify(data),
    });
  },
  async updateMeasurement(
    token: string,
    id: number,
    data: Partial<{
      measured_at: string;
      weight_kg: number | null;
      waist_cm: number | null;
      chest_cm: number | null;
      hip_cm: number | null;
      neck_cm: number | null;
      bicep_cm: number | null;
      thigh_cm: number | null;
      body_fat_percent: number | null;
      notes: string | null;
    }>
  ): Promise<BodyMeasurement> {
    return request<BodyMeasurement>(`/measurements/${id}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(data),
    });
  },
  async deleteMeasurement(token: string, id: number): Promise<void> {
    return request<void>(`/measurements/${id}`, { method: "DELETE", token });
  },
  async exportWorkoutData(token: string): Promise<Blob> {
    const headers: HeadersInit = {};
    if (token) {
      (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
    }
    const res = await fetch(`${API_BASE}/workouts/export/data`, { headers });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || "Export failed");
    }
    return res.blob();
  },
};
