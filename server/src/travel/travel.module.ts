import { Module } from '@nestjs/common';
import { CountriesModule } from '../countries/countries.module';
import { AttractionsModule } from '../attractions/attractions.module';
import { TravelController } from './travel.controller';
import { TravelService } from './travel.service';

@Module({
  imports: [CountriesModule, AttractionsModule],
  controllers: [TravelController],
  providers: [TravelService],
})
export class TravelModule {}
