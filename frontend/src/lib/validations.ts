import { z } from "zod";

/** Get first validation error message from Zod result */
export function getValidationError(error: z.ZodError): string {
  const err = error as unknown as { issues?: { message?: string }[] };
  const first = err.issues?.[0];
  return first?.message ?? "Validation failed";
}

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const workoutSetSchema = z
  .object({
    exercise_id: z.number().int().positive("Select an exercise"),
    weight: z.number().min(0, "Weight must be ≥ 0"),
    reps: z.number().int().min(0, "Reps must be ≥ 0"),
    duration_seconds: z.number().int().min(0).nullable().optional(),
    rpe: z.number().min(1).max(10).nullable().optional(),
    rir: z.number().int().min(0).max(10).nullable().optional(),
    notes: z.string().max(500).nullable().optional(),
    circuit_group: z.number().int().min(1).nullable().optional(),
    circuit_position: z.number().int().min(0).optional(),
  })
  .refine(
    (data) =>
      (data.duration_seconds != null && data.duration_seconds > 0) ||
      data.weight > 0 ||
      data.reps > 0,
    { message: "Each set needs weight+reps or time (min)" }
  );

export const logWorkoutSchema = z.object({
  name: z.string().optional(),
  notes: z.string().optional(),
  sets: z.array(workoutSetSchema).min(1, "Add at least one set"),
});

export const exerciseSchema = z.object({
  name: z.string().min(1, "Exercise name is required").max(200, "Name too long"),
  description: z.string().max(500).optional(),
});

export const profileUpdateSchema = z
  .object({
    email: z.string().email("Invalid email").optional().or(z.literal("")),
    name: z.string().max(100).optional().nullable(),
    weight_kg: z.number().min(0, "Weight must be ≥ 0").max(500).nullable().optional(),
    height_cm: z.number().min(0).max(300).nullable().optional(),
    date_of_birth: z.string().nullable().optional(),
    password: z.string().optional(),
  })
  .refine((data) => !data.password || data.password.length >= 6, {
    message: "Password must be at least 6 characters",
    path: ["password"],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LogWorkoutInput = z.infer<typeof logWorkoutSchema>;
export type ExerciseInput = z.infer<typeof exerciseSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
