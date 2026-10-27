import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Единый конверт ошибок API: { error: "<код>", message: "<текст>" }.
 * Коды и статусы повторяют старый Rust-бэкенд (server/src/error.rs),
 * чтобы фронтенд не нужно было менять.
 */
export class AppException extends HttpException {
  constructor(code: string, message: string, status: HttpStatus) {
    super({ error: code, message }, status);
  }
}

export class NotFoundAppException extends AppException {
  constructor(message = 'не найдено') {
    super('not_found', message, HttpStatus.NOT_FOUND);
  }
}

export class ValidationAppException extends AppException {
  constructor(message: string) {
    super('validation_error', message, HttpStatus.BAD_REQUEST);
  }
}

export class UnauthorizedAppException extends AppException {
  constructor(message = 'требуется авторизация') {
    super('unauthorized', message, HttpStatus.UNAUTHORIZED);
  }
}

export class RateLimitedAppException extends AppException {
  constructor(message = 'слишком много запросов, попробуйте позже') {
    super('rate_limited', message, HttpStatus.TOO_MANY_REQUESTS);
  }
}

export class DatabaseAppException extends AppException {
  constructor(message = 'ошибка базы данных') {
    super('database_error', message, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}

export class AiAppException extends AppException {
  constructor(message = 'ошибка ИИ-провайдера') {
    super('ai_error', message, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class InternalAppException extends AppException {
  constructor(message = 'внутренняя ошибка сервера') {
    super('internal_error', message, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
