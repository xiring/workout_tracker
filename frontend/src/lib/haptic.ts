/** Light vibration for success/feedback. Call on save, delete, etc. */
export function hapticLight() {
  if (typeof navigator !== "undefined" && navigator.vibrate) {
    navigator.vibrate(50);
  }
}

/** Medium vibration for important actions. */
export function hapticMedium() {
  if (typeof navigator !== "undefined" && navigator.vibrate) {
    navigator.vibrate(100);
  }
}
