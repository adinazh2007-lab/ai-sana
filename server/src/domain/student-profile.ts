import { IsNumber, IsString, Length, Max, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Повторяет server-rust-legacy/src/domain/student_profile.rs.
 * Используется и как доменный объект, и как тело запроса (как в Rust-версии).
 */
export class StudentProfile {
  @ApiProperty({ minimum: 0, maximum: 4, example: 3.6 })
  @IsNumber()
  @Min(0.0)
  @Max(4.0)
  gpa!: number;

  @ApiProperty({ minimum: 0, maximum: 9, example: 6.5 })
  @IsNumber()
  @Min(0.0)
  @Max(9.0)
  ielts!: number;

  @ApiProperty({ minimum: 0, maximum: 10000, example: 1500 })
  @IsNumber()
  @Min(0)
  @Max(10000)
  budgetUsd!: number;

  @ApiProperty({ minLength: 1, maxLength: 100, example: 'Computer Science' })
  @IsString()
  @Length(1, 100)
  field!: string;

  /** Нормализованный GPA 0-1 (не используется ChanceService, сохранён для паритета). */
  gpaNormalized(): number {
    return Math.min(Math.max(this.gpa / 4.0, 0), 1);
  }

  /** Нормализованный IELTS 0-1 (не используется ChanceService, сохранён для паритета). */
  ieltsNormalized(): number {
    return Math.min(Math.max(this.ielts / 9.0, 0), 1);
  }
}
