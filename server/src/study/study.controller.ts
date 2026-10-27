import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ChanceService } from './chance.service';
import { AdvisorService } from './advisor.service';
import { PlanService } from './plan.service';
import { CompareService } from './compare.service';
import { StudentProfile } from '../domain/student-profile';
import { PlanRequestDto } from './dto/plan-request.dto';
import { CompareRequestDto } from './dto/compare-request.dto';
import { anyDemo } from '../domain/demo-flagged';
import { Country } from '../domain/country';
import { PlanItem } from '../domain/plan-item';
import {
  AiSource,
  ChanceResult,
  RecommendationReason,
} from '../domain/recommendation';
import { CompareRow } from './compare.service';
import { CountriesService } from '../countries/countries.service';

class ChancesResponse {
  results!: ChanceResult[];
  isDemoData!: boolean;
}

class RecommendResponse {
  items!: RecommendationReason[];
  isDemoData!: boolean;
}

class PlanResponse {
  countrySlug!: string;
  items!: PlanItem[];
  source!: AiSource;
  generatedAt!: string;
  isDemoData!: boolean;
}

class CompareResponse {
  countries!: Country[];
  rows!: CompareRow[];
  aiSummary!: string;
  source!: AiSource;
  isDemoData!: boolean;
}

@ApiTags('study')
@Controller('study')
export class StudyController {
  constructor(
    private readonly chances: ChanceService,
    private readonly advisor: AdvisorService,
    private readonly plan: PlanService,
    private readonly compare: CompareService,
    private readonly countries: CountriesService,
  ) {}

  @Post('chances')
  @HttpCode(HttpStatus.OK)
  async studyChances(
    @Body() profile: StudentProfile,
  ): Promise<ChancesResponse> {
    const results = await this.chances.chancesForStudyCountries(profile);
    const involved = await this.countries.getMany(
      results.map((r) => r.countrySlug),
    );
    return { results, isDemoData: anyDemo(involved) };
  }

  @Post('recommend')
  @HttpCode(HttpStatus.OK)
  async studyRecommend(
    @Body() profile: StudentProfile,
  ): Promise<RecommendResponse> {
    const items = await this.advisor.recommendTop3(profile);
    const involved = await this.countries.getMany(
      items.map((i) => i.countrySlug),
    );
    return { items, isDemoData: anyDemo(involved) };
  }

  @Post('plan')
  @HttpCode(HttpStatus.OK)
  async studyPlan(@Body() body: PlanRequestDto): Promise<PlanResponse> {
    const profile = Object.assign(new StudentProfile(), {
      gpa: body.gpa,
      ielts: body.ielts,
      budgetUsd: body.budgetUsd,
      field: body.field,
    });
    const result = await this.plan.buildPlan(body.countrySlug, profile);
    return result;
  }

  @Post('compare')
  @HttpCode(HttpStatus.OK)
  async studyCompare(
    @Body() body: CompareRequestDto,
  ): Promise<CompareResponse> {
    const result = await this.compare.compare(body.countries);
    return { ...result, isDemoData: anyDemo(result.countries) };
  }
}
