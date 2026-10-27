import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Res,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { ChatService } from './chat.service';
import { ChatInputDto } from './dto/chat-input.dto';

const WORD_DELAY_MS = 35;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Повторяет server-rust-legacy/src/handlers/chat.rs: полный ответ получаем
 * от LLM один раз, затем "стримим" его по словам с небольшой задержкой -
 * для фронтенда неотличимо от настоящего токен-стриминга, но одинаково
 * работает с любым провайдером (CLAUDE.md "Key decisions").
 */
@ApiTags('chat')
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async chat(@Body() input: ChatInputDto, @Res() res: Response): Promise<void> {
    const { text, source } = await this.chatService.answer(input);

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    res.write(`event: meta\ndata: ${JSON.stringify({ source })}\n\n`);

    const words = text.split(' ').filter((w) => w.length > 0);
    for (const word of words) {
      res.write(`data: ${word} \n\n`);
      await sleep(WORD_DELAY_MS);
    }

    res.write('event: done\ndata: [DONE]\n\n');
    res.end();
  }
}
