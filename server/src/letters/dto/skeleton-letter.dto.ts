import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class LetterAnswersDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  whoAreYou?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  whyField?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  keyExperience?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  achievement?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  whyUniversity?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  goals?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  whyYou?: string;
}

export class SkeletonLetterDto {
  @ApiProperty({ type: LetterAnswersDto })
  @IsObject()
  @ValidateNested()
  @Type(() => LetterAnswersDto)
  answers!: LetterAnswersDto;

  @ApiPropertyOptional({ example: 'Технический университет Мюнхена' })
  @IsOptional()
  @IsString()
  targetUniversity?: string;

  @ApiPropertyOptional({ enum: ['ru', 'en'], default: 'ru' })
  @IsOptional()
  @IsIn(['ru', 'en'])
  language?: 'ru' | 'en';
}
