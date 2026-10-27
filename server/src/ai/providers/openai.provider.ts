import { Injectable } from '@nestjs/common';
import { AppConfigService } from '../../config/app-config.service';
import { AiAppException } from '../../common/exceptions/app.exception';
import { CompletionRequest, LlmProvider } from '../llm-provider';

interface OpenAiChoice {
  message: { content: string };
}

interface OpenAiResponse {
  choices: OpenAiChoice[];
}

const TIMEOUT_MS = 20_000;

/**
 * Повторяет server-rust-legacy/src/ai/openai_provider.rs. Совместим с
 * любым OpenAI-совместимым эндпойнтом через OPENAI_BASE_URL (например Gemini).
 */
@Injectable()
export class OpenAiProvider extends LlmProvider {
  readonly name = 'openai';

  constructor(private readonly config: AppConfigService) {
    super();
  }

  async complete(req: CompletionRequest): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const response = await fetch(
        `${this.config.openaiBaseUrl}/chat/completions`,
        {
          method: 'POST',
          signal: controller.signal,
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${this.config.openaiApiKey ?? ''}`,
          },
          body: JSON.stringify({
            model: this.config.openaiModel,
            messages: [
              { role: 'system', content: req.systemPrompt },
              { role: 'user', content: req.userPrompt },
            ],
            ...(req.jsonMode
              ? { response_format: { type: 'json_object' } }
              : {}),
          }),
        },
      );

      if (!response.ok) {
        const body = await response.text();
        throw new AiAppException(
          `OpenAI-совместимый API вернул ${response.status}: ${body}`,
        );
      }

      const data = (await response.json()) as OpenAiResponse;
      if (!data.choices || data.choices.length === 0) {
        throw new AiAppException(
          'OpenAI-совместимый API не вернул ни одного choice',
        );
      }
      return data.choices[0].message.content;
    } finally {
      clearTimeout(timeout);
    }
  }
}
