import { Controller, Get } from '@nestjs/common';
import { ApiExcludeEndpoint } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';

export class HealthResponseDto {
  status!: 'ok';
  /** Собственный ИИ сервиса ("AI Sana"): нейросеть + правила, без внешнего API-ключа. */
  aiEngine!: 'own';
}

@Controller('health')
@SkipThrottle()
export class HealthController {
  @Get()
  @ApiExcludeEndpoint()
  check(): HealthResponseDto {
    return { status: 'ok', aiEngine: 'own' };
  }
}
