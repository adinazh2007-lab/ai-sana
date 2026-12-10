import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateLetterDraftDto {
  @ApiProperty({ example: 'Письмо в TUM' })
  @IsString()
  @MinLength(1)
  title!: string;

  @ApiPropertyOptional({ example: 'germany' })
  @IsOptional()
  @IsString()
  targetCountrySlug?: string;

  @ApiPropertyOptional({ example: 'Технический университет Мюнхена' })
  @IsOptional()
  @IsString()
  targetUniversity?: string;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  answers?: Record<string, unknown>;

  @ApiProperty({ example: 'Меня зовут...' })
  @IsString()
  text!: string;
}

export class UpdateLetterDraftDto {
  @ApiPropertyOptional({ example: 'Письмо в TUM' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  title?: string;

  @ApiPropertyOptional({ example: 'germany' })
  @IsOptional()
  @IsString()
  targetCountrySlug?: string;

  @ApiPropertyOptional({ example: 'Технический университет Мюнхена' })
  @IsOptional()
  @IsString()
  targetUniversity?: string;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  answers?: Record<string, unknown>;

  @ApiPropertyOptional({ example: 'Меня зовут...' })
  @IsOptional()
  @IsString()
  text?: string;
}
