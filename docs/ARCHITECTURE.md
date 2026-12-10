# Архитектура AI Travel & Study Advisor

Бэкенд перенесён с Rust/Axum на NestJS/TypeScript (ветка `migrate-nestjs`).
Старая Rust-версия временно сохранена в `server-rust-legacy/` для сверки -
её документацию и историю решений см. в этом же файле ниже (раздел
"Rust-версия (архив)"), а текущую архитектуру - в разделах выше.

## Слои (NestJS-бэкенд)

```
handlers (controllers)  HTTP-роуты Nest: разбор запроса (DTO + class-validator),
   |                    делегирование в сервис, тонкие - без бизнес-логики
   |
services/    бизнес-логика по модулям: ChanceService (своя нейросеть,
   |         study/chance-model.ts), AdvisorService, PlanService,
   |         CompareService, BudgetService, TravelService, ChatService -
   |         план/сравнение/путешествия/чат строят свои генераторы на
   |         правилах (plan-generator.ts, compare-generator.ts,
   |         travel-generator.ts, chat-responder.service.ts), AuthService,
   |         AccountService, VisaService, DocumentsService (свой генератор
   |         чек-листа, checklist-generator.ts), ChecklistsService,
   |         LettersService (свои правила без LLM: letter-checker.ts,
   |         letter-skeleton.ts)
   |
Prisma (PrismaService)  типобезопасный доступ к данным, схема в prisma/schema.prisma
   |
domain/      классы и общий интерфейс: Country, University, Scholarship,
             Attraction, User, StudentProfile, Recommendation-типы, PlanItem,
             VisaInfo, VisaStep, DocumentTemplate, CountryDocument,
             LetterDraft, DemoFlagged
   |
PostgreSQL
```

Контроллеры не ходят в базу напрямую - только через сервисы, которые получают
`PrismaService` (глобальный провайдер из `PrismaModule`) или другие сервисы
через конструктор (DI). Каждая предметная область - отдельный Nest-модуль
(`countries`, `universities`, `scholarships`, `attractions`, `budget`, `study`,
`travel`, `chat`, `auth`, `account`, `visa`, `documents`, `checklists`,
`letters`), собранные в `app.module.ts`.

## Поток запроса "страна -> факты из Postgres -> свой ИИ -> ответ"

Пример: `POST /api/study/recommend`.

1. `StudyController` валидирует анкету (DTO + `class-validator`, глобальный
   `ValidationPipe`) и зовёт `AdvisorService`.
2. `AdvisorService` сначала получает детерминированный топ-3 от `ChanceService`
   (её собственная обученная нейросеть, `study/chance-model.ts`) - это
   гарантирует, что процент в карточках рекомендаций совпадает с процентом на
   полосе шансов на той же странице.
3. Нужные факты (вузы, стипендии, достопримечательности, бюджет) сервис
   достаёт из PostgreSQL через Prisma напрямую через соответствующий
   `*.service.ts` - без промежуточного текстового блока для LLM.
4. Свой генератор (`plan-generator.ts`, `compare-generator.ts`,
   `travel-generator.ts` или `chat-responder.service.ts`) превращает эти
   факты и запрос (анкету/страны/сообщение) в текст ответа по правилам - без
   сетевого вызова и без парсинга JSON.
5. Контроллер отдаёт JSON с `isDemoData` (вычисляется из реальных сущностей
   через `anyDemo()`, а не хардкодится) и `source: AiSource` (почти всегда
   `'ai'`; `'fallback'` - только когда генерировать реально не из чего,
   например у страны нет ни одной достопримечательности).

Для `study/plan`, `study/compare`, `travel/recommend`,
`travel/:slug/attractions` (идея маршрута) и `/api/chat` используется тот же
паттерн: детерминированные данные из БД отдельно, свой генератор - только для
текста/объяснений поверх них.

## ООП в TypeScript/NestJS

- **Инкапсуляция** - доменные классы в `src/domain/` (`Country`, `University`,
  `Scholarship`, `Attraction`, `StudentProfile`, `PlanItem`, `User`) хранят
  поля как `readonly` и предоставляют методы (`Country.languagesVec()`,
  `University.meetsMinimum()`, `Scholarship.isFullCoverage()`,
  `PlanItem.create()` - приватный конструктор + статическая фабрика, как
  `PlanItem::new` в Rust-версии). `User.toJSON()` явно исключает
  `passwordHash` из любой JSON-сериализации.
