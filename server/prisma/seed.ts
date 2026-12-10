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

interface VisaInfoSeed {
  countrySlug: string;
  visaType: string;
  whereToApply: string;
  processingTime: string;
  feeUsd: number | null;
  applyMonthsBefore: number;
  financialProofUsd: number | null;
  officialUrl: string;
  notes: string;
}

interface VisaStepSeed {
  countrySlug: string;
  order: number;
  title: string;
  description: string;
}

interface DocumentTemplateSeed {
  key: string;
  title: string;
  description: string;
  category: 'admission' | 'visa' | 'scholarship';
  howToGet: string;
  guideSlug?: string;
}

interface CountryDocumentSeed {
  countrySlug: string;
  documentKey: string;
  required: boolean;
  note?: string;
}

// Учебные страны (mode = 'study'), для которых есть виза/документы в этом сидировании.
const STUDY_COUNTRY_SLUGS = [
  'south-korea',
  'germany',
  'czechia',
  'poland',
  'malaysia',
  'china',
  'uae',
  'usa',
];

/**
 * Виза и документы - учебные демо-данные (isDemoData = true), точные суммы и сроки
 * меняются чаще, чем раз в год, поэтому даны ориентировочно с пометкой "уточняйте
 * на официальном сайте" там, где это особенно важно. officialUrl ведёт на домашнюю
 * страницу профильного ведомства/сервиса, а не на конкретную подстраницу, которая
 * может переехать.
 */
const visaInfo: VisaInfoSeed[] = [
  {
    countrySlug: 'germany',
    visaType: 'Национальная виза на учёбу (виза категории D)',
    whereToApply: 'Посольство или консульство Германии в стране проживания',
    processingTime: '6-12 недель',
    feeUsd: 75,
    applyMonthsBefore: 4,
    financialProofUsd: 12000,
    officialUrl: 'https://www.auswaertiges-amt.de/en/visa-service',
    notes:
      'Нужен блокированный счёт (Sperrkonto) - точная требуемая сумма меняется почти каждый год, проверяйте перед подачей.',
  },
  {
    countrySlug: 'czechia',
    visaType: 'Долгосрочная виза за учёбой (категория D, свыше 90 дней)',
    whereToApply: 'Посольство или консульство Чехии в стране проживания',
    processingTime: '60-90 дней',
    feeUsd: 100,
    applyMonthsBefore: 3,
    financialProofUsd: 6000,
    officialUrl: 'https://www.mzv.cz',
    notes: 'Для граждан некоторых стран процедура и список документов отличаются - уточняйте в конкретном консульстве.',
  },
  {
    countrySlug: 'south-korea',
    visaType: 'Студенческая виза D-2',
    whereToApply: 'Посольство или консульство Республики Корея',
    processingTime: '2-4 недели',
    feeUsd: 50,
    applyMonthsBefore: 2,
    financialProofUsd: 10000,
    officialUrl: 'https://www.hikorea.go.kr',
    notes: 'После прибытия в течение 90 дней нужно оформить карту резидента (ARC) через HiKorea.',
  },
  {
    countrySlug: 'poland',
    visaType: 'Национальная виза на учёбу (категория D)',
    whereToApply: 'Консульство Польши в стране проживания',
    processingTime: '2-4 недели',
    feeUsd: 90,
    applyMonthsBefore: 3,
    financialProofUsd: 5000,
    officialUrl: 'https://www.gov.pl/web/diplomacy',
    notes: 'Гражданам ЕС виза не нужна - достаточно зарегистрировать пребывание после приезда.',
  },
  {
    countrySlug: 'malaysia',
    visaType: 'Student Pass (студенческое разрешение)',
    whereToApply: 'Education Malaysia Global Services (EMGS) совместно с университетом',
    processingTime: '4-8 недель',
    feeUsd: 180,
    applyMonthsBefore: 3,
    financialProofUsd: 4000,
    officialUrl: 'https://educationmalaysia.gov.my',
    notes: 'Заявку в EMGS подаёт сам университет после зачисления - действовать самостоятельно почти не нужно.',
  },
  {
    countrySlug: 'china',
    visaType: 'Студенческая виза X1 (программы дольше 180 дней) или X2 (короче)',
    whereToApply: 'Посольство или консульство Китая',
    processingTime: '4-7 рабочих дней после подачи полного комплекта документов',
    feeUsd: 140,
    applyMonthsBefore: 2,
    financialProofUsd: 8000,
    officialUrl: 'https://www.visaforchina.cn',
    notes: 'С визой X1 после прибытия в течение 30 дней нужно оформить разрешение на проживание (residence permit).',
  },
  {
    countrySlug: 'uae',
    visaType: 'Студенческая виза по спонсорству университета',
    whereToApply: 'Оформляется университетом через Управление по гражданству и идентификации (ICP)',
    processingTime: '2-4 недели',
    feeUsd: 350,
    applyMonthsBefore: 2,
    financialProofUsd: 7000,
    officialUrl: 'https://icp.gov.ae',
    notes: 'Виза привязана к университету-спонсору и обычно продлевается ежегодно вместе с зачислением.',
  },
  {
    countrySlug: 'usa',
    visaType: 'Студенческая виза F-1',
    whereToApply: 'Посольство или консульство США - личное собеседование обязательно',
    processingTime: '3-8 недель, сильно зависит от загрузки конкретного консульства',
    feeUsd: 185,
    applyMonthsBefore: 5,
    financialProofUsd: 25000,
    officialUrl: 'https://travel.state.gov/content/travel/en/us-visas/study.html',
    notes: 'До собеседования дополнительно оплачивается сбор SEVIS (около $350) - проверяйте актуальную сумму на сайте.',
  },
];

