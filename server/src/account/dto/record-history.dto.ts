import { ApiProperty } from '@nestjs/swagger';
import { IsDefined, IsString, MinLength } from 'class-validator';

export class RecordHistoryDto {
  @ApiProperty({ example: 'study_recommend' })
  @IsString()
  @MinLength(1)
  queryType!: string;

  @ApiProperty({ description: 'Произвольный JSON', example: { gpa: 3.6 } })
  @IsDefined()
  queryPayload!: unknown;
}
