import { ApiProperty } from '@nestjs/swagger';
import {
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';

export class UpdateMeDto {
  @ApiProperty({
    required: false,
    minLength: 1,
    maxLength: 100,
    example: 'Алия',
  })
  @IsOptional()
  @IsString()
  @Length(1, 100, { message: 'имя должно быть от 1 до 100 символов' })
  name?: string;

  @ApiProperty({ required: false, minimum: 0, maximum: 4, example: 3.6 })
  @IsOptional()
  @IsNumber({}, { message: 'GPA должен быть числом' })
  @Min(0, { message: 'GPA не может быть меньше 0' })
  @Max(4, { message: 'GPA не может быть больше 4' })
  gpa?: number;

  @ApiProperty({ required: false, minimum: 0, maximum: 9, example: 6.5 })
  @IsOptional()
  @IsNumber({}, { message: 'IELTS должен быть числом' })
  @Min(0, { message: 'IELTS не может быть меньше 0' })
  @Max(9, { message: 'IELTS не может быть больше 9' })
  ielts?: number;

  @ApiProperty({ required: false, minimum: 0, example: 600 })
  @IsOptional()
  @IsNumber({}, { message: 'бюджет должен быть числом' })
  @Min(0, { message: 'бюджет не может быть отрицательным' })
  monthlyBudget?: number;

  @ApiProperty({
    required: false,
    minLength: 1,
    maxLength: 100,
    example: 'IT и инженерия',
  })
  @IsOptional()
  @IsString()
  @Length(1, 100, { message: 'направление должно быть от 1 до 100 символов' })
  targetField?: string;
}
