import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { TravelService, TravelRecommendation } from './travel.service';
import { AttractionsService } from '../attractions/attractions.service';
import { CountriesService } from '../countries/countries.service';
import { TravelRecommendInputDto } from './dto/travel-recommend-input.dto';
import { AttractionsQueryDto } from './dto/attractions-query.dto';
import { Attraction } from '../domain/attraction';
import { AiSource } from '../domain/recommendation';
import { anyDemo } from '../domain/demo-flagged';

class TravelRecommendResponse {
  items!: TravelRecommendation[];
  isDemoData!: boolean;
}

class AttractionsResponse {
  items!: Attraction[];
  routeIdea!: string;
  source!: AiSource;
  isDemoData!: boolean;
}

@ApiTags('travel')
@Controller('travel')
export class TravelController {
  constructor(
    private readonly travel: TravelService,
    private readonly attractions: AttractionsService,
    private readonly countries: CountriesService,
  ) {}

  @Post('recommend')
  @HttpCode(HttpStatus.OK)
  async recommend(
    @Body() input: TravelRecommendInputDto,
  ): Promise<TravelRecommendResponse> {
    const items = await this.travel.recommend(input);
    const involved = await this.countries.getMany(
      items.map((i) => i.countrySlug),
    );
    return { items, isDemoData: anyDemo(involved) };
  }

  @Get(':slug/attractions')
  async attractionsForCountry(
    @Param('slug') slug: string,
    @Query() query: AttractionsQueryDto,
  ): Promise<AttractionsResponse> {
    const country = await this.countries.getBySlug(slug);
    const items = await this.attractions.listByCountrySlug(
      slug,
      query.category,
    );
    const { routeIdea, source } = await this.travel.routeIdea(slug);
    return {
      items,
      routeIdea,
      source,
      isDemoData: country.isDemoData || anyDemo(items),
    };
  }
}
