import { DemoFlagged } from './demo-flagged';

export interface VisaInfoData {
  countrySlug: string;
  visaType: string;
  whereToApply: string;
  processingTime: string;
  feeUsd: number | null;
  applyMonthsBefore: number;
  financialProofUsd: number | null;
  officialUrl: string;
  notes: string | null;
  isDemoData: boolean;
}

/** Виза страны для учёбы: тип, куда подавать, сроки, сбор, нужная сумма на счёте. */
export class VisaInfo implements DemoFlagged, VisaInfoData {
  readonly countrySlug: string;
  readonly visaType: string;
  readonly whereToApply: string;
  readonly processingTime: string;
  readonly feeUsd: number | null;
  readonly applyMonthsBefore: number;
  readonly financialProofUsd: number | null;
  readonly officialUrl: string;
  readonly notes: string | null;
  readonly isDemoData: boolean;

  constructor(data: VisaInfoData) {
    this.countrySlug = data.countrySlug;
    this.visaType = data.visaType;
    this.whereToApply = data.whereToApply;
    this.processingTime = data.processingTime;
    this.feeUsd = data.feeUsd;
    this.applyMonthsBefore = data.applyMonthsBefore;
    this.financialProofUsd = data.financialProofUsd;
    this.officialUrl = data.officialUrl;
    this.notes = data.notes;
    this.isDemoData = data.isDemoData;
  }
}
