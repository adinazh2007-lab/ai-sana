import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { UniversitiesService } from './universities.service';
import { ListUniversitiesDto } from './dto/list-universities.dto';
import { University } from '../domain/university';

@ApiTags('universities')
@Controller('universities')
export class UniversitiesController {
  constructor(private readonly universities: UniversitiesService) {}

  @Get()
  list(@Query() query: ListUniversitiesDto): Promise<University[]> {
    return this.universities.list(query.country, query.english);
  }
}
