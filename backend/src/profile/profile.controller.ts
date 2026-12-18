import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Req } from '@nestjs/common';
import { Roles } from '../auth/roles.decorator';
import { UpdateEmployeeProfileDto, UpdateMyProfileDto } from './dto/profile.dto';
import { ProfileService } from './profile.service';

@Controller('profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Roles('super_admin', 'tenant_admin', 'employee')
  @Get('me')
  getMine(@Req() req: any) {
    return this.profileService.getMine(req.user);
  }

  @Roles('super_admin', 'tenant_admin', 'employee')
  @Patch('me')
  updateMine(@Req() req: any, @Body() dto: UpdateMyProfileDto) {
    return this.profileService.updateMine(req.user, dto);
  }

  // A company admin only finds employees of their own company; a super admin finds all, without identity data.
  @Roles('tenant_admin', 'super_admin')
  @Get('employees/:id')
  getEmployee(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.profileService.getEmployee(id, req.user);
  }

  @Roles('tenant_admin', 'super_admin')
  @Patch('employees/:id')
  updateEmployee(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateEmployeeProfileDto, @Req() req: any) {
    return this.profileService.updateEmployee(id, dto, req.user);
  }
}
