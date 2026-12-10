import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { VisaService, VisaResult } from './visa.service';

@ApiTags('visa')
@Controller('visa')
export class VisaController {
  constructor(private readonly visa: VisaService) {}

  @Get(':countrySlug')
  getVisa(@Param('countrySlug') countrySlug: string): Promise<VisaResult> {
    return this.visa.getByCountrySlug(countrySlug);
  }
}
