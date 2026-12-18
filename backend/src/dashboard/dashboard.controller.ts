import { Controller, Get, Req } from '@nestjs/common';
import { Roles } from '../auth/roles.decorator';
import { DashboardService } from './dashboard.service';
import { OrganizationService } from './organization.service';

@Controller('dashboard')
export class DashboardController {
  constructor(
    private readonly dashboard: DashboardService,
    private readonly organization: OrganizationService,
  ) {}

  /** Always the signed-in employee: there is no id to pass in. */
  @Roles('employee')
  @Get('employee')
  employeeOverview(@Req() req: any) {
    return this.dashboard.employeeOverview(req.user);
  }

  /** The admin's own company; every company for a super admin. */
  @Roles('tenant_admin', 'super_admin')
  @Get('organization')
  organizationOverview(@Req() req: any) {
    return this.organization.overview(req.user);
  }

  @Roles('tenant_admin', 'super_admin')
  @Get('people')
  people() {
    return this.organization.people();
  }
}
