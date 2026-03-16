import { describe, it, expect } from "vitest";
import {
  getValidationError,
  loginSchema,
  registerSchema,
  logWorkoutSchema,
  exerciseSchema,
} from "./validations";

describe("validations", () => {
  describe("getValidationError", () => {
    it("returns first error message from ZodError", () => {
      const result = loginSchema.safeParse({ email: "", password: "" });
      if (result.success) throw new Error("Expected failure");
      expect(getValidationError(result.error)).toBe("Invalid email address");
    });
  });

  describe("loginSchema", () => {
    it("accepts valid email and password", () => {
      const result = loginSchema.safeParse({
        email: "test@example.com",
        password: "secret",
      });
      expect(result.success).toBe(true);
    });

    it("rejects invalid email", () => {
      const result = loginSchema.safeParse({
        email: "notanemail",
        password: "secret",
      });
      expect(result.success).toBe(false);
    });

    it("rejects empty password", () => {
      const result = loginSchema.safeParse({
        email: "test@example.com",
        password: "",
      });
      expect(result.success).toBe(false);
    });
  });

  describe("registerSchema", () => {
    it("accepts valid input", () => {
      const result = registerSchema.safeParse({
        email: "new@example.com",
        password: "password123",
      });
      expect(result.success).toBe(true);
    });

    it("rejects short password", () => {
      const result = registerSchema.safeParse({
        email: "new@example.com",
        password: "12345",
      });
      expect(result.success).toBe(false);
    });
  });

  describe("logWorkoutSchema", () => {
    it("accepts valid workout with sets", () => {
      const result = logWorkoutSchema.safeParse({
        sets: [
          { exercise_id: 1, weight: 50, reps: 10, duration_seconds: null },
        ],
      });
      expect(result.success).toBe(true);
    });

    it("rejects empty sets", () => {
      const result = logWorkoutSchema.safeParse({ sets: [] });
      expect(result.success).toBe(false);
    });

    it("rejects set with no weight, reps, or duration", () => {
      const result = logWorkoutSchema.safeParse({
        sets: [
          { exercise_id: 1, weight: 0, reps: 0, duration_seconds: null },
        ],
      });
      expect(result.success).toBe(false);
    });

    it("accepts set with duration only", () => {
      const result = logWorkoutSchema.safeParse({
        sets: [
          { exercise_id: 1, weight: 0, reps: 0, duration_seconds: 60 },
        ],
      });
      expect(result.success).toBe(true);
    });
  });

  describe("exerciseSchema", () => {
    it("accepts valid exercise", () => {
      const result = exerciseSchema.safeParse({
        name: "Bench Press",
        description: "Chest exercise",
      });
      expect(result.success).toBe(true);
    });

    it("rejects empty name", () => {
      const result = exerciseSchema.safeParse({ name: "" });
      expect(result.success).toBe(false);
    });

    it("rejects name over 200 chars", () => {
      const result = exerciseSchema.safeParse({
        name: "a".repeat(201),
      });
      expect(result.success).toBe(false);
    });
  });
});
