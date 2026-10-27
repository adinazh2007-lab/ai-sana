import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AppConfigService } from './config/app-config.service';
import { configureApp, setupSwagger } from './configure-app';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(AppConfigService);
  const logger = new Logger('Bootstrap');

  configureApp(app, config);
  setupSwagger(app);

  await app.listen(config.port);
  logger.log(
    `сервер запущен на порту ${config.port}, провайдер ИИ: ${config.llmProvider}`,
  );
}

void bootstrap();
