import { Injectable } from '@nestjs/common';
import { ChatResponderService } from './chat-responder.service';
import { AiSource } from '../domain/recommendation';
import { ChatInputDto } from './dto/chat-input.dto';
import { ValidationAppException } from '../common/exceptions/app.exception';

/** Повторяет server-rust-legacy/src/services/chat_service.rs, но без внешнего ИИ - см. ChatResponderService. */
@Injectable()
export class ChatService {
  constructor(private readonly responder: ChatResponderService) {}

  async answer(
    input: ChatInputDto,
  ): Promise<{ text: string; source: AiSource }> {
    if (input.message.trim().length === 0) {
      throw new ValidationAppException('сообщение не может быть пустым');
    }

    return this.responder.respond(input.message, input.history);
  }
}
