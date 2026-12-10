import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { AccountService } from './account.service';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateMeDto } from './dto/update-me.dto';
import { NotFoundAppException } from '../common/exceptions/app.exception';

function build(userOverrides: Partial<Record<string, unknown>> = {}) {
  const baseUser = {
    id: 'user-1',
    email: 'user@test.com',
    passwordHash: 'hash',
    name: null,
    gpa: null,
    ielts: null,
    monthlyBudget: null,
    targetField: null,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    ...userOverrides,
  };
  const prisma = {
    user: {
      findUnique: jest.fn().mockResolvedValue(baseUser),
      update: jest
        .fn()
        .mockImplementation(({ data }) =>
          Promise.resolve({ ...baseUser, ...data }),
        ),
    },
  } as unknown as PrismaService;
  return { service: new AccountService(prisma), prisma, baseUser };
}

describe('AccountService profile', () => {
  it('getProfile never exposes the password hash', async () => {
    const { service } = build();
    const profile = await service.getProfile('user-1');
    expect(profile).not.toHaveProperty('passwordHash');
    expect(profile.email).toBe('user@test.com');
  });

  it('getProfile throws not_found for a missing user', async () => {
    const prisma = {
      user: { findUnique: jest.fn().mockResolvedValue(null) },
    } as unknown as PrismaService;
    const service = new AccountService(prisma);
    await expect(service.getProfile('missing')).rejects.toBeInstanceOf(
      NotFoundAppException,
    );
  });

  it('updateProfile applies the patch and returns the updated profile', async () => {
    const { service } = build();
    const dto: UpdateMeDto = {
      name: 'Алия',
      gpa: 3.8,
      ielts: 7,
      monthlyBudget: 700,
      targetField: 'IT и инженерия',
    };
    const profile = await service.updateProfile('user-1', dto);
    expect(profile).toMatchObject(dto);
  });
});

describe('UpdateMeDto validation', () => {
  it('accepts a valid partial update', async () => {
    const dto = plainToInstance(UpdateMeDto, { gpa: 3.6, ielts: 6.5 });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('rejects an out-of-range GPA', async () => {
    const dto = plainToInstance(UpdateMeDto, { gpa: 4.5 });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'gpa')).toBe(true);
  });

  it('rejects an out-of-range IELTS', async () => {
    const dto = plainToInstance(UpdateMeDto, { ielts: 9.5 });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'ielts')).toBe(true);
  });

  it('rejects a negative budget', async () => {
    const dto = plainToInstance(UpdateMeDto, { monthlyBudget: -10 });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'monthlyBudget')).toBe(true);
  });
});
