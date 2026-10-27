import { Module } from '@nestjs/common';
import { AttractionsService } from './attractions.service';

@Module({
  providers: [AttractionsService],
  exports: [AttractionsService],
})
export class AttractionsModule {}
