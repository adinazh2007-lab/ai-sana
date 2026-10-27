import { ApiProperty } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, IsString } from 'class-validator';

export class CompareRequestDto {
  @ApiProperty({ type: [String], example: ['germany', 'south-korea'] })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  countries!: string[];
}
