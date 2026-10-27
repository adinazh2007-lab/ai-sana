import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class RemoveSavedQueryDto {
  @ApiProperty({ example: 'country' })
  @IsString()
  @MinLength(1)
  itemType!: string;

  @ApiProperty({ example: 'germany' })
  @IsString()
  @MinLength(1)
  itemRef!: string;
}
