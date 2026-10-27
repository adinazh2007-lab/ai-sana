/**
 * actual/required, зажатое в [0, 1]; required<=0 всегда даёт 1
 * (нет требования - не ограничивает). Используется ChanceService и
 * TravelService для скоринга (server-rust-legacy/src/services/*.rs).
 */
export function ratio(actual: number, required: number): number {
  if (required <= 0) return 1.0;
  return Math.min(Math.max(actual / required, 0), 1);
}
