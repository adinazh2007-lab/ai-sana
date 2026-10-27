import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BudgetService } from './budget.service';
import { BudgetInputDto } from './dto/budget-input.dto';
import { BudgetResult } from './budget-breakdown-line';

@ApiTags('budget')
@Controller('budget')
export class BudgetController {
  constructor(private readonly budget: BudgetService) {}

  @Post('calc')
  @HttpCode(HttpStatus.OK)
  calc(@Body() input: BudgetInputDto): BudgetResult {
    return this.budget.calc(input);
  }
}
