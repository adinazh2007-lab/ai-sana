/**
 * Переносит демо-данные из server-rust-legacy/migrations/000{2,3,4}_*.sql.
 * Все цифры учебные (is_demo_data = true), проверяйте на официальных сайтах.
 *
 * country.avgMonthlyCostUsd пересчитан не из головы, а по открытым данным
 * Всемирного банка: price_level = GDP per capita (NY.GDP.PCAP.CD) / GDP per
 * capita по ППС (NY.GDP.PCAP.PP.CD) - насколько страна дороже/дешевле США по
 * общему уровню цен (США = 1.0). Новое значение = 2000 USD (прежняя оценка
 * для США) * price_level страны. Это всё ещё приближение (общий уровень цен
 * экономики, не специально бюджет студента), поэтому isDemoData остаётся
 * true, но ценность отличий между странами теперь из реальной статистики, а
 * не придумана. Подробности и исходные коэффициенты - в
 * docs/ARCHITECTURE.md#стоимость-жизни-avgmonthlycostusd.
 *
 * Идемпотентность: если в countries уже что-то есть, сидирование пропускается
 * целиком (как и в Rust-версии, где seed - это sqlx-миграция, применяемая
 * ровно один раз; здесь такой же эффект получаем проверкой, а не upsert'ом
 * по каждой строке, так как у universities/scholarships/attractions нет
 * естественного уникального ключа кроме генерируемого id).
 */
import { PrismaClient, Mode, AttractionCategory } from '@prisma/client';

const prisma = new PrismaClient();

interface CountrySeed {
  slug: string;
  name: string;
  region: string;
  mode: Mode;
  summary: string;
  languages: string[];
  currency: string;
  avgMonthlyCostUsd: number;
  englishFriendly: boolean;
  bestSeason: string | null;
}

interface UniversitySeed {
  countrySlug: string;
  name: string;
  city: string;
  englishPrograms: boolean;
  tuitionUsdPerYear: number;
  minGpa: number;
  minIelts: number;
  website: string;
  /** Логотип/эмблема вуза с Wikipedia (REST summary API, originalimage/thumbnail) — реальных фото кампуса для всех нашлось не у всех. */
  imageUrl?: string;
}

interface ScholarshipSeed {
  countrySlug: string;
  name: string;
  coveragePercent: number;
  englishFriendly: boolean;
  deadline: string | null;
  description: string;
}

interface AttractionSeed {
  countrySlug: string;
  name: string;
  category: AttractionCategory;
  description: string;
}

