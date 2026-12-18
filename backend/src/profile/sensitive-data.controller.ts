import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Roles } from '../auth/roles.decorator';
import { RevealDto, UploadDocumentDto } from './dto/profile.dto';
import { SensitiveDataService } from './sensitive-data.service';

/** "me" routes are for the employee; "employees/:id" routes for the admin of the same company. */
@Throttle({ default: { limit: 30, ttl: 60_000 } })
@Controller('profile')
export class SensitiveDataController {
  constructor(private readonly sensitive: SensitiveDataService) {}

  @Roles('employee')
  @Post('me/identity/reveal')
  revealMine(@Req() req: any, @Body() dto: RevealDto) {
    return this.sensitive.reveal(req.user, dto.field);
  }

  @Roles('employee')
  @Get('me/documents')
  listMine(@Req() req: any) {
    return this.sensitive.list(req.user);
  }

  @Roles('employee')
  @Post('me/documents')
  upload(@Req() req: any, @Body() dto: UploadDocumentDto) {
    return this.sensitive.upload(req.user, dto);
  }

  @Roles('employee')
  @Get('me/documents/:documentId')
  openMine(@Req() req: any, @Param('documentId', ParseUUIDPipe) documentId: string) {
    return this.sensitive.open(req.user, documentId);
  }

  @Roles('employee')
  @Delete('me/documents/:documentId')
  remove(@Req() req: any, @Param('documentId', ParseUUIDPipe) documentId: string) {
    return this.sensitive.remove(req.user, documentId);
  }

  @Roles('tenant_admin')
  @Post('employees/:id/identity/reveal')
  reveal(@Req() req: any, @Param('id', ParseUUIDPipe) id: string, @Body() dto: RevealDto) {
    return this.sensitive.reveal(req.user, dto.field, id);
  }

  @Roles('tenant_admin')
  @Get('employees/:id/documents')
  list(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.sensitive.list(req.user, id);
  }

  @Roles('tenant_admin')
  @Get('employees/:id/documents/:documentId')
  open(@Req() req: any, @Param('id', ParseUUIDPipe) id: string, @Param('documentId', ParseUUIDPipe) documentId: string) {
    return this.sensitive.open(req.user, documentId, id);
  }
}
