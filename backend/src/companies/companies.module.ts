import { Module } from '@nestjs/common';
import { CompaniesController } from './companies.controller';
import { CompaniesService } from './companies.service';
import { WorkplaceController } from './workplace.controller';
import { WorkplaceService } from './workplace.service';

@Module({
  controllers: [CompaniesController, WorkplaceController],
  providers: [CompaniesService, WorkplaceService],
  exports: [CompaniesService],
})
export class CompaniesModule {}
