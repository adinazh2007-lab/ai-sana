import { DemoFlagged } from './demo-flagged';

export interface UniversityData {
  id: string;
  countrySlug: string;
  name: string;
  city: string;
  englishPrograms: boolean;
  tuitionUsdPerYear: number;
  minGpa: number;
  minIelts: number;
  website: string | null;
  imageUrl?: string | null;
  isDemoData: boolean;
}

/** Повторяет server-rust-legacy/src/domain/university.rs. */
export class University implements DemoFlagged, UniversityData {
  readonly id: string;
  readonly countrySlug: string;
  readonly name: string;
  readonly city: string;
  readonly englishPrograms: boolean;
  readonly tuitionUsdPerYear: number;
  readonly minGpa: number;
  readonly minIelts: number;
  readonly website: string | null;
  readonly imageUrl: string | null;
  readonly isDemoData: boolean;

  constructor(data: UniversityData) {
    this.id = data.id;
    this.countrySlug = data.countrySlug;
    this.name = data.name;
    this.city = data.city;
    this.englishPrograms = data.englishPrograms;
    this.tuitionUsdPerYear = data.tuitionUsdPerYear;
    this.minGpa = data.minGpa;
    this.minIelts = data.minIelts;
    this.website = data.website;
    this.imageUrl = data.imageUrl ?? null;
    this.isDemoData = data.isDemoData;
  }

  meetsMinimum(gpa: number, ielts: number): boolean {
    return gpa >= this.minGpa && ielts >= this.minIelts;
  }
}
