import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { ChecklistsService } from './checklists.service';
import { UpdateProgressDto } from './dto/update-progress.dto';

@ApiTags('checklists')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('checklists')
export class ChecklistsController {
  constructor(private readonly checklists: ChecklistsService) {}

  @Get(':type/:countrySlug/progress')
  getProgress(
    @CurrentUser() user: AuthenticatedUser,
    @Param('type') type: string,
    @Param('countrySlug') countrySlug: string,
  ): Promise<string[]> {
    return this.checklists.getProgress(user.userId, type, countrySlug);
  }

  @Put(':type/:countrySlug/progress')
  @HttpCode(HttpStatus.NO_CONTENT)
  async updateProgress(
    @CurrentUser() user: AuthenticatedUser,
    @Param('type') type: string,
    @Param('countrySlug') countrySlug: string,
    @Body() dto: UpdateProgressDto,
  ): Promise<void> {
    await this.checklists.setProgress(
      user.userId,
      type,
      countrySlug,
      dto.itemKey,
      dto.done,
    );
  }
}
