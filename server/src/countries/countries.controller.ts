import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CountriesService } from './countries.service';
import { ListCountriesDto } from './dto/list-countries.dto';
import { Country } from '../domain/country';

@ApiTags('countries')
@Controller('countries')
export class CountriesController {
  constructor(private readonly countries: CountriesService) {}

  @Get()
  list(@Query() query: ListCountriesDto): Promise<Country[]> {
    return this.countries.list(query.mode);
  }

  @Get(':slug')
  getBySlug(@Param('slug') slug: string): Promise<Country> {
    return this.countries.getBySlug(slug);
  }
}
