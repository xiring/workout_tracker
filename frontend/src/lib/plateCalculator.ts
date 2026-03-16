/** Standard barbell weight in kg */
const BAR_WEIGHT = 20;

/** Common plate weights (kg) - both sides */
const DEFAULT_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25, 0.5];

export type PlateCombo = {
  perSide: number[];
  total: number;
  display: string;
};

/**
 * Suggest plate combinations for a target weight.
 * Target is total bar + plates. Returns plates per side.
 */
export function getPlateCombos(
  targetKg: number,
  barKg: number = BAR_WEIGHT,
  availablePlates: number[] = DEFAULT_PLATES
): PlateCombo[] {
  const perSide = (targetKg - barKg) / 2;
  if (perSide <= 0) {
    return [{ perSide: [], total: barKg, display: "Bar only" }];
  }

  const sorted = [...availablePlates].sort((a, b) => b - a);
  const combo = findBestCombo(perSide, sorted);
  const total = barKg + combo.reduce((s, p) => s + p * 2, 0);
  const display = combo.length === 0
    ? "Bar only"
    : combo.map((p) => `${p}×2`).join(" + ") + ` (each side) = ${total.toFixed(1)} kg`;

  return [{ perSide: combo, total, display }];
}

function findBestCombo(target: number, plates: number[]): number[] {
  const result: number[] = [];
  let remaining = target;
  for (const p of plates) {
    while (remaining >= p - 0.01) {
      result.push(p);
      remaining -= p;
    }
  }
  return result;
}
