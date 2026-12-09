import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Типизированная обёртка над ConfigService: инкапсулирует имена env-переменных
 * и значения по умолчанию в одном месте (повторяет server-rust-legacy/src/config.rs).
 */
@Injectable()
export class AppConfigService {
  constructor(private readonly config: ConfigService) {}

  get databaseUrl(): string {
    return this.config.getOrThrow<string>('DATABASE_URL');
  }

  get port(): number {
    return Number(this.config.get<string>('SERVER_PORT') ?? '8080');
  }

  get corsOrigin(): string {
    return this.config.get<string>('CORS_ORIGIN') ?? 'http://localhost:3000';
  }

  get jwtSecret(): string {
    return this.config.get<string>('JWT_SECRET') ?? 'change-me-in-production';
  }

  get jwtExpiresHours(): number {
    return Number(this.config.get<string>('JWT_EXPIRES_HOURS') ?? '168');
  }

  get rateLimitPerMinute(): number {
    return Number(this.config.get<string>('RATE_LIMIT_PER_MINUTE') ?? '60');
  }
}
