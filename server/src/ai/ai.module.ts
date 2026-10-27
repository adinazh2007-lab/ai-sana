import { Module } from '@nestjs/common';
import { CountriesModule } from '../countries/countries.module';
import { UniversitiesModule } from '../universities/universities.module';
import { ScholarshipsModule } from '../scholarships/scholarships.module';
import { AppConfigService } from '../config/app-config.service';
import { LLM_PROVIDER, LlmProvider } from './llm-provider';
import { MockProvider } from './providers/mock.provider';
import { ClaudeProvider } from './providers/claude.provider';
import { OpenAiProvider } from './providers/openai.provider';
import { RagService } from './rag.service';

@Module({
  imports: [CountriesModule, UniversitiesModule, ScholarshipsModule],
  providers: [
    MockProvider,
    ClaudeProvider,
    OpenAiProvider,
    {
      provide: LLM_PROVIDER,
      inject: [AppConfigService, MockProvider, ClaudeProvider, OpenAiProvider],
      useFactory: (
        config: AppConfigService,
        mock: MockProvider,
        claude: ClaudeProvider,
        openai: OpenAiProvider,
      ): LlmProvider => {
        switch (config.llmProvider) {
          case 'claude':
            return claude;
          case 'openai':
            return openai;
          default:
            return mock;
        }
      },
    },
    RagService,
  ],
  exports: [LLM_PROVIDER, RagService],
})
export class AiModule {}
