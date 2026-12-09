import {
  INestApplication,
  RequestMethod,
  ValidationPipe,
} from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppConfigService } from './config/app-config.service';
import { AppExceptionFilter } from './common/filters/app-exception.filter';
import { ValidationAppException } from './common/exceptions/app.exception';

/**
 * Общая настройка приложения для main.ts и e2e-тестов - чтобы тесты
 * проверяли то же поведение (префикс /api, pipes, фильтры), что и
 * реальный сервер, а не урезанную копию.
 */
export function configureApp(
  app: INestApplication,
  config: AppConfigService,
): void {
  // /health остаётся вне префикса /api - на него опирается docker-compose
  // healthcheck и README (http://localhost:8080/health).
  app.setGlobalPrefix('api', {
    exclude: [{ path: 'health', method: RequestMethod.GET }],
  });

  app.enableCors({
    origin: config.corsOrigin,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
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
}

export function setupSwagger(app: INestApplication): void {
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
}
