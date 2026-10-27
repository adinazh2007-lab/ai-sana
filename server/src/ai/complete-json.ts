import { Logger } from '@nestjs/common';
import { AiSource } from '../domain/recommendation';
import { CompletionRequest, LlmProvider } from './llm-provider';

const logger = new Logger('completeJson');

/** Снимает ```json / ``` обёртку, если модель ответила markdown-блоком вместо голого JSON. */
export function parseJsonLoose<T>(raw: string): T {
  let text = raw.trim();
  if (text.startsWith('```')) {
    text = text
      .replace(/^```(json)?\s*/i, '')
      .replace(/```\s*$/, '')
      .trim();
  }
  return JSON.parse(text) as T;
}

/**
 * Повторяет server-rust-legacy/src/ai/mod.rs::complete_json: до двух попыток
 * вызвать провайдера и распарсить JSON, при неудаче - шаблонный fallback.
 * mockResponse всегда равен сериализованному fallback, поэтому MockProvider
 * и fallback-ветка логически идентичны (как и в Rust-версии).
 */
export async function completeJson<T>(
  provider: LlmProvider,
  systemPrompt: string,
  userPrompt: string,
  fallback: T,
): Promise<[T, AiSource]> {
  const mockResponse = JSON.stringify(fallback);
  const req: CompletionRequest = {
    systemPrompt,
    userPrompt,
    mockResponse,
    jsonMode: true,
  };

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const raw = await provider.complete(req);
      const parsed = parseJsonLoose<T>(raw);
      return [parsed, 'ai'];
    } catch (error) {
      logger.warn(`попытка ${attempt + 1} не удалась: ${String(error)}`);
    }
  }

  return [fallback, 'fallback'];
}
