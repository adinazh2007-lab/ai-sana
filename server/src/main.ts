import { Logger, RequestMethod, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AppConfigService } from './config/app-config.service';
import { AppExceptionFilter } from './common/filters/app-exception.filter';
import { ValidationAppException } from './common/exceptions/app.exception';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(AppConfigService);
  const logger = new Logger('Bootstrap');

  // /health остаётся вне префикса /api - на него опирается docker-compose
  // healthcheck и README (http://localhost:8080/health).
  app.setGlobalPrefix('api', {
    exclude: [{ path: 'health', method: RequestMethod.GET }],
  });

  app.enableCors({
    origin: config.corsOrigin,
    methods: ['GET', 'POST', 'DELETE'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      exceptionFactory: (errors) => {
        const message = errors
          .flatMap((e) => Object.values(e.constraints ?? {}))
          .join('; ');
        return new ValidationAppException(message || 'ошибка валидации');
      },
    }),
  );

  app.useGlobalFilters(new AppExceptionFilter());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('AI Travel & Study Advisor API')
    .setDescription(
      'ИИ-советник по учёбе и путешествиям. Полный контракт API, перенесённый с Rust/Axum на NestJS без изменений.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(config.port);
  logger.log(
    `сервер запущен на порту ${config.port}, провайдер ИИ: ${config.llmProvider}`,
  );
}

void bootstrap();
