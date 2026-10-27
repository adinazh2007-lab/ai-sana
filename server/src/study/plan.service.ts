import { Inject, Injectable } from '@nestjs/common';
import { CountriesService } from '../countries/countries.service';
import { RagService } from '../ai/rag.service';
import { LLM_PROVIDER, LlmProvider } from '../ai/llm-provider';
import { completeJson } from '../ai/complete-json';
import { planPrompt } from '../ai/prompts';
import { StudentProfile } from '../domain/student-profile';
import { PlanItem } from '../domain/plan-item';
import { AiSource } from '../domain/recommendation';

interface PlanLlmItem {
  stage: string;
  title: string;
  description: string;
  monthFrom: number;
  monthTo: number;
}

interface PlanLlmResponse {
  items: PlanLlmItem[];
}

export interface PlanResult {
  countrySlug: string;
  items: PlanItem[];
  source: AiSource;
  generatedAt: string;
  isDemoData: boolean;
}

function templatePlan(): PlanLlmItem[] {
  return [
    {
      stage: 'Язык',
      title: 'Подготовка к языковому экзамену',
      description:
        'Регулярные занятия и пробные тесты, чтобы выйти на нужный балл IELTS/TOEFL.',
      monthFrom: 1,
      monthTo: 3,
    },
    {
      stage: 'Документы',
      title: 'Сбор документов',
      description:
        'Аттестаты, переводы, мотивационное письмо и рекомендательные письма.',
      monthFrom: 2,
      monthTo: 4,
    },
    {
      stage: 'Экзамены',
      title: 'Сдача языкового экзамена и вступительных тестов',
      description:
        'Запланировать и сдать все требуемые университетом экзамены.',
      monthFrom: 3,
      monthTo: 5,
    },
    {
      stage: 'Подача',
      title: 'Подача заявок в университеты',
      description: 'Подать документы в выбранные университеты до их дедлайнов.',
      monthFrom: 5,
      monthTo: 7,
    },
    {
      stage: 'Финансы',
      title: 'Подтверждение финансирования',
      description:
        'Подать заявки на стипендии и подготовить подтверждение платёжеспособности.',
      monthFrom: 5,
      monthTo: 8,
    },
    {
      stage: 'Виза',
      title: 'Оформить студенческую визу',
      description:
        'После получения приглашения подать документы на визу в посольство.',
      monthFrom: 8,
      monthTo: 10,
    },
    {
      stage: 'Переезд',
      title: 'Подготовка к переезду',
      description:
        'Жильё, билеты, страховка и финальные формальности перед отъездом.',
      monthFrom: 10,
      monthTo: 12,
    },
  ];
}

/** Повторяет server-rust-legacy/src/services/plan_service.rs. */
@Injectable()
export class PlanService {
  constructor(
    private readonly countries: CountriesService,
    private readonly rag: RagService,
    @Inject(LLM_PROVIDER) private readonly provider: LlmProvider,
  ) {}

  async buildPlan(
    countrySlug: string,
    profile: StudentProfile,
  ): Promise<PlanResult> {
    const country = await this.countries.getBySlug(countrySlug);

    const fallback: PlanLlmResponse = { items: templatePlan() };
    const rag = await this.rag.factsForStudyCountries([countrySlug]);
    const prompt = planPrompt(profile, country, rag.text);
    const [parsed, source] = await completeJson<PlanLlmResponse>(
      this.provider,
      prompt.system,
      prompt.user,
      fallback,
    );

    const items = parsed.items.map((item) =>
      PlanItem.create(
        item.stage,
        item.title,
        item.description,
        item.monthFrom,
        item.monthTo,
      ),
    );

    return {
      countrySlug,
      items,
      source,
      generatedAt: new Date().toISOString(),
      isDemoData: country.isDemoData,
    };
  }
}
