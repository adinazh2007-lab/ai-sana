import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { AppModule } from '../src/app.module';
import { AppConfigService } from '../src/config/app-config.service';
import { configureApp } from '../src/configure-app';

/**
 * Проверка совместимости API-контракта: каждый эндпоинт старого
 * server-rust-legacy и форма его ответа (поля/типы/HTTP-статусы), см.
 * список в CLAUDE.md "Backend layering" и docs/ARCHITECTURE.md. Нужен
 * живой засеянный Postgres (prisma migrate deploy + prisma db seed).
 */
describe('API contract compatibility', () => {
  let app: INestApplication;
  let token: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app, app.get(AppConfigService));
    await app.init();

    const email = `contract-${randomUUID()}@test.com`;
    const res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email, password: 'secret123' });
    token = res.body.token;
  }, 30_000);

  afterAll(async () => {
    await app.close();
  });

  describe('catalog (no auth, no AI)', () => {
    it('GET /api/universities?country=usa', async () => {
      const res = await request(app.getHttpServer()).get(
        '/api/universities?country=usa',
      );
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
      const item = res.body[0];
      expect(item).toMatchObject({
        id: expect.any(String),
        countrySlug: 'usa',
        name: expect.any(String),
        city: expect.any(String),
        englishPrograms: expect.any(Boolean),
        tuitionUsdPerYear: expect.any(Number),
        minGpa: expect.any(Number),
        minIelts: expect.any(Number),
        isDemoData: true,
      });
    });

    it('GET /api/scholarships?country=usa', async () => {
      const res = await request(app.getHttpServer()).get(
        '/api/scholarships?country=usa',
      );
      expect(res.status).toBe(200);
      expect(res.body.length).toBe(3);
      expect(res.body[0]).toMatchObject({
        id: expect.any(String),
        countrySlug: 'usa',
        name: expect.any(String),
        coveragePercent: expect.any(Number),
        isDemoData: true,
      });
    });

    it('GET /api/travel/georgia/attractions returns {items, routeIdea, source, isDemoData}', async () => {
      const res = await request(app.getHttpServer()).get(
        '/api/travel/georgia/attractions',
      );
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        items: expect.any(Array),
        routeIdea: expect.any(String),
        source: expect.stringMatching(/^(database|ai|fallback)$/),
        isDemoData: expect.any(Boolean),
      });
      expect(res.body.items.length).toBeGreaterThan(0);
    });

    it('GET /api/travel/no-such-country/attractions -> 404', async () => {
      const res = await request(app.getHttpServer()).get(
        '/api/travel/no-such-country/attractions',
      );
      expect(res.status).toBe(404);
      expect(res.body.error).toBe('not_found');
    });
  });

  describe('study (deterministic + AI with mock fallback)', () => {
    const profile = {
      gpa: 3.6,
      ielts: 6.5,
      budgetUsd: 2000,
      field: 'Computer Science',
    };

    it('POST /api/study/chances -> {results, isDemoData}, sorted desc by percent', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/study/chances')
        .send(profile);
      expect(res.status).toBe(200);
      expect(res.body.isDemoData).toBe(true);
      const results: { countrySlug: string; percent: number; level: string }[] =
        res.body.results;
      expect(results.length).toBe(8); // 8 study countries seeded
      for (let i = 1; i < results.length; i += 1) {
        expect(results[i - 1].percent).toBeGreaterThanOrEqual(
          results[i].percent,
        );
      }
      // Собственная нейросеть учитывает высокую стоимость обучения в США
      // (см. chance-model.spec.ts/docs/ML_MODEL.md), поэтому для этого
      // профиля шанс низкий, а не 100% как у старой формулы весов.
      const usa = results.find((r) => r.countrySlug === 'usa');
      expect(usa).toMatchObject({ level: 'low' });
    });

    it('POST /api/study/chances with gpa=10 -> 400 validation_error', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/study/chances')
        .send({ ...profile, gpa: 10 });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('validation_error');
    });

    it('POST /api/study/recommend -> top 3 with AiSource', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/study/recommend')
        .send(profile);
      expect(res.status).toBe(200);
      expect(res.body.items.length).toBe(3);
      expect(res.body.items[0]).toMatchObject({
        countrySlug: expect.any(String),
        countryName: expect.any(String),
        matchPercent: expect.any(Number),
        reasons: expect.any(Array),
        source: expect.stringMatching(/^(database|ai|fallback)$/),
        generatedAt: expect.any(String),
      });
    });

    it('POST /api/study/plan -> 7-step fallback template with mock provider', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/study/plan')
        .send({ countrySlug: 'usa', ...profile });
      expect(res.status).toBe(200);
      expect(res.body.countrySlug).toBe('usa');
      expect(res.body.isDemoData).toBe(true);
      expect(res.body.items.length).toBeGreaterThan(0);
      expect(res.body.items[0]).toMatchObject({
        id: expect.any(String),
        stage: expect.any(String),
        title: expect.any(String),
        description: expect.any(String),
        done: false,
        monthFrom: expect.any(Number),
        monthTo: expect.any(Number),
      });
    });

    it('POST /api/study/plan with unknown country -> 404', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/study/plan')
        .send({ countrySlug: 'atlantis', ...profile });
      expect(res.status).toBe(404);
    });

    it('POST /api/study/compare with 2 countries', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/study/compare')
        .send({ countries: ['usa', 'germany'] });
      expect(res.status).toBe(200);
      expect(res.body.countries.length).toBe(2);
      expect(res.body.rows.length).toBe(7);
      expect(typeof res.body.aiSummary).toBe('string');
    });

    it('POST /api/study/compare with 1 country -> 400', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/study/compare')
        .send({ countries: ['usa'] });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('validation_error');
    });
  });

  describe('travel/recommend', () => {
    it('POST /api/travel/recommend -> top 3 destinations', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/travel/recommend')
        .send({
          budgetUsd: 300,
          days: 7,
          season: 'summer',
          interests: ['nature'],
        });
      expect(res.status).toBe(200);
      expect(res.body.items.length).toBe(3);
      expect(res.body.items[0]).toMatchObject({
        countrySlug: expect.any(String),
        matchPercent: expect.any(Number),
        weeklyBudgetUsd: expect.any(Number),
        topAttractions: expect.any(Array),
      });
    });
  });

  describe('chat (SSE)', () => {
    it('POST /api/chat streams event: meta / data words / event: done', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/chat')
        .send({ message: 'Привет', history: [] });
      expect(res.status).toBe(200);
      expect(res.text).toContain('event: meta');
      expect(res.text).toContain('event: done');
      expect(res.text).toContain('data: [DONE]');
    });

    it('POST /api/chat with blank message -> 400', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/chat')
        .send({ message: '   ' });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('validation_error');
    });
  });

  describe('auth + account', () => {
    it('GET /api/me without token -> 401 unauthorized', async () => {
      const res = await request(app.getHttpServer()).get('/api/me');
      expect(res.status).toBe(401);
      expect(res.body.error).toBe('unauthorized');
    });

    it('POST /api/auth/login with wrong password -> 401', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: `nobody-${randomUUID()}@test.com`,
          password: 'whatever',
        });
      expect(res.status).toBe(401);
    });

    it('saved items: add (201, upsert) -> list -> remove (204, idempotent)', async () => {
      const auth = { Authorization: `Bearer ${token}` };
      const add1 = await request(app.getHttpServer())
        .post('/api/saved')
        .set(auth)
        .send({ itemType: 'country', itemRef: 'usa' });
      expect(add1.status).toBe(201);
      const createdAt = add1.body.createdAt;

      const add2 = await request(app.getHttpServer())
        .post('/api/saved')
        .set(auth)
        .send({ itemType: 'country', itemRef: 'usa' });
      expect(add2.status).toBe(201);
      expect(add2.body.createdAt).toBe(createdAt); // upsert keeps original timestamp

      const list = await request(app.getHttpServer())
        .get('/api/saved')
        .set(auth);
      expect(list.status).toBe(200);
      expect(
        list.body.some((i: { itemRef: string }) => i.itemRef === 'usa'),
      ).toBe(true);

      const remove1 = await request(app.getHttpServer())
        .delete('/api/saved?itemType=country&itemRef=usa')
        .set(auth);
      expect(remove1.status).toBe(204);

      const remove2 = await request(app.getHttpServer())
        .delete('/api/saved?itemType=country&itemRef=usa')
        .set(auth);
      expect(remove2.status).toBe(204); // unconditional, still 204 when nothing to delete
    });

    it('history: record (201) -> list (newest first)', async () => {
      const auth = { Authorization: `Bearer ${token}` };
      const record = await request(app.getHttpServer())
        .post('/api/history')
        .set(auth)
        .send({ queryType: 'study_chances', queryPayload: { gpa: 3.6 } });
      expect(record.status).toBe(201);

      const list = await request(app.getHttpServer())
        .get('/api/history')
        .set(auth);
      expect(list.status).toBe(200);
      expect(list.body[0]).toMatchObject({ queryType: 'study_chances' });
    });

    it('plan progress: update (204) -> list contains the id', async () => {
      const auth = { Authorization: `Bearer ${token}` };
      const planItemId = randomUUID();
      const update = await request(app.getHttpServer())
        .post('/api/plan/progress')
        .set(auth)
        .send({ planItemId, done: true });
      expect(update.status).toBe(204);

      const list = await request(app.getHttpServer())
        .get('/api/plan/progress')
        .set(auth);
      expect(list.status).toBe(200);
      expect(list.body).toContain(planItemId);
    });
  });
});
