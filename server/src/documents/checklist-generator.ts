import { DocumentTemplate } from '../domain/document-template';
import { CountryDocument } from '../domain/country-document';
import { Scholarship } from '../domain/scholarship';
import { University } from '../domain/university';

export interface ChecklistItem {
  key: string;
  title: string;
  description: string;
  howToGet: string;
  required: boolean;
  guideSlug: string | null;
  category: 'admission' | 'visa' | 'scholarship';
  suggestedMonth: number;
  note?: string;
}

export interface ChecklistInput {
  countryDocuments: { link: CountryDocument; document: DocumentTemplate }[];
  scholarships: Scholarship[];
  universities: University[];
  /** За сколько месяцев до старта обычно подают на визу - есть, если в базе есть VisaInfo для страны. */
  applyMonthsBefore?: number;
  ielts?: number;
  targetField?: string;
}

const CREATIVE_FIELD_PATTERN =
  /it|дизайн|архитект|медиа|искусств|design|media/i;

function average(values: number[]): number {
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function monthFor(
  category: ChecklistItem['category'],
  applyMonthsBefore: number,
): number {
  // Документы на поступление и стипендию готовятся раньше, виза - ближе к отъезду,
  // к сроку её подачи (applyMonthsBefore до старта программы).
  if (category === 'visa') return applyMonthsBefore;
  if (category === 'scholarship') return applyMonthsBefore + 4;
  return applyMonthsBefore + 3;
}

/**
 * Персональный чек-лист документов: чистая функция без обращения к БД -
 * список формируют факты о стране (CountryDocument/DocumentTemplate), наличие
 * стипендий, профиль студента (IELTS, направление). Без внешнего ИИ.
 */
export function buildDocumentChecklist(input: ChecklistInput): ChecklistItem[] {
  const applyMonthsBefore = input.applyMonthsBefore ?? 6;
  const items: ChecklistItem[] = [];

  const requiredIelts =
    input.universities.length > 0
      ? average(input.universities.map((u) => u.minIelts))
      : null;

  for (const { link, document } of input.countryDocuments) {
    const category = document.category;
    let note = link.note ?? undefined;

    if (
      document.key === 'ielts' &&
      requiredIelts !== null &&
      input.ielts !== undefined &&
      input.ielts < requiredIelts - 0.3
    ) {
      note =
        `Текущий результат ниже среднего требования вузов страны (${requiredIelts.toFixed(1)})` +
        ' - стоит пересдать или дополнительно готовиться.';
    }

    items.push({
      key: document.key,
      title: document.title,
      description: document.description,
      howToGet: document.howToGet,
      required: link.required,
      guideSlug: document.guideSlug,
      category,
      suggestedMonth: monthFor(category, applyMonthsBefore),
      note,
    });
  }

  if (input.scholarships.length > 0) {
    const forScholarship: {
      key: string;
      title: string;
      description: string;
      howToGet: string;
      guideSlug: string | null;
    }[] = [];
    const motivation = input.countryDocuments.find(
      (cd) => cd.document.key === 'motivation_letter',
    )?.document;
    const recommendation = input.countryDocuments.find(
      (cd) => cd.document.key === 'recommendation',
    )?.document;
    if (motivation) forScholarship.push(motivation);
    if (recommendation) forScholarship.push(recommendation);

    for (const doc of forScholarship) {
      items.push({
        key: `scholarship_${doc.key}`,
        title: doc.title,
        description: `${doc.description} Для заявки на стипендию обычно нужна отдельная версия, заточенная под конкретную программу.`,
        howToGet: doc.howToGet,
        required: false,
        guideSlug: doc.guideSlug,
        category: 'scholarship',
        suggestedMonth: monthFor('scholarship', applyMonthsBefore),
        note: 'В базе есть стипендии для этой страны - подготовь этот документ и под заявку на них.',
      });
    }
  }

  const hasPortfolioAlready = items.some((i) => i.key === 'portfolio');
  if (
    !hasPortfolioAlready &&
    input.targetField &&
    CREATIVE_FIELD_PATTERN.test(input.targetField)
  ) {
    items.push({
      key: 'portfolio',
      title: 'Портфолио работ',
      description:
        'Подборка проектов/работ по направлению - для творческих, IT и дизайн-специальностей.',
      howToGet:
        'Собирается самостоятельно - см. гайд «Портфолио» с шаблоном описания проекта.',
      required: false,
      guideSlug: 'portfolio',
      category: 'admission',
      suggestedMonth: monthFor('admission', applyMonthsBefore),
      note: 'Рекомендуется для направления, которое ты указал - усиливает заявку.',
    });
  }

  return items;
}
