import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppConfigModule } from './config/config.module';
import { AppConfigService } from './config/app-config.service';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './health/health.module';
import { CountriesModule } from './countries/countries.module';
import { UniversitiesModule } from './universities/universities.module';
import { ScholarshipsModule } from './scholarships/scholarships.module';
import { AttractionsModule } from './attractions/attractions.module';
import { BudgetModule } from './budget/budget.module';
import { StudyModule } from './study/study.module';
import { TravelModule } from './travel/travel.module';
import { ChatModule } from './chat/chat.module';
import { AuthModule } from './auth/auth.module';
import { AccountModule } from './account/account.module';
import { VisaModule } from './visa/visa.module';
import { DocumentsModule } from './documents/documents.module';
import { ChecklistsModule } from './checklists/checklists.module';
import { LettersModule } from './letters/letters.module';

@Module({
  imports: [
    AppConfigModule,
    PrismaModule,
    ThrottlerModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => ({
        throttlers: [{ ttl: 60_000, limit: config.rateLimitPerMinute }],
      }),
    }),
    HealthModule,
    CountriesModule,
    UniversitiesModule,
    ScholarshipsModule,
    AttractionsModule,
    BudgetModule,
    StudyModule,
    TravelModule,
    ChatModule,
    AuthModule,
    AccountModule,
    VisaModule,
    DocumentsModule,
    ChecklistsModule,
    LettersModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
