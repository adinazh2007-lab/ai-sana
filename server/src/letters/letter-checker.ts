export type IssueSeverity = 'info' | 'warn';

export interface LetterIssue {
  type: string;
  severity: IssueSeverity;
  message: string;
  excerpt?: string;
}

export interface LetterCheckInput {
  text: string;
  targetUniversity?: string;
  targetCountry?: string;
  language?: 'ru' | 'en';
}

export interface LetterCheckResult {
  score: number;
  wordCount: number;
  issues: LetterIssue[];
  strengths: string[];
}

const CLICHES_RU = [
  'с детства мечтал',
  'с самого детства',
  'в современном мире',
  'я всегда хотел',
  'трудолюбивый и ответственный',
  'это моя мечта',
  'не секрет, что',
];

const CLICHES_EN = [
  'since i was a child',
  'i have always been passionate',
  'it is my dream',
  'hardworking and responsible',
  "in today's world",
  'ever since i was young',
  'it is no secret that',
];

const GOAL_KEYWORDS_RU = [
  'после учёбы',
  'после выпуска',
  'в будущем',
  'планирую',
  'моя цель',
  'собираюсь',
];
const GOAL_KEYWORDS_EN = [
  'after graduation',
  'in the future',
  'my goal',
  'i plan to',
  'career',
];

const STOPWORDS_RU = new Set([
  'и',
  'в',
  'не',
  'на',
  'я',
  'что',
  'с',
  'как',
  'это',
  'по',
  'к',
  'мой',
  'моя',
  'моё',
  'для',
  'из',
  'от',
  'за',
  'у',
  'о',
  'же',
  'но',
  'а',
  'бы',
  'был',
  'была',
  'было',
  'все',
  'его',
  'её',
  'их',
  'то',
  'так',
  'уже',
  'или',
]);
const STOPWORDS_EN = new Set([
  'the',
  'a',
  'an',
  'and',
  'or',
  'but',
  'of',
  'to',
  'in',
  'on',
  'for',
  'is',
  'it',
  'that',
  'this',
  'with',
  'as',
  'my',
  'i',
  'am',
  'be',
  'was',
  'were',
  'have',
  'has',
  'at',
  'by',
  'from',
]);

function wordsOf(text: string): string[] {
  return text.toLowerCase().match(/[a-zа-яё]+/gi) ?? [];
}

