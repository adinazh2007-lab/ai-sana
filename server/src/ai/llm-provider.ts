export interface CompletionRequest {
  systemPrompt: string;
  userPrompt: string;
  /** Используется MockProvider как готовый ответ (вместо реального вызова). */
  mockResponse: string;
  jsonMode: boolean;
}

/**
 * Повторяет трейт LlmProvider из server-rust-legacy/src/ai/provider.rs.
 * Наследники: MockProvider, ClaudeProvider, OpenAiProvider.
 */
export abstract class LlmProvider {
  abstract readonly name: string;
  abstract complete(req: CompletionRequest): Promise<string>;
}

export const LLM_PROVIDER = Symbol('LLM_PROVIDER');
