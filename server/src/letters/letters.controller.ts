import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { LettersService } from './letters.service';
import { LetterCheckResult } from './letter-checker';
import { CheckLetterDto } from './dto/check-letter.dto';
import { SkeletonLetterDto } from './dto/skeleton-letter.dto';
import {
  CreateLetterDraftDto,
  UpdateLetterDraftDto,
} from './dto/letter-draft.dto';
import { LetterDraft } from '../domain/letter-draft';

@ApiTags('letters')
@Controller('letters')
export class LettersController {
  constructor(private readonly letters: LettersService) {}

  @Post('check')
  @HttpCode(HttpStatus.OK)
  check(@Body() dto: CheckLetterDto): LetterCheckResult {
    return this.letters.check(dto);
  }

  @Post('skeleton')
  @HttpCode(HttpStatus.OK)
  skeleton(@Body() dto: SkeletonLetterDto): { text: string } {
    return this.letters.skeleton(dto);
  }

  @Get()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  list(@CurrentUser() user: AuthenticatedUser): Promise<LetterDraft[]> {
    return this.letters.list(user.userId);
  }

  @Get(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  get(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<LetterDraft> {
    return this.letters.get(user.userId, id);
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateLetterDraftDto,
  ): Promise<LetterDraft> {
    return this.letters.create(user.userId, dto);
  }

  @Put(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateLetterDraftDto,
  ): Promise<LetterDraft> {
    return this.letters.update(user.userId, id, dto);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<void> {
    await this.letters.remove(user.userId, id);
  }
}
