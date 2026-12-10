import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { AppModule } from '../src/app.module';
import { AppConfigService } from '../src/config/app-config.service';
import { configureApp } from '../src/configure-app';

/**
 * Повторяет server-rust-legacy/tests/e2e.rs - нужен живой Postgres на
 * DATABASE_URL (см. .env), поднятый и засеянный (prisma migrate deploy +
 * prisma db seed), как и было для Rust-версии.
 */
describe('AppModule (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app, app.get(AppConfigService));
    await app.init();
  }, 30_000);

  afterAll(async () => {
    await app.close();
  });

  it('health_check_ok: GET /health -> 200, status ok', async () => {
    const res = await request(app.getHttpServer()).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('budget_calc_sums_correctly: monthlyTotal/yearlyTotal как в Rust-тесте', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/budget/calc')
      .send({ rent: 400, food: 200, transport: 50, tuition: 1200, other: 50 });
    expect(res.status).toBe(200);
    expect(res.body.monthlyTotal).toBe(800);
    expect(res.body.yearlyTotal).toBe(9600);
  });

  it('unknown_country_returns_404', async () => {
    const res = await request(app.getHttpServer()).get(
      '/api/countries/no-such-country',
    );
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('not_found');
  });

  it('list_study_countries_returns_seed_data', async () => {
    const res = await request(app.getHttpServer()).get(
      '/api/countries?mode=study',
    );
    expect(res.status).toBe(200);
    const slugs = (res.body as { slug: string }[]).map((c) => c.slug);
    expect(slugs).toContain('germany');
    expect(slugs).toContain('usa');
  });

  it('register_login_and_me_flow_works', async () => {
    const email = `e2e-${randomUUID()}@test.com`;
    const registerRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email, password: 'secret123' });
    expect(registerRes.status).toBe(201);
    const token: string = registerRes.body.token;
    expect(typeof token).toBe('string');

    const meRes = await request(app.getHttpServer())
      .get('/api/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.email).toBe(email);
  });

  it('visa_info_returns_steps_and_documents_for_a_seeded_country', async () => {
    const res = await request(app.getHttpServer()).get('/api/visa/germany');
    expect(res.status).toBe(200);
    expect(res.body.visa.countrySlug).toBe('germany');
    expect(Array.isArray(res.body.steps)).toBe(true);
    expect(res.body.steps.length).toBeGreaterThan(0);
    expect(Array.isArray(res.body.documents)).toBe(true);
  });

  it('visa_info_404_for_unknown_country', async () => {
    const res = await request(app.getHttpServer()).get(
      '/api/visa/no-such-country',
    );
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('not_found');
  });

  it('documents_checklist_returns_items_for_a_seeded_country', async () => {
    const res = await request(app.getHttpServer()).get(
      '/api/documents/checklist?country=germany',
    );
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThan(0);
  });

  it('letters_check_flags_a_short_text', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/letters/check')
      .send({ text: 'Короткое письмо.' });
    expect(res.status).toBe(200);
    expect(
      res.body.issues.some((i: { type: string }) => i.type === 'length_short'),
    ).toBe(true);
  });

  it('letter_drafts_crud_requires_auth_and_round_trips', async () => {
    const email = `e2e-letters-${randomUUID()}@test.com`;
    const registerRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email, password: 'secret123' });
    const token: string = registerRes.body.token;

    const unauthorized = await request(app.getHttpServer()).get('/api/letters');
    expect(unauthorized.status).toBe(401);

    const createRes = await request(app.getHttpServer())
      .post('/api/letters')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Черновик', text: 'Текст письма.' });
    expect(createRes.status).toBe(201);
    const draftId: string = createRes.body.id;

    const listRes = await request(app.getHttpServer())
      .get('/api/letters')
      .set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.some((d: { id: string }) => d.id === draftId)).toBe(
      true,
    );

    const updateRes = await request(app.getHttpServer())
      .put(`/api/letters/${draftId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'Обновлённый текст.' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.text).toBe('Обновлённый текст.');

    const deleteRes = await request(app.getHttpServer())
      .delete(`/api/letters/${draftId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(deleteRes.status).toBe(204);
  });
});
