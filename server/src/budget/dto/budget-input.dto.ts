import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';

export class BudgetInputDto {
  @ApiProperty({ minimum: 0, maximum: 100000, example: 400 })
  @IsInt()
  @Min(0)
  @Max(100000)
  rent!: number;

  @ApiProperty({ minimum: 0, maximum: 100000, example: 200 })
  @IsInt()
  @Min(0)
  @Max(100000)
  food!: number;

  @ApiProperty({ minimum: 0, maximum: 100000, example: 50 })
  @IsInt()
  @Min(0)
  @Max(100000)
  transport!: number;

  @ApiProperty({ minimum: 0, maximum: 1000000, example: 1200 })
  @IsInt()
  @Min(0)
  @Max(1000000)
  tuition!: number;

  @ApiProperty({ minimum: 0, maximum: 100000, example: 50 })
  @IsInt()
  @Min(0)
  @Max(100000)
  other!: number;
}
