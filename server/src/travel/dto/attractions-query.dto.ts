import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { AttractionCategory } from '../../domain/attraction';

export class AttractionsQueryDto {
  @ApiPropertyOptional({
    enum: ['history', 'nature', 'city', 'food', 'culture'],
  })
  @IsOptional()
  @IsIn(['history', 'nature', 'city', 'food', 'culture'])
  category?: AttractionCategory;
}
