import { DemoFlagged } from './demo-flagged';

export interface ScholarshipData {
  id: string;
  countrySlug: string;
  name: string;
  coveragePercent: number;
  englishFriendly: boolean;
  deadline: Date | null;
  description: string;
  isDemoData: boolean;
}

/** Повторяет server-rust-legacy/src/domain/scholarship.rs. */
export class Scholarship implements DemoFlagged, ScholarshipData {
  readonly id: string;
  readonly countrySlug: string;
  readonly name: string;
  readonly coveragePercent: number;
  readonly englishFriendly: boolean;
  readonly deadline: Date | null;
  readonly description: string;
  readonly isDemoData: boolean;

  constructor(data: ScholarshipData) {
    this.id = data.id;
    this.countrySlug = data.countrySlug;
    this.name = data.name;
    this.coveragePercent = data.coveragePercent;
    this.englishFriendly = data.englishFriendly;
    this.deadline = data.deadline;
    this.description = data.description;
    this.isDemoData = data.isDemoData;
  }

  isFullCoverage(): boolean {
    return this.coveragePercent >= 100;
  }
}
