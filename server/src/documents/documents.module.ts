import { Module } from '@nestjs/common';
import { UniversitiesModule } from '../universities/universities.module';
import { ScholarshipsModule } from '../scholarships/scholarships.module';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';

@Module({
  imports: [UniversitiesModule, ScholarshipsModule],
  controllers: [DocumentsController],
  providers: [DocumentsService],
})
export class DocumentsModule {}
