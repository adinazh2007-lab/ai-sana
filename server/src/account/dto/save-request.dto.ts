import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class SaveRequestDto {
  @ApiProperty({ example: 'country' })
  @IsString()
  @MinLength(1)
  itemType!: string;

  @ApiProperty({ example: 'germany' })
  @IsString()
  @MinLength(1)
  itemRef!: string;
}
