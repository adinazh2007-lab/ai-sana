import * as argon2 from 'argon2';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import {
  UnauthorizedAppException,
  ValidationAppException,
} from '../common/exceptions/app.exception';

function build(prismaOverrides: {
  findUnique?: jest.Mock;
  create?: jest.Mock;
}) {
  const prisma = {
    user: {
      findUnique: prismaOverrides.findUnique ?? jest.fn(),
      create: prismaOverrides.create ?? jest.fn(),
    },
  } as unknown as PrismaService;
  const jwt = {
    sign: jest.fn().mockReturnValue('signed-token'),
  } as unknown as JwtService;
  return { service: new AuthService(prisma, jwt), prisma, jwt };
}

describe('AuthService', () => {
  it('register creates a user with a hashed password and returns a token', async () => {
    const findUnique = jest.fn().mockResolvedValue(null);
    const create = jest.fn().mockImplementation(({ data }) =>
      Promise.resolve({
        id: 'user-1',
        email: data.email,
        passwordHash: data.passwordHash,
      }),
    );
    const { service } = build({ findUnique, create });

    const result = await service.register({
      email: 'new@test.com',
      password: 'secret123',
      name: 'Алия',
    });

    expect(result).toEqual({ token: 'signed-token', email: 'new@test.com' });
    expect(create).toHaveBeenCalledTimes(1);
    const createdData = create.mock.calls[0][0].data;
    expect(createdData.name).toBe('Алия');
    expect(await argon2.verify(createdData.passwordHash, 'secret123')).toBe(
      true,
    );
  });

  it('register rejects a duplicate email', async () => {
    const findUnique = jest
      .fn()
      .mockResolvedValue({ id: 'existing', email: 'dup@test.com' });
    const { service } = build({ findUnique });

    await expect(
      service.register({ email: 'dup@test.com', password: 'secret123' }),
    ).rejects.toBeInstanceOf(ValidationAppException);
  });

  it('login rejects a wrong password', async () => {
    const passwordHash = await argon2.hash('correct-password');
    const findUnique = jest.fn().mockResolvedValue({
      id: 'user-1',
      email: 'user@test.com',
      passwordHash,
    });
    const { service } = build({ findUnique });

    await expect(
      service.login({ email: 'user@test.com', password: 'wrong-password' }),
    ).rejects.toBeInstanceOf(UnauthorizedAppException);
  });

  it('login rejects an unknown email', async () => {
    const findUnique = jest.fn().mockResolvedValue(null);
    const { service } = build({ findUnique });

    await expect(
      service.login({ email: 'nobody@test.com', password: 'whatever1' }),
    ).rejects.toBeInstanceOf(UnauthorizedAppException);
  });
});
