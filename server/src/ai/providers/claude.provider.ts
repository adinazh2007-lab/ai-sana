import { Injectable } from '@nestjs/common';
import { AppConfigService } from '../../config/app-config.service';
import { AiAppException } from '../../common/exceptions/app.exception';
import { CompletionRequest, LlmProvider } from '../llm-provider';

interface ClaudeContentBlock {
  type: string;
  text?: string;
}

interface ClaudeResponse {
  content: ClaudeContentBlock[];
}

const TIMEOUT_MS = 20_000;

/** Повторяет server-rust-legacy/src/ai/claude_provider.rs. */
@Injectable()
export class ClaudeProvider extends LlmProvider {
  readonly name = 'claude';

  constructor(private readonly config: AppConfigService) {
    super();
  }

  async complete(req: CompletionRequest): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'content-type': 'application/json',
          'x-api-key': this.config.anthropicApiKey ?? '',
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: this.config.anthropicModel,
          max_tokens: 1536,
          system: req.systemPrompt,
          messages: [{ role: 'user', content: req.userPrompt }],
        }),
      });

      if (!response.ok) {
        const body = await response.text();
        throw new AiAppException(
          `Claude API вернул ${response.status}: ${body}`,
        );
      }

      const data = (await response.json()) as ClaudeResponse;
      return data.content
        .filter(
          (block) => block.type === 'text' && typeof block.text === 'string',
        )
        .map((block) => block.text)
        .join('');
    } finally {
      clearTimeout(timeout);
    }
  }
}
