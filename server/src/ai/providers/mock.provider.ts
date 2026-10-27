import { Injectable } from '@nestjs/common';
import { CompletionRequest, LlmProvider } from '../llm-provider';

/** Повторяет server-rust-legacy/src/ai/mock_provider.rs - возвращает mockResponse как есть. */
@Injectable()
export class MockProvider extends LlmProvider {
  readonly name = 'mock';

  async complete(req: CompletionRequest): Promise<string> {
    return req.mockResponse;
  }
}
