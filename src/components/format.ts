/** 7 -> "07" */
export function formatOrder(order: number): string {
  return String(order).padStart(2, "0");
}

/** 312820 -> "5:12" */
export function formatDuration(durationMs: number): string {
  const seconds = Math.floor(durationMs / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
