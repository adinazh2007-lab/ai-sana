# AI Travel & Study Advisor

Университетский проект (AI Sana). ИИ-советник по учёбе за рубежом и
путешествиям. Два режима: **Учёба** (шансы на поступление, план подготовки,
университеты и стипендии, сравнение стран) и **Путешествия** (подбор
направления, достопримечательности, идея маршрута).

Архитектура и ключевые решения - в [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Стек

- `web` - Next.js (App Router) + TypeScript + Tailwind CSS, шрифты Outfit/Manrope.
- `server` - NestJS (TypeScript, Prisma, PostgreSQL), слои domain / services /
  handlers (controllers) / ai.

## Быстрый запуск (Docker)

```bash
cp .env.example .env
docker compose up --build
```

- Фронтенд: http://localhost:3000
- API: http://localhost:8080/health
- PostgreSQL: localhost:5433 (внешний порт, чтобы не конфликтовать с уже
  установленным локально PostgreSQL на 5432; внутри docker-сети - `db:5432`)

Миграции и демо-данные (seed) применяются автоматически при старте сервера.

## Свой ИИ, без внешнего API и ключа

Весь ИИ в проекте - собственный, никаких вызовов Claude/OpenAI и никаких
ключей:

- **Шанс поступления** считает собственная обученная нейросеть (numpy,
  архитектура 10 -> 16 -> 8 -> 1, обучена на синтетическом датасете из
  demo-данных и дополнительно провалидирована на реальном открытом датасете
  Kaggle "Graduate Admissions") - подробности в [docs/ML_MODEL.md](docs/ML_MODEL.md).
- **План подготовки, сравнение стран, рекомендации по путешествиям, идея
  маршрута и чат** строят собственные генераторы на правилах: они берут факты
  прямо из БД (университеты, стипендии, достопримечательности, бюджет) и
  собирают текст шаблонами, без обращения к внешнему сервису.
- **Чек-лист документов** (`/study/documents`) собирает свой список документов
  под поступление/визу/стипендию по правилам (`checklist-generator.ts`):
  месяц "когда подавать", пометка об IELTS ниже требуемого, портфолио для
  творческих/IT направлений.
- **Проверка мотивационного письма** (`/study/guides/motivation-letter`) -
  правило-ориентированный чек-лист (`letter-checker.ts`): длина, структура,
  штампы/клише, конкретика, упоминание вуза и целей, повторы слов/начал
  предложений. Письмо только оценивается и комментируется, **никогда не
  переписывается** и не "очеловечивается" под AI-детекторы - слоган раздела:
  «Помогаем написать своё письмо, которое звучит как вы».

## Локальная разработка без Docker

### Backend

```bash
cd server
cp ../.env.example .env
npm install
# поднять только PostgreSQL из docker-compose:
docker compose -f ../docker-compose.yml up -d db
npx prisma migrate deploy   # применить схему
npx prisma db seed          # демо-данные (безопасно повторять - идемпотентно)
npm run start:dev
```

Юнит-тесты сервисов и своего ИИ (ChanceService/нейросеть, BudgetService,
генераторы плана/сравнения/путешествий, чат-ответчик) не требуют базы данных:

```bash
cd server
npm test
```

e2e-тесты (`server/test/app.e2e-spec.ts`) поднимают реальное приложение и
требуют запущенный и засеянный PostgreSQL:

```bash
cd server
docker compose -f ../docker-compose.yml up -d db   # если ещё не запущен
npm run test:e2e
```

### Frontend

```bash
cd web
npm install
npm run dev
```

Next.js проксирует `/api/*` на бэкенд через route handler
`app/api/[...path]/route.ts` (не `rewrites()` в `next.config.ts` - см.
"Ключевые решения" в [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)),
переменная `API_INTERNAL_URL`, по умолчанию `http://localhost:8080`.

## Структура репозитория

```
/web                Next.js
  app/(main)/page.tsx                  Главная (выбор режима)
  app/study/page.tsx                   Подбор и шансы
  app/study/plan/page.tsx              План на 6-12 месяцев
  app/study/catalog/page.tsx           Университеты и стипендии
  app/study/country/[slug]/page.tsx    Страна + калькулятор бюджета
  app/study/compare/page.tsx           Сравнение стран
  app/travel/page.tsx                  Подбор поездки
  app/travel/country/[slug]/page.tsx   Страна + достопримечательности
  app/register/page.tsx                Регистрация
  app/login/page.tsx                   Вход
  app/profile/page.tsx                 Личный кабинет (данные, избранное, история)
  components/  lib/api.ts  lib/types.ts  lib/auth-context.tsx (хук useAuth)
/server             NestJS
  src/domain/        Country, University, Scholarship, Attraction, User,
                     StudentProfile, Recommendation-типы, PlanItem
  src/{countries,universities,scholarships,attractions}/  модули-справочники
  src/study/         ChanceService (своя нейросеть, chance-model.ts),
                     AdvisorService, PlanService, CompareService (свои
                     генераторы: plan-generator.ts, compare-generator.ts)
  src/travel/        TravelService + travel-generator.ts (свой генератор)
  src/chat/          ChatService + chat-responder.service.ts (свой чат-бот
                     на правилах и фактах из БД)
  src/visa/          VisaService - виза по стране (шаги, документы)
  src/documents/     DocumentsService + checklist-generator.ts (свой генератор
                     чек-листа документов под поступление/визу/стипендию)
  src/checklists/    ChecklistsService - прогресс по чек-листу (visa/admission)
                     для авторизованного пользователя
  src/letters/       LettersService + letter-checker.ts (проверка
                     мотивационного письма по правилам, без переписывания) и
                     letter-skeleton.ts (конструктор черновика по ответам) +
                     CRUD черновиков писем
  src/budget/, src/auth/, src/account/
  prisma/schema.prisma, prisma/migrations/, prisma/seed.ts - схема и демо-seed:
                     8 стран для учёбы (Германия, Чехия, Южная Корея, Польша,
                     Малайзия, Китай, ОАЭ, США) и 7 для путешествий (Грузия,
                     Турция, Кыргызстан, Узбекистан, Азербайджан, Таиланд,
                     Египет); плюс виза/документы/письма по странам учёбы
/ml                 Обучение собственной нейросети шанса поступления
                     (train_chance_model.py, chance_model.json) и её
                     валидация на реальном датасете (data/, validate_against_real_data.py)
docs/
  ARCHITECTURE.md    слои, поток запроса, принятые решения
  ML_MODEL.md        собственная нейросеть: архитектура, датасет, метрики
  PASSPORT.md         заготовка паспорта проекта для защиты
```

## Регистрация, вход и личный кабинет

- `POST /api/auth/register` (email, пароль от 8 символов, необязательное имя) и
  `POST /api/auth/login` - бэкенд отдаёт JWT. Фронтенд сам к этим путям
  напрямую не обращается: формы `/register` и `/login` шлют запрос на
  `web/app/api/auth/{register,login}/route.ts`, который получает JWT от
  сервера и кладёт его в httpOnly-куку (скрипту страницы токен недоступен).
  `web/app/api/auth/logout/route.ts` куку чистит. Прокси `app/api/[...path]`
  сам подставляет `Authorization: Bearer <токен>` из этой куки во все
  остальные запросы к API (`/me`, `/saved`, `/history`, `/plan/progress`), так
  что токен нигде на клиенте вручную не хранится и не логируется.
- `GET /api/me` отдаёт профиль (имя, email, GPA, IELTS, бюджет в месяц,
  желаемое направление, без хэша пароля), `PATCH /api/me` обновляет имя и
  учебные данные (DTO + class-validator: GPA 0-4, IELTS 0-9, бюджет ≥ 0).
- `/profile` - личный кабинет: имя и учебные данные (с сохранением через
  `PATCH /me`), сохранённые страны (`GET /saved`), история поисков
  (`GET /history`), кнопка «Выйти». Доступен только вошедшим - иначе редирект
  на `/login`.
- На странице подбора `/study` для вошедшего пользователя форма один раз
  подставляется из профиля, есть кнопка «Сохранить мои данные в профиль», а
  поиск («Топ-3 с объяснением от ИИ») пишется в историю через `POST /history`.
- Клиентский слой - хук `useAuth()` (`web/lib/auth-context.tsx`): текущий
  пользователь, `login`/`register`/`logout`/`updateProfile`, состояние
  загрузки (страницы не мигают неверным состоянием, пока профиль не
  подгрузился).

## Виза, документы, мотивационное письмо и портфолио

- `GET /api/visa/:countrySlug` - виза страны (тип, куда подавать, срок
  оформления, за сколько месяцев подавать) + шаги + документы на визу.
  Страница `/study/visa`.
- `GET /api/documents/checklist?country=&ielts=&targetField=` - чек-лист
  документов на поступление/визу/стипендию, собранный правилами
  (`checklist-generator.ts`). Страница `/study/documents`.
- `GET`/`PUT /api/checklists/:type/:countrySlug/progress` (JWT) - прогресс по
  чек-листу (`type` = `visa`/`admission`) для вошедшего пользователя; для
  гостя прогресс хранится в `localStorage`.
- `POST /api/letters/check` - проверка текста письма по правилам
  (`letter-checker.ts`): оценка 0-100, замечания и сильные стороны, без
  переписывания текста. `POST /api/letters/skeleton` - конструктор черновика
  по ответам на вопросы (`letter-skeleton.ts`). `GET`/`POST`/`PUT`/`DELETE
  /api/letters(/:id)` (JWT) - черновики письма пользователя. Страница
  `/study/guides/motivation-letter`.
- `/study/guides/portfolio` - статический гайд по портфолио (чек-листы по
  направлениям IT/дизайн/бизнес/медицина, прогресс в `localStorage`).
- `/profile` дополнительно показывает «Мои письма» (черновики мотивационного
  письма) и ссылки на чек-лист документов («Мои документы»).

## Переменные окружения

См. [.env.example](.env.example) - там же комментарии по каждой переменной
(БД, порт сервера, CORS, JWT, лимит запросов). Переменных для ИИ нет - он
собственный и не обращается к внешним сервисам.

## Демо-данные

Страны, университеты, стипендии и достопримечательности в seed-миграции -
учебные демо-данные (`isDemoData: true`), на фронтенде помечены бейджем
"Демо-данные". Перед реальным использованием проверяйте цифры на
официальных сайтах университетов, посольств и визовых центров.
