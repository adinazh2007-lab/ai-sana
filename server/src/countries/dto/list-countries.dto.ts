import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

export class ListCountriesDto {
  @ApiPropertyOptional({ enum: ['study', 'travel'] })
  @IsOptional()
  @IsIn(['study', 'travel'], { message: 'mode должен быть study или travel' })
  mode?: 'study' | 'travel';
}