const countries: CountrySeed[] = [
  // 0002_seed.sql
  {
    slug: 'south-korea',
    name: 'Южная Корея',
    region: 'Восточная Азия',
    mode: 'study',
    summary:
      'Сильные технические и инженерные программы, много стипендий для иностранцев, доступная жизнь по сравнению с Европой.',
    languages: ['Корейский', 'Английский'],
    currency: 'KRW',
    avgMonthlyCostUsd: 1148, // World Bank price_level 0.574 x $2000 (анкор - США)
    englishFriendly: true,
    bestSeason: null,
  },
  {
    slug: 'germany',
    name: 'Германия',
    region: 'Европа',
    mode: 'study',
    summary:
      'Бесплатное или дешёвое обучение в государственных вузах, сильная инженерная школа, много программ на английском в магистратуре.',
    languages: ['Немецкий', 'Английский'],
    currency: 'EUR',
    avgMonthlyCostUsd: 1605, // World Bank price_level 0.802 x $2000 (анкор - США)
    englishFriendly: true,
    bestSeason: null,
  },
  {
    slug: 'czechia',
    name: 'Чехия',
    region: 'Европа',
    mode: 'study',
    summary:
      'Невысокая стоимость жизни, вузы с программами на английском, удобное расположение в центре Европы.',
    languages: ['Чешский', 'Английский'],
    currency: 'CZK',
    avgMonthlyCostUsd: 1188, // World Bank price_level 0.594 x $2000 (анкор - США)
    englishFriendly: true,
    bestSeason: null,
  },
  {
    slug: 'georgia',
    name: 'Грузия',
    region: 'Кавказ',
    mode: 'travel',
    summary:
      'Горы, старые города и виноделие в одной поездке, виза не нужна для многих стран, доступные цены.',
    languages: ['Грузинский', 'Русский'],
    currency: 'GEL',
    avgMonthlyCostUsd: 659, // World Bank price_level 0.329 x $2000 (анкор - США)
    englishFriendly: false,
    bestSeason: 'autumn',
  },
  {
    slug: 'turkey',
    name: 'Турция',
    region: 'Евразия',
    mode: 'travel',
    summary:
      'Пляжи, история и восточный колорит, развитая туристическая инфраструктура, разнообразные бюджеты поездок.',
    languages: ['Турецкий'],
    currency: 'TRY',
    avgMonthlyCostUsd: 821, // World Bank price_level 0.411 x $2000 (анкор - США)
    englishFriendly: false,
    bestSeason: 'spring',
  },
  {
    slug: 'kyrgyzstan',
    name: 'Кыргызстан',
    region: 'Центральная Азия',
    mode: 'travel',
    summary:
      'Горные озёра и треккинг, минимальные визовые требования для многих стран, низкие цены на жильё и еду.',
    languages: ['Киргизский', 'Русский'],
    currency: 'KGS',
    avgMonthlyCostUsd: 668, // World Bank price_level 0.334 x $2000 (анкор - США)
    englishFriendly: false,
    bestSeason: 'summer',
  },
  // 0003_more_countries.sql
  {
    slug: 'poland',
    name: 'Польша',
    region: 'Европа',
    mode: 'study',
    summary:
      'Доступное обучение в ЕС, много программ на английском, близость к другим европейским странам.',
    languages: ['Польский', 'Английский'],
    currency: 'PLN',
    avgMonthlyCostUsd: 1047, // World Bank price_level 0.524 x $2000 (анкор - США)
    englishFriendly: true,
    bestSeason: null,
  },
  {
    slug: 'malaysia',
    name: 'Малайзия',
    region: 'Юго-Восточная Азия',
    mode: 'study',
    summary:
      'Недорогое образование с британскими и австралийскими партнёрскими программами, тёплый климат.',
    languages: ['Малайский', 'Английский'],
    currency: 'MYR',
    avgMonthlyCostUsd: 633, // World Bank price_level 0.316 x $2000 (анкор - США)
    englishFriendly: true,
    bestSeason: null,
  },
  {
    slug: 'china',
    name: 'Китай',
    region: 'Восточная Азия',
    mode: 'study',
    summary:
      'Сильные технические вузы, крупные государственные стипендии, растущее число программ на английском.',
    languages: ['Китайский', 'Английский'],
    currency: 'CNY',
    avgMonthlyCostUsd: 945, // World Bank price_level 0.473 x $2000 (анкор - США)
    englishFriendly: true,
    bestSeason: null,
  },
  {
    slug: 'uae',
    name: 'ОАЭ',
    region: 'Ближний Восток',
    mode: 'study',
    summary:
      'Кампусы международных университетов, современная инфраструктура, обучение преимущественно на английском.',
    languages: ['Арабский', 'Английский'],
    currency: 'AED',
    avgMonthlyCostUsd: 1267, // World Bank price_level 0.634 x $2000 (анкор - США)
    englishFriendly: true,
    bestSeason: null,
  },
  {
    slug: 'uzbekistan',
    name: 'Узбекистан',
    region: 'Центральная Азия',
    mode: 'travel',
    summary: 'Древние города Шёлкового пути, архитектура Самарканда и Бухары, доступные цены.',
    languages: ['Узбекский', 'Русский'],
    currency: 'UZS',
    avgMonthlyCostUsd: 584, // World Bank price_level 0.292 x $2000 (анкор - США)
    englishFriendly: false,
    bestSeason: 'spring',
  },
  {
    slug: 'azerbaijan',
    name: 'Азербайджан',
    region: 'Кавказ',
    mode: 'travel',
    summary:
      'Контраст современного Баку и горных деревень, кавказская кухня, виза не нужна для многих стран.',
    languages: ['Азербайджанский', 'Русский'],
    currency: 'AZN',
    avgMonthlyCostUsd: 568, // World Bank price_level 0.284 x $2000 (анкор - США)
    englishFriendly: false,
    bestSeason: 'autumn',
  },
  {
    slug: 'thailand',
    name: 'Таиланд',
    region: 'Юго-Восточная Азия',
    mode: 'travel',
    summary: 'Пляжи, храмы и уличная еда, развитая туристическая инфраструктура на любой бюджет.',
    languages: ['Тайский', 'Английский'],
    currency: 'THB',
    avgMonthlyCostUsd: 614, // World Bank price_level 0.307 x $2000 (анкор - США)
    englishFriendly: true,
    bestSeason: 'winter',
  },
  {
    slug: 'indonesia',
    name: 'Индонезия',
    region: 'Юго-Восточная Азия',
    mode: 'travel',
    summary: 'Бали с его пляжами, рисовыми террасами и храмами, йога- и сёрф-культура, развитая туристическая инфраструктура.',
    languages: ['Индонезийский', 'Английский'],
    currency: 'IDR',
    avgMonthlyCostUsd: 681, // World Bank price_level 0.340 x $2000 (анкор - США)
    englishFriendly: true,
    bestSeason: 'summer',
  },
  {
    slug: 'egypt',
    name: 'Египет',
    region: 'Северная Африка',
    mode: 'travel',
    summary: 'Древние пирамиды и храмы, Красное море для дайвинга, доступные пакетные туры.',
    languages: ['Арабский', 'Английский'],
    currency: 'EGP',
    avgMonthlyCostUsd: 305, // World Bank price_level 0.153 x $2000 (анкор - США)
    englishFriendly: true,
    bestSeason: 'winter',
  },
  // 0004_usa.sql
  {
    slug: 'usa',
    name: 'США',
    region: 'Северная Америка',
    mode: 'study',
    summary:
      'Топовые технические университеты мира, студенческая виза F-1, климат сильно зависит от штата. ' +
      'Виза F-1 пошагово: 1) получить зачисление и форму I-20 от университета; 2) оплатить сбор SEVIS; ' +
      '3) заполнить анкету DS-160 и записаться на собеседование; 4) подтвердить финансы на собеседовании и получить визу. ' +
      'Правила и сроки уточняй на сайте посольства.',
    languages: ['Английский'],
    currency: 'USD',
    avgMonthlyCostUsd: 2000, // анкор (price_level США = 1.0 по определению)
    englishFriendly: true,
    bestSeason: null,
  },
];