const visaSteps: VisaStepSeed[] = [
  // Германия
  { countrySlug: 'germany', order: 1, title: 'Получить приглашение от университета', description: 'Дождаться официального письма о зачислении (Zulassungsbescheid) - без него подать на визу нельзя.' },
  { countrySlug: 'germany', order: 2, title: 'Открыть блокированный счёт', description: 'Перевести требуемую сумму на Sperrkonto в одном из банков, работающих со студентами.' },
  { countrySlug: 'germany', order: 3, title: 'Оформить медицинскую страховку', description: 'Купить страховку, принимаемую немецкими вузами (частную или государственную).' },
  { countrySlug: 'germany', order: 4, title: 'Записаться на подачу в консульство', description: 'Записаться на приём онлайн - очередь часто растягивается на несколько недель.' },
  { countrySlug: 'germany', order: 5, title: 'Подать документы и пройти собеседование', description: 'Принести оригиналы и копии всех документов, ответить на вопросы о цели поездки.' },
  { countrySlug: 'germany', order: 6, title: 'Получить визу и оформить вид на жительство', description: 'После приезда зарегистрироваться по месту жительства и подать на разрешение на пребывание (Aufenthaltstitel).' },
  // Чехия
  { countrySlug: 'czechia', order: 1, title: 'Получить письмо о зачислении', description: 'Университет присылает подтверждение зачисления - основной документ для визы.' },
  { countrySlug: 'czechia', order: 2, title: 'Собрать финансовое подтверждение', description: 'Подготовить выписку со счёта или гарантийное письмо спонсора.' },
  { countrySlug: 'czechia', order: 3, title: 'Подать документы в консульство', description: 'Запись на подачу обычно нужна заранее - свободные даты быстро заканчиваются.' },
  { countrySlug: 'czechia', order: 4, title: 'Дождаться решения', description: 'Срок рассмотрения длинный - подавать документы нужно с большим запасом по времени.' },
  { countrySlug: 'czechia', order: 5, title: 'Оформить вид на жительство после приезда', description: 'В течение 3 рабочих дней зарегистрироваться по месту проживания в Чехии.' },
  // Южная Корея
  { countrySlug: 'south-korea', order: 1, title: 'Получить Certificate of Admission', description: 'Университет выдаёт справку о зачислении - нужна для подачи на визу D-2.' },
  { countrySlug: 'south-korea', order: 2, title: 'Собрать финансовое подтверждение', description: 'Подготовить выписку со счёта на требуемую сумму.' },
  { countrySlug: 'south-korea', order: 3, title: 'Подать документы в консульство', description: 'Заполнить анкету и подать комплект документов лично или через визовый центр.' },
  { countrySlug: 'south-korea', order: 4, title: 'Получить визу D-2', description: 'Виза обычно готова за 2-4 недели.' },
  { countrySlug: 'south-korea', order: 5, title: 'Оформить карту резидента (ARC)', description: 'В течение 90 дней после прибытия подать на ARC через иммиграционную службу или HiKorea.' },
  // Польша
  { countrySlug: 'poland', order: 1, title: 'Получить подтверждение зачисления', description: 'Университет присылает официальное письмо о приёме на программу.' },
  { countrySlug: 'poland', order: 2, title: 'Собрать финансовое подтверждение и страховку', description: 'Подготовить выписку со счёта и полис медицинской страховки.' },
  { countrySlug: 'poland', order: 3, title: 'Подать на национальную визу', description: 'Подать документы в консульство Польши по месту проживания.' },
  { countrySlug: 'poland', order: 4, title: 'Зарегистрировать пребывание после приезда', description: 'В течение положенного срока оформить карту временного пребывания, если планируется учиться дольше года.' },
  // Малайзия
  { countrySlug: 'malaysia', order: 1, title: 'Получить предложение от университета', description: 'Дождаться Letter of Offer - без него EMGS не начнёт обработку.' },
  { countrySlug: 'malaysia', order: 2, title: 'Университет подаёт заявку в EMGS', description: 'После подтверждения места вуз сам отправляет документы в EMGS для одобрения Student Pass.' },
  { countrySlug: 'malaysia', order: 3, title: 'Получить Visa Approval Letter (VAL)', description: 'EMGS присылает одобрение - с ним можно въехать в страну по учебной визе.' },
  { countrySlug: 'malaysia', order: 4, title: 'Пройти медосмотр и оформить Student Pass', description: 'После прибытия пройти медицинский осмотр и получить студенческий пропуск (i-Kad).' },
  // Китай
  { countrySlug: 'china', order: 1, title: 'Получить Letter of Admission и JW201/JW202', description: 'Университет присылает приглашение и форму, нужную для визы X1/X2.' },
  { countrySlug: 'china', order: 2, title: 'Пройти медосмотр при необходимости', description: 'Для долгосрочной учёбы часто требуется медицинское обследование по установленной форме.' },
  { countrySlug: 'china', order: 3, title: 'Подать документы на визу', description: 'Обратиться в посольство/консульство Китая или визовый центр.' },
  { countrySlug: 'china', order: 4, title: 'Получить визу X1 или X2', description: 'Виза обычно готова за несколько рабочих дней после подачи полного комплекта.' },
  { countrySlug: 'china', order: 5, title: 'Оформить разрешение на проживание', description: 'С визой X1 в течение 30 дней после прибытия подать на residence permit в местном бюро общественной безопасности.' },
  // ОАЭ
  { countrySlug: 'uae', order: 1, title: 'Получить зачисление и предложение от университета', description: 'Университет подтверждает место и готовится выступить спонсором визы.' },
  { countrySlug: 'uae', order: 2, title: 'Университет подаёт визовую заявку', description: 'Оформлением въездной визы и разрешения на въезд обычно занимается сам вуз.' },
  { countrySlug: 'uae', order: 3, title: 'Въехать в страну и пройти медосмотр', description: 'После прилёта пройти обязательный медицинский осмотр для резидентской визы.' },
  { countrySlug: 'uae', order: 4, title: 'Получить Emirates ID и резидентскую визу', description: 'Финальный этап оформления - виза привязана к университету на срок обучения.' },
  // США
  { countrySlug: 'usa', order: 1, title: 'Получить зачисление и форму I-20', description: 'Университет выдаёт форму I-20 после подтверждения места и оплаты депозита.' },
  { countrySlug: 'usa', order: 2, title: 'Оплатить сбор SEVIS', description: 'Оплатить сбор SEVIS I-901 онлайн - без него нельзя записаться на собеседование.' },
  { countrySlug: 'usa', order: 3, title: 'Заполнить анкету DS-160', description: 'Заполнить онлайн-анкету и оплатить консульский сбор.' },
  { countrySlug: 'usa', order: 4, title: 'Записаться на собеседование и пройти его', description: 'Прийти с полным комплектом документов, подтвердить финансовую состоятельность и цель учёбы.' },
  { countrySlug: 'usa', order: 5, title: 'Получить визу F-1', description: 'После одобрения паспорт с визой возвращают по почте или лично.' },
];

