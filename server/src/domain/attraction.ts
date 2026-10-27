import { DemoFlagged } from './demo-flagged';

export type AttractionCategory =
  'history' | 'nature' | 'city' | 'food' | 'culture';

export interface AttractionData {
  id: string;
  countrySlug: string;
  name: string;
  category: AttractionCategory;
  description: string;
  isDemoData: boolean;
}

/** Повторяет server-rust-legacy/src/domain/attraction.rs. */
export class Attraction implements DemoFlagged, AttractionData {
  readonly id: string;
  readonly countrySlug: string;
  readonly name: string;
  readonly category: AttractionCategory;
  readonly description: string;
  readonly isDemoData: boolean;

  constructor(data: AttractionData) {
    this.id = data.id;
    this.countrySlug = data.countrySlug;
    this.name = data.name;
    this.category = data.category;
    this.description = data.description;
    this.isDemoData = data.isDemoData;
  }
}
