export interface LetterDraftData {
  id: string;
  userId: string;
  title: string;
  targetCountrySlug: string | null;
  targetUniversity: string | null;
  answers: unknown;
  text: string;
  createdAt: Date;
  updatedAt: Date;
}

/** Черновик мотивационного письма пользователя. */
export class LetterDraft implements LetterDraftData {
  readonly id: string;
  readonly userId: string;
  readonly title: string;
  readonly targetCountrySlug: string | null;
  readonly targetUniversity: string | null;
  readonly answers: unknown;
  readonly text: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(data: LetterDraftData) {
    this.id = data.id;
    this.userId = data.userId;
    this.title = data.title;
    this.targetCountrySlug = data.targetCountrySlug;
    this.targetUniversity = data.targetUniversity;
    this.answers = data.answers;
    this.text = data.text;
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
  }
}
