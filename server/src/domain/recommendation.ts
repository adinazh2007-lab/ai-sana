/** Повторяет server-rust-legacy/src/domain/recommendation.rs. */

export type ChanceLevel = 'high' | 'medium' | 'low';

export function chanceLevelFromPercent(percent: number): ChanceLevel {
  if (percent >= 70) return 'high';
  if (percent >= 40) return 'medium';
  return 'low';
}

/**
 * 'database' существует для паритета с Rust-версией, но ни там, ни тут
 * ни один сервис его не возвращает (все ИИ-эндпоинты отдают либо 'ai',
 * либо 'fallback').
 */
export type AiSource = 'database' | 'ai' | 'fallback';

export class ChanceResult {
  countrySlug!: string;
  countryName!: string;
  percent!: number;
  level!: ChanceLevel;
  improveTips!: string[];
}

export class RecommendationReason {
  countrySlug!: string;
  countryName!: string;
  matchPercent!: number;
  reasons!: string[];
  source!: AiSource;
  generatedAt!: string;
}