const documentTemplates: DocumentTemplateSeed[] = [
  { key: 'passport', title: 'Паспорт', description: 'Действующий загранпаспорт со сроком действия не менее 6 месяцев после окончания планируемой поездки.', category: 'visa', howToGet: 'Оформляется в миграционной службе по месту жительства.' },
  { key: 'transcript', title: 'Документ об образовании с оценками', description: 'Аттестат/диплом с приложением оценок, с переводом и, если требуется, апостилем или нотариальным заверением.', category: 'admission', howToGet: 'Берётся в учебном заведении, переводится у сертифицированного переводчика.' },
  { key: 'ielts', title: 'Результат языкового теста (IELTS и т.п.)', description: 'Подтверждение уровня английского - нужно для большинства англоязычных программ.', category: 'admission', howToGet: 'Регистрация и сдача через официальный сайт теста, результат обычно действует 2 года.' },
  { key: 'cv', title: 'Резюме (CV)', description: 'Краткое структурированное резюме: образование, опыт, достижения.', category: 'admission', howToGet: 'Составляется самостоятельно по шаблону университета или в свободной форме.' },
  { key: 'motivation_letter', title: 'Мотивационное письмо', description: 'Письмо о том, почему выбрано именно это направление и университет.', category: 'admission', howToGet: 'Пишется самостоятельно - см. гайд и конструктор на странице «Мотивационное письмо».', guideSlug: 'motivation-letter' },
  { key: 'recommendation', title: 'Рекомендательное письмо', description: 'Письмо от преподавателя или работодателя, подтверждающее качества и достижения.', category: 'admission', howToGet: 'Запрашивается у преподавателя/руководителя заранее - минимум за месяц до дедлайна.' },
  { key: 'portfolio', title: 'Портфолио работ', description: 'Подборка проектов/работ по направлению - для творческих, IT и дизайн-специальностей.', category: 'admission', howToGet: 'Собирается самостоятельно - см. гайд «Портфолио» с шаблоном описания проекта.', guideSlug: 'portfolio' },
  { key: 'bank_statement', title: 'Подтверждение финансовой состоятельности', description: 'Выписка со счёта, блокированный счёт или справка о доходах спонсора.', category: 'visa', howToGet: 'Заказывается в банке; для некоторых стран нужен специальный блокированный счёт.' },
  { key: 'insurance', title: 'Медицинская страховка', description: 'Полис, покрывающий лечение на весь период учёбы.', category: 'visa', howToGet: 'Оформляется в страховой компании, иногда - через университет.' },
  { key: 'photos', title: 'Фотографии на визу', description: 'Биометрические фото установленного размера по требованиям консульства.', category: 'visa', howToGet: 'Делаются в фотоателье с учётом требований конкретной страны.' },
  { key: 'medical', title: 'Медицинская справка/осмотр', description: 'Справка об отсутствии противопоказаний, иногда - результат флюорографии или анализов.', category: 'visa', howToGet: 'Проходится в аккредитованном медицинском центре - список обычно есть на сайте посольства.' },
  { key: 'admission_letter', title: 'Письмо о зачислении (Letter of Admission)', description: 'Официальное приглашение от университета - основание для подачи на визу.', category: 'visa', howToGet: 'Выдаётся университетом после прохождения отбора.' },
];

