import { DemoFlagged } from './demo-flagged';

export type Mode = 'study' | 'travel';

export interface CountryData {
  slug: string;
  name: string;
  region: string;
  mode: Mode;
  heroImage: string | null;
  summary: string;
  languages: unknown;
  currency: string;
  avgMonthlyCostUsd: number;
  englishFriendly: boolean;
  isDemoData: boolean;
  bestSeason: string | null;
}

/** Повторяет server-rust-legacy/src/domain/country.rs. */
export class Country implements DemoFlagged, CountryData {
  readonly slug: string;
  readonly name: string;
  readonly region: string;
  readonly mode: Mode;
  readonly heroImage: string | null;
  readonly summary: string;
  readonly languages: unknown;
  readonly currency: string;
  readonly avgMonthlyCostUsd: number;
  readonly englishFriendly: boolean;
  readonly isDemoData: boolean;
  readonly bestSeason: string | null;

  constructor(data: CountryData) {
    this.slug = data.slug;
    this.name = data.name;
    this.region = data.region;
    this.mode = data.mode;
    this.heroImage = data.heroImage;
    this.summary = data.summary;
    this.languages = data.languages;
    this.currency = data.currency;
    this.avgMonthlyCostUsd = data.avgMonthlyCostUsd;
    this.englishFriendly = data.englishFriendly;
    this.isDemoData = data.isDemoData;
    this.bestSeason = data.bestSeason;
  }

  languagesVec(): string[] {
    return Array.isArray(this.languages) ? (this.languages as string[]) : [];
  }

  belongsTo(mode: Mode): boolean {
    return this.mode === mode;
  }
}
