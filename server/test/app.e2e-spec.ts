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
});