const BASE_REQUIRED_DOCS = [
  'passport',
  'transcript',
  'ielts',
  'motivation_letter',
  'bank_statement',
  'insurance',
  'photos',
  'admission_letter',
];

const OPTIONAL_RECOMMENDATION_NOTE = 'Чаще требуется для магистратуры и аспирантуры, для бакалавриата иногда можно без него.';

function buildCountryDocuments(): CountryDocumentSeed[] {
  const rows: CountryDocumentSeed[] = [];
  for (const slug of STUDY_COUNTRY_SLUGS) {
    for (const key of BASE_REQUIRED_DOCS) {
      rows.push({ countrySlug: slug, documentKey: key, required: true });
    }
    rows.push({
      countrySlug: slug,
      documentKey: 'recommendation',
      required: slug !== 'malaysia',
      note: slug === 'malaysia' ? OPTIONAL_RECOMMENDATION_NOTE : undefined,
    });
    rows.push({
      countrySlug: slug,
      documentKey: 'cv',
      required: false,
      note: 'Не всегда обязательно, но почти всегда усиливает заявку - приложите, если есть.',
    });
    rows.push({
      countrySlug: slug,
      documentKey: 'medical',
      required: slug === 'china',
      note:
        slug === 'china'
          ? 'Для долгосрочной учёбы обычно требуется медицинский осмотр по установленной форме.'
          : 'Обычно не требуется перед визой, но проверьте требования конкретного консульства.',
    });
  }
  return rows;
}

