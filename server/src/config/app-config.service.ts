import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type LlmProviderName = 'mock' | 'claude' | 'openai';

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

  /** Фактический провайдер: 'mock', если нужный ключ не задан, даже если LLM_PROVIDER другой. */
  get llmProvider(): LlmProviderName {
    const requested = (this.config.get<string>('LLM_PROVIDER') ??
      'mock') as LlmProviderName;
    if (requested === 'claude' && !this.isSet(this.anthropicApiKey))
      return 'mock';
    if (requested === 'openai' && !this.isSet(this.openaiApiKey)) return 'mock';
    if (requested !== 'claude' && requested !== 'openai') return 'mock';
    return requested;
  }

  get anthropicApiKey(): string | undefined {
    return this.config.get<string>('ANTHROPIC_API_KEY');
  }

  get anthropicModel(): string {
    return (
      this.config.get<string>('ANTHROPIC_MODEL') ?? 'claude-3-5-haiku-latest'
    );
  }

  get openaiApiKey(): string | undefined {
    return this.config.get<string>('OPENAI_API_KEY');
  }

  get openaiModel(): string {
    return this.config.get<string>('OPENAI_MODEL') ?? 'gpt-4o-mini';
  }

  get openaiBaseUrl(): string {
    const raw =
      this.config.get<string>('OPENAI_BASE_URL') ?? 'https://api.openai.com/v1';
    return raw.replace(/\/+$/, '');
  }

  get rateLimitPerMinute(): number {
    return Number(this.config.get<string>('RATE_LIMIT_PER_MINUTE') ?? '60');
  }

  private isSet(value: string | undefined): boolean {
    return typeof value === 'string' && value.trim().length > 0;
  }
}
