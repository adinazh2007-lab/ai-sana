export type DocumentCategory = 'admission' | 'visa' | 'scholarship';

export interface DocumentTemplateData {
  key: string;
  title: string;
  description: string;
  category: DocumentCategory;
  howToGet: string;
  guideSlug: string | null;
}

/** Общий шаблон документа (паспорт, транскрипт, мотивационное письмо и т.п.), не привязан к стране. */
export class DocumentTemplate implements DocumentTemplateData {
  readonly key: string;
  readonly title: string;
  readonly description: string;
  readonly category: DocumentCategory;
  readonly howToGet: string;
  readonly guideSlug: string | null;

  constructor(data: DocumentTemplateData) {
    this.key = data.key;
    this.title = data.title;
    this.description = data.description;
    this.category = data.category;
    this.howToGet = data.howToGet;
    this.guideSlug = data.guideSlug;
  }
}
