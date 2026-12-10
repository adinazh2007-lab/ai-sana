import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DocumentsService, ChecklistResult } from './documents.service';
import { ChecklistQueryDto } from './dto/checklist-query.dto';

@ApiTags('documents')
@Controller('documents')
export class DocumentsController {
  constructor(private readonly documents: DocumentsService) {}

  @Get('checklist')
  checklist(@Query() query: ChecklistQueryDto): Promise<ChecklistResult> {
    return this.documents.checklist(query);
  }
}
