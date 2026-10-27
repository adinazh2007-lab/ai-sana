import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'student@example.com' })
  @IsEmail({}, { message: 'некорректный email' })
  email!: string;

  @ApiProperty()
  @MinLength(1, { message: 'пароль обязателен' })
  password!: string;
}
