import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import {
  AccountService,
  ProfileDto,
  SavedItemDto,
  SearchHistoryEntryDto,
} from './account.service';
import { SaveRequestDto } from './dto/save-request.dto';
import { RecordHistoryDto } from './dto/record-history.dto';
import { PlanProgressRequestDto } from './dto/plan-progress-request.dto';
import { RemoveSavedQueryDto } from './dto/remove-saved-query.dto';
import { UpdateMeDto } from './dto/update-me.dto';

@ApiTags('account')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class AccountController {
  constructor(private readonly account: AccountService) {}

  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser): Promise<ProfileDto> {
    return this.account.getProfile(user.userId);
  }

  @Patch('me')
  updateMe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateMeDto,
  ): Promise<ProfileDto> {
    return this.account.updateProfile(user.userId, dto);
  }

  @Get('saved')
  listSaved(@CurrentUser() user: AuthenticatedUser): Promise<SavedItemDto[]> {
    return this.account.listSaved(user.userId);
  }

  @Post('saved')
  @HttpCode(HttpStatus.CREATED)
  addSaved(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SaveRequestDto,
  ): Promise<SavedItemDto> {
    return this.account.addSaved(user.userId, dto);
  }

  @Delete('saved')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeSaved(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: RemoveSavedQueryDto,
  ): Promise<void> {
    await this.account.removeSaved(user.userId, query.itemType, query.itemRef);
  }

  @Get('history')
  listHistory(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<SearchHistoryEntryDto[]> {
    return this.account.listHistory(user.userId);
  }

  @Post('history')
  @HttpCode(HttpStatus.CREATED)
  async recordHistory(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RecordHistoryDto,
  ): Promise<void> {
    await this.account.recordHistory(user.userId, dto);
  }

  @Get('plan/progress')
  listPlanProgress(@CurrentUser() user: AuthenticatedUser): Promise<string[]> {
    return this.account.listDonePlanItems(user.userId);
  }

  @Post('plan/progress')
  @HttpCode(HttpStatus.NO_CONTENT)
  async updatePlanProgress(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PlanProgressRequestDto,
  ): Promise<void> {
    await this.account.updatePlanProgress(
      user.userId,
      dto.planItemId,
      dto.done,
    );
  }
}
