import { Module } from '@nestjs/common';
import { CountriesModule } from '../countries/countries.module';
import { UniversitiesModule } from '../universities/universities.module';
import { ScholarshipsModule } from '../scholarships/scholarships.module';
import { AiModule } from '../ai/ai.module';
import { StudyController } from './study.controller';
import { ChanceService } from './chance.service';
import { AdvisorService } from './advisor.service';
import { PlanService } from './plan.service';
import { CompareService } from './compare.service';

@Module({
  imports: [CountriesModule, UniversitiesModule, ScholarshipsModule, AiModule],
  controllers: [StudyController],
  providers: [ChanceService, AdvisorService, PlanService, CompareService],
  exports: [ChanceService],
})
export class StudyModule {}