- **Внедрение зависимостей (DI)** - все сервисы получают зависимости через
  конструктор (`constructor(private readonly countries: CountriesService)`),
  Nest сам резолвит граф зависимостей. Нет никакой абстракции "провайдер ИИ"
  - генераторы (`plan-generator.ts` и т.п.) это чистые функции, а
  `ChatResponderService` - обычный DI-сервис с зависимостями от
  `CountriesService`/`UniversitiesService`/`ScholarshipsService`/`AttractionsService`.
- **Модули** - `@Module({ imports, controllers, providers, exports })` это
  аналог Rust-модуля/крейта с явной границей: что видно снаружи (`exports`),
  что приватно для модуля. Например, `StudyModule` импортирует
  `CountriesModule`/`UniversitiesModule`/`ScholarshipsModule` и не знает о
  `TravelModule` или `ChatModule`.

## Ключевые решения

- **GPA в шкале 0.0-4.0**, а не 10-балльной - так анкета абитуриента сразу
  сравнима с `university.minGpa` без лишней нормализации.
- **ChanceService больше не использует старую формулу весов** (GPA 0.4 /
  IELTS 0.35 / бюджет 0.25) для самого процента шанса - это теперь обученная
  нейросеть, см. [ML_MODEL.md](ML_MODEL.md). Требования по GPA/IELTS сами по
  себе всё ещё не захардкожены - среднее `minGpa`/`minIelts` по вузам страны
  в БД (3.0/6.0, если у страны пока нет вузов); та же весовая формула
  осталась для подсказок "что подтянуть". Это касается и США: отдельных
  порогов для неё в коде нет, но нейросеть оценивает её шанс ниже, чем
  старая формула, из-за высокой стоимости обучения (см.
  `chance.service.spec.ts`).
- **Чат** ничего не стримит от внешнего сервиса - стримить неоткуда.
  `ChatResponderService` синхронно собирает полный ответ (сопоставление
  ключевых слов/намерения + факты из БД + шаблоны), затем контроллер сам
  нарезает его по словам и шлёт через `res.write()` с задержкой 35мс между
  словами (`event: meta` в начале с источником, `event: done` в конце) -
  формат подогнан под уже существующий ручной SSE-парсер
  `web/components/ChatWidget.tsx`, фронтенд не менялся.
- **`GET /api/travel/:slug/attractions`** возвращает объект
  `{ items, routeIdea, source, isDemoData }`, а не просто массив - так
  сгенерированная "Идея маршрута" приезжает в том же запросе, без отдельного
  эндпоинта.
- **isDemoData** в ответах вычисляется из реальных сущностей (`anyDemo()`),
  а не хардкодится `true` - когда в базу добавят недемо-данные, бейдж
  "Демо-данные" сам перестанет показываться.
- **Рейтлимит** - `@nestjs/throttler` с глобальным guard'ом, окно 60с, лимит
  из `RATE_LIMIT_PER_MINUTE`. `/health` явно исключён (`@SkipThrottle()`),
  как и в Rust-версии, где health лежал вне `/api`-роутера с лимитером.
- **Авторизация** - минимальный JWT (email/password, `argon2`, `@nestjs/jwt`,
  без refresh-токенов и ролей). `JwtStrategy.validate()` на каждый запрос
  перепроверяет пользователя из `payload.sub` в БД и кидает 401, если его уже
  нет - точная копия поведения `AuthUser`-экстрактора в Rust-версии (токен
  удалённого пользователя сразу перестаёт работать, не дожидаясь `exp`).
- **`GET /health` вне префикса `/api`** (`app.setGlobalPrefix('api', {
  exclude: [...] })`) - на него опирается `docker-compose` healthcheck и
  README (`http://localhost:8080/health`). Поле про ИИ изменилось с
  Rust-контракта `llm_provider` (строка вида `"mock"`/`"claude"`) на
  `aiEngine: 'own'` - называть провайдера больше нечем, остался только факт,
  что ИИ собственный; весь остальной JSON-контракт API идентичен старому.
