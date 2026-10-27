import { Module } from '@nestjs/common';
import { CountriesModule } from '../countries/countries.module';
import { AttractionsModule } from '../attractions/attractions.module';
import { AiModule } from '../ai/ai.module';
import { TravelController } from './travel.controller';
import { TravelService } from './travel.service';

@Module({
  imports: [CountriesModule, AttractionsModule, AiModule],
  controllers: [TravelController],
  providers: [TravelService],
})
export class TravelModule {}