const universities: UniversitySeed[] = [
  { countrySlug: 'south-korea', name: 'Корейский университет (Korea University)', city: 'Сеул', englishPrograms: true, tuitionUsdPerYear: 8000, minGpa: 3.3, minIelts: 6.0, website: 'https://www.korea.ac.kr', imageUrl: 'https://upload.wikimedia.org/wikipedia/en/thumb/f/f6/Korea_University_Global_Symbol.svg/250px-Korea_University_Global_Symbol.svg.png' },
  { countrySlug: 'south-korea', name: 'Университет Йонсей', city: 'Сеул', englishPrograms: true, tuitionUsdPerYear: 9000, minGpa: 3.4, minIelts: 6.0, website: 'https://www.yonsei.ac.kr', imageUrl: 'https://upload.wikimedia.org/wikipedia/en/thumb/9/95/YonseiUniversityEmblem.svg/250px-YonseiUniversityEmblem.svg.png' },
  { countrySlug: 'south-korea', name: 'KAIST', city: 'Тэджон', englishPrograms: true, tuitionUsdPerYear: 7000, minGpa: 3.6, minIelts: 6.5, website: 'https://www.kaist.ac.kr', imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/KAIST_logo.svg/250px-KAIST_logo.svg.png' },
  { countrySlug: 'germany', name: 'Мюнхенский технический университет (TUM)', city: 'Мюнхен', englishPrograms: true, tuitionUsdPerYear: 0, minGpa: 3.3, minIelts: 6.5, website: 'https://www.tum.de', imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Logo_of_the_Technical_University_of_Munich.svg/500px-Logo_of_the_Technical_University_of_Munich.svg.png' },
  { countrySlug: 'germany', name: 'RWTH Aachen', city: 'Аахен', englishPrograms: true, tuitionUsdPerYear: 0, minGpa: 3.2, minIelts: 6.0, website: 'https://www.rwth-aachen.de', imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/0/0a/SuperC_-_bei_Nacht.jpg' },
  { countrySlug: 'germany', name: 'Берлинский университет имени Гумбольдта', city: 'Берлин', englishPrograms: true, tuitionUsdPerYear: 0, minGpa: 3.3, minIelts: 6.5, website: 'https://www.hu-berlin.de', imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/ce/Huberlin-logo.svg/960px-Huberlin-logo.svg.png' },
  { countrySlug: 'czechia', name: 'Карлов университет', city: 'Прага', englishPrograms: true, tuitionUsdPerYear: 4000, minGpa: 3.0, minIelts: 6.0, website: 'https://www.cuni.cz', imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/Charles-University-symbol-4.svg/330px-Charles-University-symbol-4.svg.png' },
  { countrySlug: 'czechia', name: 'Чешский технический университет (CTU)', city: 'Прага', englishPrograms: true, tuitionUsdPerYear: 3500, minGpa: 3.0, minIelts: 6.0, website: 'https://www.cvut.cz', imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a8/CVUT_znak.svg/250px-CVUT_znak.svg.png' },
  { countrySlug: 'poland', name: 'Варшавский университет', city: 'Варшава', englishPrograms: true, tuitionUsdPerYear: 3500, minGpa: 3.0, minIelts: 6.0, website: 'https://www.uw.edu.pl', imageUrl: 'https://upload.wikimedia.org/wikipedia/en/thumb/3/31/POL_University_of_Warsaw_logo.svg/330px-POL_University_of_Warsaw_logo.svg.png' },
  { countrySlug: 'poland', name: 'Ягеллонский университет', city: 'Краков', englishPrograms: true, tuitionUsdPerYear: 3800, minGpa: 3.1, minIelts: 6.0, website: 'https://www.uj.edu.pl', imageUrl: 'https://upload.wikimedia.org/wikipedia/en/thumb/5/59/POL_Jagiellonian_University_logo.svg/120px-POL_Jagiellonian_University_logo.svg.png' },
  { countrySlug: 'poland', name: 'Варшавская политехника', city: 'Варшава', englishPrograms: true, tuitionUsdPerYear: 3000, minGpa: 3.0, minIelts: 5.5, website: 'https://www.pw.edu.pl', imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4d/Gmach_G%C5%82%C3%B3wny_Politechniki_Warszawskiej_2018.jpg/960px-Gmach_G%C5%82%C3%B3wny_Politechniki_Warszawskiej_2018.jpg' },
  { countrySlug: 'malaysia', name: 'University of Malaya', city: 'Куала-Лумпур', englishPrograms: true, tuitionUsdPerYear: 4000, minGpa: 3.0, minIelts: 6.0, website: 'https://www.um.edu.my' },
  { countrySlug: 'malaysia', name: 'Universiti Putra Malaysia', city: 'Серданг', englishPrograms: true, tuitionUsdPerYear: 3200, minGpa: 2.8, minIelts: 5.5, website: 'https://www.upm.edu.my', imageUrl: 'https://upload.wikimedia.org/wikipedia/en/a/a3/Coat_of_Arms_of_Universiti_Putra_Malaysia.png' },
  { countrySlug: 'china', name: 'Университет Цинхуа', city: 'Пекин', englishPrograms: true, tuitionUsdPerYear: 5000, minGpa: 3.5, minIelts: 6.5, website: 'https://www.tsinghua.edu.cn', imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Tsinghua_University_Logo.svg/330px-Tsinghua_University_Logo.svg.png' },
  { countrySlug: 'china', name: 'Университет Фудань', city: 'Шанхай', englishPrograms: true, tuitionUsdPerYear: 4500, minGpa: 3.3, minIelts: 6.0, website: 'https://www.fudan.edu.cn', imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Fudan_University_Logo.svg/960px-Fudan_University_Logo.svg.png' },
  { countrySlug: 'uae', name: 'American University of Sharjah', city: 'Шарджа', englishPrograms: true, tuitionUsdPerYear: 15000, minGpa: 3.2, minIelts: 6.5, website: 'https://www.aus.edu', imageUrl: 'https://upload.wikimedia.org/wikipedia/en/c/c8/American_University_of_Sharjah_%28emblem%29.png' },
  { countrySlug: 'uae', name: 'University of Dubai', city: 'Дубай', englishPrograms: true, tuitionUsdPerYear: 10000, minGpa: 3.0, minIelts: 6.0, website: 'https://www.ud.ac.ae' },
  { countrySlug: 'usa', name: 'Массачусетский технологический институт (MIT)', city: 'Кембридж', englishPrograms: true, tuitionUsdPerYear: 57000, minGpa: 3.9, minIelts: 7.0, website: 'https://www.mit.edu', imageUrl: 'https://upload.wikimedia.org/wikipedia/en/thumb/4/44/MIT_Seal.svg/330px-MIT_Seal.svg.png' },
  { countrySlug: 'usa', name: 'Университет Карнеги-Меллона (CMU)', city: 'Питтсбург', englishPrograms: true, tuitionUsdPerYear: 59000, minGpa: 3.8, minIelts: 7.0, website: 'https://www.cmu.edu', imageUrl: 'https://upload.wikimedia.org/wikipedia/en/thumb/b/bb/Carnegie_Mellon_University_seal.svg/330px-Carnegie_Mellon_University_seal.svg.png' },
  { countrySlug: 'usa', name: 'Технологический институт Джорджии (Georgia Tech)', city: 'Атланта', englishPrograms: true, tuitionUsdPerYear: 33000, minGpa: 3.6, minIelts: 6.5, website: 'https://www.gatech.edu', imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6c/Georgia_Tech_seal.svg/960px-Georgia_Tech_seal.svg.png' },
  { countrySlug: 'usa', name: 'Университет Иллинойса в Урбане-Шампейне (UIUC)', city: 'Урбана-Шампейн', englishPrograms: true, tuitionUsdPerYear: 34000, minGpa: 3.5, minIelts: 6.5, website: 'https://illinois.edu', imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/af/University_of_Illinois_seal.svg/250px-University_of_Illinois_seal.svg.png' },
  { countrySlug: 'usa', name: 'Университет штата Аризона (Темпе)', city: 'Темпе', englishPrograms: true, tuitionUsdPerYear: 29000, minGpa: 3.0, minIelts: 6.0, website: 'https://www.asu.edu', imageUrl: 'https://upload.wikimedia.org/wikipedia/en/thumb/a/a1/Arizona_State_University_seal.svg/250px-Arizona_State_University_seal.svg.png' },
  { countrySlug: 'usa', name: 'Университет Аризоны (Тусон)', city: 'Тусон', englishPrograms: true, tuitionUsdPerYear: 28000, minGpa: 3.0, minIelts: 6.0, website: 'https://www.arizona.edu', imageUrl: 'https://upload.wikimedia.org/wikipedia/en/thumb/e/e4/University_of_Arizona_seal.svg/250px-University_of_Arizona_seal.svg.png' },
];

const scholarships: ScholarshipSeed[] = [
  { countrySlug: 'south-korea', name: 'Korean Government Scholarship Program (GKS)', coveragePercent: 100, englishFriendly: true, deadline: '2027-02-01', description: 'Полное покрытие обучения, проживания и ежемесячной стипендии для иностранных студентов.' },
  { countrySlug: 'south-korea', name: 'Стипендия университета для магистрантов', coveragePercent: 50, englishFriendly: true, deadline: '2027-05-01', description: 'Частичное покрытие обучения при высоком среднем балле.' },
  { countrySlug: 'germany', name: 'DAAD Scholarship', coveragePercent: 100, englishFriendly: true, deadline: '2027-10-15', description: 'Стипендия DAAD для иностранных студентов магистратуры и аспирантуры.' },
  { countrySlug: 'czechia', name: 'Government Scholarship for Developing Countries', coveragePercent: 100, englishFriendly: true, deadline: '2027-04-30', description: 'Стипендия правительства Чехии для студентов из развивающихся стран.' },
  { countrySlug: 'poland', name: 'NAWA Scholarship', coveragePercent: 100, englishFriendly: true, deadline: '2027-03-15', description: 'Стипендия польского агентства академического обмена для иностранных студентов.' },
  { countrySlug: 'malaysia', name: 'Malaysia International Scholarship', coveragePercent: 100, englishFriendly: true, deadline: '2027-06-30', description: 'Государственная стипендия Малайзии для магистрантов и аспирантов из-за рубежа.' },
  { countrySlug: 'china', name: 'Chinese Government Scholarship (CSC)', coveragePercent: 100, englishFriendly: true, deadline: '2027-04-01', description: 'Полное покрытие обучения, проживания и стипендии от правительства Китая.' },
  { countrySlug: 'uae', name: 'University Merit Scholarship', coveragePercent: 50, englishFriendly: true, deadline: '2027-05-15', description: 'Частичная стипендия университетов ОАЭ при высоком среднем балле.' },
  { countrySlug: 'usa', name: 'Болашак (Казахстан)', coveragePercent: 100, englishFriendly: true, deadline: null, description: 'Государственная программа Казахстана для обучения за рубежом, для граждан Казахстана. Условия и набор уточняй на официальном сайте.' },
  { countrySlug: 'usa', name: 'Fulbright (США)', coveragePercent: 100, englishFriendly: true, deadline: null, description: 'Программа для магистратуры и докторантуры иностранных студентов, отбор по конкурсу. Условия и набор уточняй на официальном сайте.' },
  { countrySlug: 'usa', name: 'Стипендии университетов (пример)', coveragePercent: 50, englishFriendly: true, deadline: null, description: 'Частичное покрытие стоимости обучения, нужен высокий GPA. Условия зависят от конкретного университета.' },
];

const attractions: AttractionSeed[] = [
  { countrySlug: 'georgia', name: 'Старый Тбилиси', category: 'city', description: 'Исторический центр столицы с узкими улочками, серными банями и видом на крепость Нарикала.' },
  { countrySlug: 'georgia', name: 'Казбеги', category: 'nature', description: 'Горный посёлок у подножия горы Казбек с видом на церковь Гергети Цминда Самеба.' },
  { countrySlug: 'georgia', name: 'Мцхета', category: 'history', description: 'Древняя столица Грузии с монастырём Джвари и собором Светицховели.' },
  { countrySlug: 'georgia', name: 'Кахетия', category: 'food', description: 'Главный винодельческий регион страны с дегустациями и застольями.' },
  { countrySlug: 'georgia', name: 'Батуми', category: 'city', description: 'Черноморский курорт с набережной, парками и современной архитектурой.' },
  { countrySlug: 'georgia', name: 'Вардзия', category: 'history', description: 'Пещерный монастырский комплекс, высеченный в скале в XII веке.' },
  { countrySlug: 'turkey', name: 'Стамбул: Айя-София и Султанахмет', category: 'history', description: 'Исторический центр Стамбула с Голубой мечетью и Айя-Софией.' },
  { countrySlug: 'turkey', name: 'Каппадокия', category: 'nature', description: 'Долины с причудливыми скалами и полёты на воздушных шарах.' },
  { countrySlug: 'turkey', name: 'Анталья', category: 'city', description: 'Курортный город на Средиземном море с пляжами и старым городом Калеичи.' },
  { countrySlug: 'turkey', name: 'Памуккале', category: 'nature', description: 'Белые известковые террасы с термальными источниками.' },
  { countrySlug: 'kyrgyzstan', name: 'Озеро Иссык-Куль', category: 'nature', description: 'Одно из крупнейших горных озёр мира, пляжи и горные пейзажи.' },
  { countrySlug: 'kyrgyzstan', name: 'Бишкек', category: 'city', description: 'Столица страны с советской архитектурой и зелёными парками.' },
  { countrySlug: 'kyrgyzstan', name: 'Ала-Арча', category: 'nature', description: 'Национальный парк с треккинговыми маршрутами рядом со столицей.' },
  { countrySlug: 'kyrgyzstan', name: 'Озеро Сон-Куль', category: 'nature', description: 'Высокогорное озеро с юртенными стоянками и кочевым укладом жизни.' },
  { countrySlug: 'uzbekistan', name: 'Самарканд', category: 'history', description: 'Площадь Регистан и мавзолей Гур-Эмир - жемчужины архитектуры Шёлкового пути.' },
  { countrySlug: 'uzbekistan', name: 'Бухара', category: 'history', description: 'Старый город с медресе и минаретом Калян, объект ЮНЕСКО.' },
  { countrySlug: 'uzbekistan', name: 'Хива', category: 'history', description: 'Город-музей Ичан-Кала с сохранившейся средневековой застройкой.' },
  { countrySlug: 'uzbekistan', name: 'Ташкент', category: 'city', description: 'Столица с метро-дворцами, базаром Чорсу и современными кварталами.' },
  { countrySlug: 'uzbekistan', name: 'Чимган', category: 'nature', description: 'Горный курорт рядом со столицей для треккинга и отдыха от города.' },
  { countrySlug: 'azerbaijan', name: 'Баку', category: 'city', description: 'Старый город Ичери-Шехер и современные Пламенные башни на набережной.' },
  { countrySlug: 'azerbaijan', name: 'Губа', category: 'nature', description: 'Горный регион с водопадами и видами на Кавказский хребет.' },
  { countrySlug: 'azerbaijan', name: 'Гобустан', category: 'nature', description: 'Заповедник с грязевыми вулканами и наскальными рисунками.' },
  { countrySlug: 'azerbaijan', name: 'Шеки', category: 'culture', description: 'Город с ханским дворцом и традиционными мастерскими шёлка.' },
  { countrySlug: 'thailand', name: 'Бангкок', category: 'city', description: 'Храмы, плавучие рынки и ночная жизнь мегаполиса.' },
  { countrySlug: 'thailand', name: 'Пхукет', category: 'nature', description: 'Крупнейший остров Таиланда с пляжами и дайвингом.' },
  { countrySlug: 'thailand', name: 'Чиангмай', category: 'culture', description: 'Город храмов на севере страны, фестиваль фонарей Йи Пен.' },
  { countrySlug: 'thailand', name: 'Аюттхая', category: 'history', description: 'Руины древней столицы Сиама, объект ЮНЕСКО.' },
  { countrySlug: 'indonesia', name: 'Убуд (Бали)', category: 'culture', description: 'Рисовые террасы Тегалаланг, йога-центры и художественные галереи в сердце острова.' },
  { countrySlug: 'indonesia', name: 'Кута и Семиньяк (Бали)', category: 'nature', description: 'Пляжи для сёрфинга, закаты и пляжные клубы на юге острова.' },
  { countrySlug: 'indonesia', name: 'Танах-Лот (Бали)', category: 'history', description: 'Храм на скале посреди океана - один из самых узнаваемых символов Бали.' },
  { countrySlug: 'indonesia', name: 'Вулкан Батур (Бали)', category: 'nature', description: 'Восхождение на действующий вулкан ради рассвета над кратерным озером.' },
  { countrySlug: 'indonesia', name: 'Улувату (Бали)', category: 'culture', description: 'Храм на утёсе над океаном и традиционные танцы кечак на закате.' },
  { countrySlug: 'egypt', name: 'Пирамиды Гизы', category: 'history', description: 'Великие пирамиды и Сфинкс на окраине Каира.' },
  { countrySlug: 'egypt', name: 'Луксор', category: 'history', description: 'Долина царей и храмовые комплексы древних Фив.' },
  { countrySlug: 'egypt', name: 'Шарм-эль-Шейх', category: 'nature', description: 'Курорт на Красном море с коралловыми рифами для дайвинга.' },
  { countrySlug: 'egypt', name: 'Александрия', category: 'city', description: 'Средиземноморский город с библиотекой и набережной Корниш.' },
];

async function main(): Promise<void> {
  const existing = await prisma.country.count();
  if (existing > 0) {
    console.log(`Сидирование пропущено: в countries уже есть ${existing} строк.`);
    return;
  }

  for (const c of countries) {
    await prisma.country.create({
      data: { ...c, languages: c.languages, isDemoData: true },
    });
  }
  for (const u of universities) {
    await prisma.university.create({ data: { ...u, isDemoData: true } });
  }
  for (const s of scholarships) {
    await prisma.scholarship.create({
      data: { ...s, deadline: s.deadline ? new Date(s.deadline) : null, isDemoData: true },
    });
  }
  for (const a of attractions) {
    await prisma.attraction.create({ data: { ...a, isDemoData: true } });
  }

  console.log(
    `Засеяно: ${countries.length} стран, ${universities.length} вузов, ${scholarships.length} стипендий, ${attractions.length} достопримечательностей.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