- **Конверт ошибок** `{ error: "<код>", message: "<текст>" }` и HTTP-статусы
  (`not_found` 404, `validation_error` 400, `unauthorized` 401, `rate_limited`
  429, `ai_error` 503, `database_error`/`internal_error` 500) воспроизведены
  через `AppException` и наследников + глобальный `AppExceptionFilter`,
  который приводит к тому же виду и встроенные исключения Nest (например,
  `ValidationPipe` настроен отдавать `validation_error` с объединённым через
  `"; "` текстом всех нарушенных правил).

## База данных и Prisma

- `prisma/schema.prisma` получена через `prisma db pull` с той же Postgres,
  что использовала Rust-версия (таблицы/колонки не менялись), затем поля
  приведены к идиоматичному camelCase через `@map`/`@@map` - в БД имена
  остались snake_case (`country_slug`, `is_demo_data` и т.д.), в TS-коде
  везде camelCase, как и было в JSON-контракте API.
- Enum'ы Postgres (`mode_enum`, `attraction_category_enum`) смаплены на
  Prisma-энамы `Mode`/`AttractionCategory` с `@@map` на исходное имя типа -
  без этого Prisma искала бы несуществующий тип с именем самого TS-энама.
- Миграция `prisma/migrations/20261027000000_init` сгенерирована из схемы
  (`prisma migrate diff --from-empty`) и на уже существующей dev-базе
  отмечена как применённая (`prisma migrate resolve --applied`), без
  повторного выполнения SQL. На чистом томе `docker compose` (пустая БД)
  эта же миграция применяется как обычная через `prisma migrate deploy`.
- **`prisma/seed.ts`** переносит все demo-данные из
  `server-rust-legacy/migrations/0002-0004_*.sql` (8 стран учёбы, 7 стран
  путешествий, вузы, стипендии, достопримечательности). Идемпотентен: если в
  `countries` уже что-то есть, сидирование целиком пропускается - это проще,
  чем делать upsert по каждой строке (у `universities`/`scholarships`/
  `attractions` нет естественного уникального ключа кроме генерируемого id).
  На старте контейнера компилируется заранее (`tsc -p prisma/tsconfig.seed.json`
  в Dockerfile) и запускается как обычный JS, без `ts-node` в рантайм-образе.
- Виза по каждой из 8 стран учёбы (включая F-1 для США) теперь хранится в
  отдельных таблицах `VisaInfo`/`VisaStep` (тип визы, куда подавать, срок
  оформления, за сколько месяцев подавать, официальная ссылка, шаги) - до
  фичи виза/документы/письма/портфолио (этот раздел ниже) такой структуры не
  было, виза была вписана текстом только в `Country.summary`.
  `ChatResponderService` и `plan-generator.ts` сначала читают `VisaInfo` из
  БД и только если для страны нет строки `VisaInfo` (не должно случаться для
  8 сидированных стран учёбы), откатываются на старый текст из
  `Country.summary`.

### Стоимость жизни (avgMonthlyCostUsd)

Раньше эти 15 чисел были просто подобраны на глаз. Сейчас пересчитаны по
открытым данным Всемирного банка: `price_level = GDP per capita (NY.GDP.PCAP.CD)
/ GDP per capita по ППС (NY.GDP.PCAP.PP.CD)` - показывает, насколько страна
дороже или дешевле США по общему уровню цен экономики (США = 1.0 по
определению). Новое значение = 2000 USD (прежняя демо-оценка для США, взята
за точку отсчёта) `* price_level` страны. Коэффициенты и источник - в
комментарии над массивом `countries` в `prisma/seed.ts`.

Это всё ещё приближение: общий уровень цен экономики - не то же самое, что
бюджет конкретного студента (студенты живут экономнее среднего), поэтому
числа и дальше помечены `isDemoData: true`. Но теперь хотя бы *относительные*
различия между странами основаны на официальной статистике, а не придуманы.

## Виза, документы, мотивационное письмо и портфолио

Три новых фичи поверх существующего стека, без внешнего ИИ - только свои
правила над фактами из БД, как и весь остальной проект.

