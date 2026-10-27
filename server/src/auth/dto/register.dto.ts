import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, MinLength } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'student@example.com' })
  @IsEmail({}, { message: 'некорректный email' })
  email!: string;

  @ApiProperty({ minLength: 6, example: 'secret123' })
  @MinLength(6, { message: 'пароль должен быть не короче 6 символов' })
  password!: string;
}
