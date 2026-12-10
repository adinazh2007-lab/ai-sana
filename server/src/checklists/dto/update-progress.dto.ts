import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsString, MinLength } from 'class-validator';

export class UpdateProgressDto {
  @ApiProperty({ example: 'passport' })
  @IsString()
  @MinLength(1)
  itemKey!: string;

  @ApiProperty({ example: true })
  @IsBoolean()
  done!: boolean;
}
