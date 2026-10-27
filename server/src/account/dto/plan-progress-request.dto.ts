import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsUUID } from 'class-validator';

export class PlanProgressRequestDto {
  @ApiProperty()
  @IsUUID()
  planItemId!: string;

  @ApiProperty()
  @IsBoolean()
  done!: boolean;
}
