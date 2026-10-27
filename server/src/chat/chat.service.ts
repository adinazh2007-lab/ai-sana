import { Inject, Injectable, Logger } from '@nestjs/common';
import { RagService } from '../ai/rag.service';
import { LLM_PROVIDER, LlmProvider } from '../ai/llm-provider';
import { chatPrompt } from '../ai/prompts';
import { AiSource } from '../domain/recommendation';
import { ChatInputDto } from './dto/chat-input.dto';
import { ValidationAppException } from '../common/exceptions/app.exception';

const FALLBACK_ANSWER =
  'Извините, сейчас не получается сформировать развёрнутый ответ. ' +
  'Попробуйте переформулировать вопрос или загляните в раздел каталога - там те же данные без участия ИИ.';

/** Повторяет server-rust-legacy/src/services/chat_service.rs. */
@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private readonly rag: RagService,
    @Inject(LLM_PROVIDER) private readonly provider: LlmProvider,
  ) {}

  async answer(
    input: ChatInputDto,
  ): Promise<{ text: string; source: AiSource }> {
    if (input.message.trim().length === 0) {
      throw new ValidationAppException('сообщение не может быть пустым');
    }

    const rag = await this.rag.factsForAllCountries();
    const historyText = input.history
      .map(
        (m) =>
          `${m.role === 'user' ? 'Пользователь' : 'Советник'}: ${m.content}`,
      )
      .join('\n');

    const prompt = chatPrompt(
      rag.text,
      input.profileHint ?? null,
      historyText,
      input.message,
    );

    try {
      const text = await this.provider.complete({
        systemPrompt: prompt.system,
        userPrompt: prompt.user,
        mockResponse: FALLBACK_ANSWER,
        jsonMode: false,
      });
      if (text.trim().length > 0) {
        return { text, source: 'ai' };
      }
    } catch (error) {
      this.logger.warn(`ответ ИИ не получен: ${String(error)}`);
    }

    return { text: FALLBACK_ANSWER, source: 'fallback' };
  }
}
