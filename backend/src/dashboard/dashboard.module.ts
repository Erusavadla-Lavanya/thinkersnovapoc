import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { OrganizationService } from './organization.service';

@Module({
  controllers: [DashboardController],
  providers: [DashboardService, OrganizationService],
})
export class DashboardModule {}
