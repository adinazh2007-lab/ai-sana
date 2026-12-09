import { Module } from '@nestjs/common';
import { CountriesModule } from '../countries/countries.module';
import { UniversitiesModule } from '../universities/universities.module';
import { ScholarshipsModule } from '../scholarships/scholarships.module';
import { AttractionsModule } from '../attractions/attractions.module';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { ChatResponderService } from './chat-responder.service';

@Module({
  imports: [
    CountriesModule,
    UniversitiesModule,
    ScholarshipsModule,
    AttractionsModule,
  ],
  controllers: [ChatController],
  providers: [ChatService, ChatResponderService],
})
export class ChatModule {}
