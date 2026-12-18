import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Req } from '@nestjs/common';
import { Roles } from '../auth/roles.decorator';
import { CreateAnnouncementDto, UpdatePolicyDto } from './dto/workplace.dto';
import { WorkplaceService } from './workplace.service';

@Controller('company')
export class WorkplaceController {
  constructor(private readonly workplace: WorkplaceService) {}

  @Roles('tenant_admin')
  @Get('policy')
  getPolicy() {
    return this.workplace.getPolicy();
  }

  @Roles('tenant_admin')
  @Patch('policy')
  updatePolicy(@Body() dto: UpdatePolicyDto) {
    return this.workplace.updatePolicy(dto);
  }

  @Roles('tenant_admin', 'super_admin')
  @Post('announcements')
  createAnnouncement(@Body() dto: CreateAnnouncementDto, @Req() req: any) {
    return this.workplace.createAnnouncement(dto, req.user.email);
  }

  @Roles('tenant_admin', 'super_admin')
  @Delete('announcements/:id')
  deleteAnnouncement(@Param('id', ParseUUIDPipe) id: string) {
    return this.workplace.deleteAnnouncement(id);
  }
}
