import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsString,
  Max,
  Min,
} from 'class-validator';

export type Season = 'winter' | 'spring' | 'summer' | 'autumn';

export class TravelRecommendInputDto {
  @ApiProperty({ minimum: 0, maximum: 50000, example: 800 })
  @IsInt()
  @Min(0)
  @Max(50000)
  budgetUsd!: number;

  @ApiProperty({ minimum: 1, maximum: 90, example: 7 })
  @IsInt()
  @Min(1)
  @Max(90)
  days!: number;

  @ApiProperty({ enum: ['winter', 'spring', 'summer', 'autumn'] })
  @IsIn(['winter', 'spring', 'summer', 'autumn'])
  season!: Season;

  @ApiProperty({ type: [String], maxItems: 10, example: ['nature', 'history'] })
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  interests!: string[];
}
