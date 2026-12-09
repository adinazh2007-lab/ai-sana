import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'student@example.com' })
  @IsEmail({}, { message: 'некорректный email' })
  email!: string;

  @ApiProperty({ minLength: 8, example: 'secret123' })
  @MinLength(8, { message: 'пароль должен быть не короче 8 символов' })
  password!: string;

  @ApiProperty({ required: false, example: 'Алия' })
  @IsOptional()
  @IsString()
  name?: string;
}
