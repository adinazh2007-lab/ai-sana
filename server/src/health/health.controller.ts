import { Controller, Get } from '@nestjs/common';
import { ApiExcludeEndpoint } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { AppConfigService } from '../config/app-config.service';

export class HealthResponseDto {
  status!: 'ok';
  llmProvider!: string;
}

@Controller('health')
@SkipThrottle()
export class HealthController {
  constructor(private readonly config: AppConfigService) {}

  @Get()
  @ApiExcludeEndpoint()
  check(): HealthResponseDto {
    return { status: 'ok', llmProvider: this.config.llmProvider };
  }
}