- **Схема**: `VisaInfo` (1:1 к стране учёбы по `countrySlug`) + `VisaStep`
  (шаги по порядку, FK на `VisaInfo.countrySlug`), `DocumentTemplate`
  (общие шаблоны документов: паспорт, транскрипт, IELTS, CV, мотивационное
  письмо, рекомендация, портфолио, выписка из банка, страховка, фото,
  медосмотр, письмо о зачислении) + `CountryDocument` (связь шаблона со
  страной: обязателен ли, когда подавать, категория admission/visa/
  scholarship), `ChecklistProgress` (прогресс пользователя по пункту
  чек-листа, составной PK `userId_checklistType_countrySlug_itemKey`),
  `LetterDraft` (черновики мотивационного письма пользователя).
- **`GET /api/visa/:countrySlug`** (`VisaService`) - виза страны + шаги +
  документы визовой категории. 404, если для страны нет `VisaInfo` (не
  должно случаться для 8 сидированных стран учёбы).
- **`GET /api/documents/checklist?country=&ielts=&targetField=`**
  (`DocumentsService` + свой генератор `checklist-generator.ts`,
  `buildDocumentChecklist()`) - собирает чек-лист документов по правилам:
  месяц "когда подавать" (visa - из `VisaInfo.applyMonthsBefore`, scholarship
  - за 4 месяца, admission - за 3); помечает пункт IELTS, если переданный
  балл ниже среднего `minIelts` по вузам страны минус 0.3; добавляет пункты
  категории scholarship (мотивационное письмо, рекомендация), если у страны
  есть стипендии; добавляет портфолио для творческих/IT направлений
  (`targetField` матчится регуляркой на IT/дизайн/архитектуру/медиа/
  искусство).
- **`GET`/`PUT /api/checklists/:type/:countrySlug/progress`** (JWT,
  `ChecklistsService`) - прогресс пункта чек-листа (`type` = `visa` или
  `admission`) для вошедшего пользователя. Для гостя прогресс хранится в
  `localStorage` на фронтенде (`/study/visa`, `/study/documents`), без
  обращения к API.
- **`POST /api/letters/check`** (`LettersService` + свой генератор
  `letter-checker.ts`, `checkLetter()`) - проверяет текст письма только по
  правилам: длина слов/абзацев, штампы-клише (словари RU/EN), конкретика
  (числа, собственные имена в кавычках/с большой буквы), упоминание целевого
  вуза, ключевые слова про цели/планы, повтор слов (с фильтром стоп-слов,
  >=5 раз), повтор начала предложений (>=3 подряд), слишком длинные
  предложения (>35 слов). Возвращает оценку 0-100, список замечаний и
  сильных сторон. **Никогда не переписывает и не "улучшает" текст** и не
  содержит никакой логики для обхода детекторов ИИ-текста - по условиям
  задачи таких фич в проекте нет и не должно быть.
- **`POST /api/letters/skeleton`** (`letter-skeleton.ts`,
  `buildLetterSkeleton()`) - собирает черновик из 5 фиксированных абзацев по
  ответам на вопросы конструктора; для пустых ответов подставляет
  текстовую подсказку в квадратных скобках вместо текста.
- **`GET`/`POST`/`PUT`/`DELETE /api/letters(/:id)`** (JWT) - CRUD черновиков
  письма, со страницей `/study/guides/motivation-letter` (конструктор +
  редактор + проверка + сохранённые черновики) и статическим гайдом по
  портфолио `/study/guides/portfolio` (чек-листы без сохранения на сервере).
- **`PlanService`/`plan-generator.ts`** и **`ChatResponderService`**
  переиспользуют те же факты: план подготовки получает пункт "Написать
  мотивационное письмо" (всегда) и "Собрать портфолио" (для творческих/IT
  направлений), а месяц шага "Виза" теперь считается из
  `VisaInfo.applyMonthsBefore`, если для страны есть виза-данные; чат отвечает
  на вопросы про визу/документы/мотивационное письмо/портфолио фактами из тех
  же таблиц, со ссылками на новые страницы.

## Инфраструктура

- **PostgreSQL в Docker**: наружный порт `5433` (не `5432`), чтобы не
  конфликтовать с уже установленным локально PostgreSQL на типичной
  Windows-машине. Внутри docker-сети сервис всё равно слушает `db:5432`.
- `postgres:16-alpine` инициализируется с `POSTGRES_INITDB_ARGS=--no-locale`:
  без этого в alpine-образе нет системных локалей, и Postgres иногда отдаёт
  текст ошибок не в UTF-8.