function paragraphsOf(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

function sentencesOf(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function containsAny(lower: string, needles: string[]): string | null {
  return needles.find((n) => lower.includes(n)) ?? null;
}

/**
 * Проверка текста письма по правилам - чистая функция, ничего не переписывает,
 * только советует. Без обращения к внешнему ИИ.
 */
export function checkLetter(input: LetterCheckInput): LetterCheckResult {
  const text = input.text.trim();
  const lower = text.toLowerCase();
  const words = wordsOf(text);
  const wordCount = words.length;

  const issues: LetterIssue[] = [];
  const strengths: string[] = [];
  let score = 100;

  // 1. Объём
  if (wordCount < 250) {
    issues.push({
      type: 'length_short',
      severity: 'warn',
      message: `Текст короткий (${wordCount} слов) - для мотивационного письма обычно нужно 400-800 слов, чтобы раскрыть мысль.`,
    });
    score -= 15;
  } else if (wordCount > 1000) {
    issues.push({
      type: 'length_long',
      severity: 'warn',
      message: `Текст длинный (${wordCount} слов) - приёмная комиссия читает много писем, стоит сократить до 400-800 слов.`,
    });
    score -= 10;
  } else if (wordCount >= 400 && wordCount <= 800) {
    strengths.push(`Объём письма (${wordCount} слов) в хорошем диапазоне.`);
  }

  // 2. Структура
  const paragraphs = paragraphsOf(text);
  if (paragraphs.length < 4 || paragraphs.length > 6) {
    issues.push({
      type: 'structure',
      severity: 'info',
      message: `В письме ${paragraphs.length} абзац(ев) - обычно удобнее читать структуру из 4-6 абзацев (о себе, почему направление, опыт/достижения, почему этот вуз, цели).`,
    });
  } else {
    strengths.push('Структура из нескольких абзацев читается легко.');
  }

  const firstParagraph = (paragraphs[0] ?? '').toLowerCase();
  const cliches = [...CLICHES_RU, ...CLICHES_EN];
  const firstParagraphCliche = containsAny(firstParagraph, cliches);
  if (firstParagraphCliche) {
    issues.push({
      type: 'cliche_opening',
      severity: 'warn',
      message:
        'Первый абзац начинается с шаблонной фразы - приёмная комиссия видит её в сотнях писем, начни с конкретного факта о себе.',
      excerpt: firstParagraphCliche,
    });
    score -= 10;
  }

  // 3. Шаблонные фразы по всему тексту
  const foundCliches = cliches.filter((c) => lower.includes(c));
  if (foundCliches.length > 0) {
    issues.push({
      type: 'cliche',
      severity: 'warn',
      message: `Найдены шаблонные фразы: ${foundCliches.join(', ')}. Замени их на что-то конкретное про себя.`,
    });
    score -= Math.min(20, foundCliches.length * 5);
  }

  // 4. Конкретика: цифры, проценты, годы, названия в кавычках/с заглавной буквы
  const hasNumbers = /\d/.test(text);
  const hasQuotedOrCapitalized =
    /["«][^"»]{2,}["»]|\b[A-ZА-ЯЁ][a-zа-яё]+(?:\s+[A-ZА-ЯЁ][a-zа-яё]+)+\b/.test(
      text,
    );
  if (!hasNumbers && !hasQuotedOrCapitalized) {
    issues.push({
      type: 'low_specificity',
      severity: 'warn',
      message:
        'Мало конкретики - добавь цифры (баллы, место, %), названия проектов/курсов или конкретные достижения.',
    });
    score -= 15;
  } else {
    strengths.push('В тексте есть конкретные детали (цифры или названия).');
  }

  // 5. Упоминание вуза
  if (input.targetUniversity) {
    const universityMentioned = lower.includes(
      input.targetUniversity.toLowerCase(),
    );
    if (!universityMentioned) {
      issues.push({
        type: 'no_university_mention',
        severity: 'warn',
        message: `В тексте не упомянут "${input.targetUniversity}" - объясни, почему именно этот университет, а не общие слова про учёбу за рубежом.`,
      });
      score -= 15;
    } else {
      strengths.push(
        'Университет назван по имени - видно, что письмо не универсальное.',
      );
    }
  }

  // 6. Цели после учёбы
  const goalKeywords = [...GOAL_KEYWORDS_RU, ...GOAL_KEYWORDS_EN];
  const hasGoals = containsAny(lower, goalKeywords);
  if (!hasGoals) {
    issues.push({
      type: 'no_goals',
      severity: 'warn',
      message:
        'Нет блока про планы после учёбы - добавь пару предложений о том, что будешь делать с полученным образованием.',
    });
    score -= 10;
  } else {
    strengths.push('Есть блок про планы на будущее.');
  }

  // 7. Повторы слов
  const stopwords = input.language === 'en' ? STOPWORDS_EN : STOPWORDS_RU;
  const freq = new Map<string, number>();
  for (const w of words) {
    if (w.length < 4 || stopwords.has(w)) continue;
    freq.set(w, (freq.get(w) ?? 0) + 1);
  }
  const overused = [...freq.entries()]
    .filter(([, count]) => count >= 5)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
  if (overused.length > 0) {
    issues.push({
      type: 'repetition',
      severity: 'info',
      message: `Слова встречаются слишком часто: ${overused.map(([w, c]) => `«${w}» (${c} раз)`).join(', ')} - замени часть повторов синонимами.`,
    });
  }

  // 7b. Одинаковые начала предложений (например, подряд "I ... I ... I")
  const sentences = sentencesOf(text);
  const startWords = sentences.map((s) => wordsOf(s)[0] ?? '');
  let repeatedStartRun = 1;
  let maxRepeatedStartRun = 1;
  for (let i = 1; i < startWords.length; i += 1) {
    if (startWords[i] && startWords[i] === startWords[i - 1]) {
      repeatedStartRun += 1;
      maxRepeatedStartRun = Math.max(maxRepeatedStartRun, repeatedStartRun);
    } else {
      repeatedStartRun = 1;
    }
  }
  if (maxRepeatedStartRun >= 3) {
    issues.push({
      type: 'repeated_sentence_start',
      severity: 'info',
      message: `Несколько предложений подряд начинаются одинаково (например, «${startWords[0]}...») - разнообразь начала предложений.`,
    });
  }

  // 8. Длинные предложения
  const longSentences = sentences.filter((s) => wordsOf(s).length > 35);
  if (longSentences.length > 0) {
    issues.push({
      type: 'long_sentences',
      severity: 'info',
      message: `${longSentences.length} предложение(й) длиннее 35 слов - для читаемости разбей их на более короткие.`,
    });
  }

  return {
    score: Math.max(0, Math.min(100, Math.round(score))),
    wordCount,
    issues,
    strengths,
  };
}
