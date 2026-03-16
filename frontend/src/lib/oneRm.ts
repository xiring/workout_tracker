/**
 * Estimate 1RM from weight and reps using Epley formula.
 * 1RM = weight × (1 + reps / 30)
 * Works well for reps 1–12. For reps 0, returns weight.
 */
export function estimate1RM(weight: number, reps: number): number {
  if (weight <= 0) return 0;
  if (reps <= 0) return weight;
  return weight * (1 + reps / 30);
}

/**
 * Alternative: Brzycki formula.
 * 1RM = weight × (36 / (37 - reps))
 */
export function estimate1RMBrzycki(weight: number, reps: number): number {
  if (weight <= 0) return 0;
  if (reps <= 0) return weight;
  if (reps >= 37) return weight;
  return weight * (36 / (37 - reps));
}
