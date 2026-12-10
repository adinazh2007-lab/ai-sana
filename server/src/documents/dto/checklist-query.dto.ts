import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class ChecklistQueryDto {
  @ApiProperty({ example: 'germany' })
  @IsString()
  country!: string;

  @ApiPropertyOptional({ minimum: 0, maximum: 9, example: 6.5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(9)
  ielts?: number;

  @ApiPropertyOptional({ example: 'IT и инженерия' })
  @IsOptional()
  @IsString()
  targetField?: string;
}
