import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, Length, Max, Min } from 'class-validator';

export class PlanRequestDto {
  @ApiProperty({ example: 'germany' })
  @IsString()
  countrySlug!: string;

  @ApiProperty({ minimum: 0, maximum: 4, example: 3.6 })
  @IsNumber()
  @Min(0.0)
  @Max(4.0)
  gpa!: number;

  @ApiProperty({ minimum: 0, maximum: 9, example: 6.5 })
  @IsNumber()
  @Min(0.0)
  @Max(9.0)
  ielts!: number;

  @ApiProperty({ minimum: 0, maximum: 10000, example: 1500 })
  @IsNumber()
  @Min(0)
  @Max(10000)
  budgetUsd!: number;

  @ApiProperty({ minLength: 1, maxLength: 100, example: 'Computer Science' })
  @IsString()
  @Length(1, 100)
  field!: string;
}
