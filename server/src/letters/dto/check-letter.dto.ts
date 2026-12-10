import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MinLength } from 'class-validator';

export class CheckLetterDto {
  @ApiProperty({ example: 'Меня зовут...' })
  @IsString()
  @MinLength(1)
  text!: string;

  @ApiPropertyOptional({ example: 'Технический университет Мюнхена' })
  @IsOptional()
  @IsString()
  targetUniversity?: string;

  @ApiPropertyOptional({ example: 'germany' })
  @IsOptional()
  @IsString()
  targetCountry?: string;

  @ApiPropertyOptional({ enum: ['ru', 'en'], default: 'ru' })
  @IsOptional()
  @IsIn(['ru', 'en'])
  language?: 'ru' | 'en';
}
