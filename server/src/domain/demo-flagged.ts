/** Повторяет трейт DemoFlagged из server-rust-legacy/src/domain/mod.rs. */
export interface DemoFlagged {
  isDemoData: boolean;
}

/** true, если хотя бы один элемент помечен как демо-данные. */
export function anyDemo(items: readonly DemoFlagged[]): boolean {
  return items.some((item) => item.isDemoData);
}
