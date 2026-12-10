export interface LetterSkeletonAnswers {
  whoAreYou?: string;
  whyField?: string;
  keyExperience?: string;
  achievement?: string;
  whyUniversity?: string;
  goals?: string;
  whyYou?: string;
}

export interface LetterSkeletonInput {
  answers: LetterSkeletonAnswers;
  targetUniversity?: string;
  language?: 'ru' | 'en';
}

function val(
  answer: string | undefined,
  hintRu: string,
  hintEn: string,
  ru: boolean,
): string {
  const text = answer?.trim();
  if (text) return text;
  return ru ? `[${hintRu}]` : `[${hintEn}]`;
}

/**
 * Собирает черновик-скелет письма из ответов конструктора - структура фиксирована
 * (5 абзацев), пустые ответы заменяются подсказками в квадратных скобках, которые
 * нужно дописать своими словами. Ничего не сочиняет за пользователя.
 */
export function buildLetterSkeleton(input: LetterSkeletonInput): string {
  const ru = input.language !== 'en';
  const a = input.answers;
  const university = input.targetUniversity?.trim();

  if (ru) {
    const paragraphs = [
      `Меня зовут ${val(a.whoAreYou, 'представьтесь и расскажите пару слов о себе', '', ru)}. Я выбрал направление ${val(a.whyField, 'назовите направление и объясните, почему оно вам интересно', '', ru)}.`,
      `Мой опыт в этой области включает ${val(a.keyExperience, 'добавьте конкретный пример учёбы, проекта или работы', '', ru)}. Особенно я горжусь тем, что ${val(a.achievement, 'добавьте конкретное достижение с цифрами или результатом', '', ru)}.`,
      `${university ? university : '[укажите университет]'} привлекает меня тем, что ${val(a.whyUniversity, 'объясните, почему именно этот университет и программа', '', ru)}.`,
      `Я считаю, что подхожу для этой программы, потому что ${val(a.whyYou, 'добавьте свои сильные стороны, которые пригодятся на программе', '', ru)}.`,
      `После завершения учёбы я планирую ${val(a.goals, 'добавьте конкретные планы после выпуска и как эта программа в них поможет', '', ru)}.`,
    ];
    return paragraphs.join('\n\n');
  }

  const paragraphs = [
    `My name is ${val(a.whoAreYou, '', 'introduce yourself briefly', ru)}. I chose ${val(a.whyField, '', 'name your field and why it interests you', ru)} as my field of study.`,
    `My experience in this area includes ${val(a.keyExperience, '', 'add a concrete example of study, a project or work', ru)}. I am especially proud that ${val(a.achievement, '', 'add a specific achievement with numbers or a result', ru)}.`,
    `${university ? university : '[name the university]'} appeals to me because ${val(a.whyUniversity, '', 'explain why this specific university and program', ru)}.`,
    `I believe I am a good fit for this program because ${val(a.whyYou, '', 'add your strengths that will be useful in the program', ru)}.`,
    `After graduating, I plan to ${val(a.goals, '', 'add concrete plans after graduation and how this program helps', ru)}.`,
  ];
  return paragraphs.join('\n\n');
}
