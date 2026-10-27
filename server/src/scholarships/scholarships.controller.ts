import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ScholarshipsService } from './scholarships.service';
import { ListScholarshipsDto } from './dto/list-scholarships.dto';
import { Scholarship } from '../domain/scholarship';

@ApiTags('scholarships')
@Controller('scholarships')
export class ScholarshipsController {
  constructor(private readonly scholarships: ScholarshipsService) {}

  @Get()
  list(@Query() query: ListScholarshipsDto): Promise<Scholarship[]> {
    return this.scholarships.list(query.country, query.english);
  }
}
