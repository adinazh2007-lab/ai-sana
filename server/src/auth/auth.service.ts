import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import {
  UnauthorizedAppException,
  ValidationAppException,
} from '../common/exceptions/app.exception';

export interface AuthResponse {
  token: string;
  email: string;
}

/** Повторяет server-rust-legacy/src/services/auth_service.rs. */
@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponse> {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ValidationAppException(
        'пользователь с таким email уже существует',
      );
    }

    const passwordHash = await argon2.hash(dto.password);
    const user = await this.prisma.user.create({
      data: { email: dto.email, passwordHash, name: dto.name },
    });

    return { token: this.issueToken(user.id, user.email), email: user.email };
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user) {
      throw new UnauthorizedAppException();
    }

    const valid = await argon2.verify(user.passwordHash, dto.password);
    if (!valid) {
      throw new UnauthorizedAppException();
    }

    return { token: this.issueToken(user.id, user.email), email: user.email };
  }

  private issueToken(userId: string, email: string): string {
    return this.jwt.sign({ sub: userId, email });
  }
}
