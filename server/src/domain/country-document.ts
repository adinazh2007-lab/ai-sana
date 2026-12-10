export interface CountryDocumentData {
  countrySlug: string;
  documentKey: string;
  required: boolean;
  note: string | null;
}

/** Связь "в этой стране нужен этот документ" - required + необязательная заметка. */
export class CountryDocument implements CountryDocumentData {
  readonly countrySlug: string;
  readonly documentKey: string;
  readonly required: boolean;
  readonly note: string | null;

  constructor(data: CountryDocumentData) {
    this.countrySlug = data.countrySlug;
    this.documentKey = data.documentKey;
    this.required = data.required;
    this.note = data.note;
  }
}