const countryDocuments: CountryDocumentSeed[] = buildCountryDocuments();

/**
 * Виза, документы и гайды по письму/портфолио - выполняется всегда (в отличие от
 * остального сидирования выше, которое пропускает себя на заполненной базе),
 * через upsert по естественным ключам. Так новые данные попадают и в уже
 * существующую базу, и в свежую.
 */
async function seedVisaAndDocuments(): Promise<void> {
  for (const v of visaInfo) {
    await prisma.visaInfo.upsert({
      where: { countrySlug: v.countrySlug },
      create: { ...v, isDemoData: true },
      update: { ...v, isDemoData: true },
    });
  }

  for (const s of visaSteps) {
    const existingStep = await prisma.visaStep.findFirst({
      where: { countrySlug: s.countrySlug, order: s.order },
    });
    if (existingStep) {
      await prisma.visaStep.update({ where: { id: existingStep.id }, data: s });
    } else {
      await prisma.visaStep.create({ data: s });
    }
  }

  for (const d of documentTemplates) {
    await prisma.documentTemplate.upsert({
      where: { key: d.key },
      create: d,
      update: d,
    });
  }

  for (const cd of countryDocuments) {
    await prisma.countryDocument.upsert({
      where: {
        countrySlug_documentKey: { countrySlug: cd.countrySlug, documentKey: cd.documentKey },
      },
      create: cd,
      update: cd,
    });
  }

  console.log(
    `Виза/документы: ${visaInfo.length} стран с визой, ${visaSteps.length} шагов, ${documentTemplates.length} шаблонов документов, ${countryDocuments.length} связей страна-документ.`,
  );
}

async function main(): Promise<void> {
  const existing = await prisma.country.count();
  if (existing === 0) {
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
  } else {
    console.log(`Сидирование основных таблиц пропущено: в countries уже есть ${existing} строк.`);
  }

  // Виза/документы заполняются и обновляются всегда, независимо от того, что выше.
  await seedVisaAndDocuments();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