- **Dockerfile сервера** копирует в финальный слой `node_modules` целиком из
  builder-стадии (а не делает отдельный `npm ci --omit=dev`) - так
  гарантированно переносится уже сгенерированный Prisma Client и CLI
  `prisma`, нужный в рантайме для `prisma migrate deploy` на старте
  контейнера. Образ получается больше, чем строго необходимо для продакшена,
  но для учебного проекта простота важнее размера образа - решение
  осознанное, при желании оптимизировать это первое место для правки.
  На старте: `prisma migrate deploy && node dist/prisma/seed.js && node dist/main.js`
  - тот же порядок, что был в Rust-версии через встроенный `sqlx::migrate!`.
- **NestJS 11, не 12**: `@nestjs/*@12.x` публикуется только как чистый ESM
  (`"type": "module"`, без CJS-входа). Сам скомпилированный сервер (CommonJS,
  `node dist/main.js`) при этом прекрасно работал на Node 24 - там
  `require()` умеет грузить ESM "на лету". А вот Jest использует собственный
  модульный загрузчик без этой возможности и падал на `require('@nestjs/testing')`
  с `Unexpected token 'export'`. Задача явно просила Jest, а не Vitest, поэтому
  решение - закрепить `@nestjs/*` на последней 11.x линейке (ещё чистый CJS),
  а не менять тестовый раннер.
- Next.js обращается к серверу через route handler `app/api/[...path]/route.ts`
  (не `rewrites()` в `next.config.ts`): `rewrites()` вычисляется один раз на
  этапе `next build` и "запекает" `API_INTERNAL_URL` в манифест, поэтому в
  Docker-образе (где итоговое значение переменной известно только при запуске
  контейнера, например `http://server:8080`) рантайм-прокси через rewrites
  уходил бы на адрес, актуальный во время сборки, а не во время запуска.
  Route handler читает `process.env.API_INTERNAL_URL` при каждом запросе и
  прозрачно стримит тело ответа (это и держит SSE для `/api/chat`). Ключи
  ИИ-провайдеров не попадают в браузер, CORS между браузером и сервером не
  нужен (запрос идёт сервер-сервер). Эта часть фронтенда не менялась.

---

## Rust-версия (архив)

Ниже - оригинальный текст архитектуры Rust/Axum-бэкенда, сохранён для
сверки при переносе. Код по-прежнему лежит в `server-rust-legacy/` до
подтверждённого решения об удалении.

### Слои (Rust-бэкенд)

```
handlers/    HTTP-роуты Axum: разбор запроса, валидация, сборка ответа
   |
services/    бизнес-логика: ChanceService, AdvisorService, PlanService,
   |         CompareService, BudgetService, TravelService, ChatService, AuthService
   |
ai/          LlmProvider (trait) + Mock/Claude/OpenAi, prompts, RagService
   |
repositories/  трейты доступа к данным + реализации на SQLx (Pg*Repository)
   |
domain/      структуры и трейты: Country, University, Scholarship, Attraction,
             User, StudentProfile, Recommendation, PlanItem, DemoFlagged
   |
PostgreSQL
```

### Домены и ООП в Rust

Каждая сущность (`Country`, `University`, `Scholarship`, `Attraction`, `User`,
`StudentProfile`, `PlanItem`) - `struct` c собственным `impl`. Общее поведение
вынесено в трейты: `DemoFlagged` (демо-пометка), `*Repository` (доступ к
данным), `LlmProvider` (провайдер ИИ). Слой `services` зависит только от
трейтов репозиториев и `LlmProvider`, а не от конкретных реализаций - это
позволяло подменить Postgres-репозиторий или провайдера ИИ в тестах.

### Миграции (`sqlx::migrate!`) и локальный инкрементальный `cargo build`

macro встраивает список файлов `migrations/*.sql` в бинарник на этапе
компиляции. При добавлении нового файла миграции локальный `cargo build`
иногда не замечал, что `src/main.rs` (и `tests/e2e.rs`, у которого свой
вызов `migrate!`) нужно перекомпилировать, и использовал старый кэш без
нового файла. Если после `cargo build` новая миграция не применялась -
помогал `touch server/src/main.rs server/tests/e2e.rs` и пересборка.
