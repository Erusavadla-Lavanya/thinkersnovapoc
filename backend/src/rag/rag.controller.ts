import { Body, Controller, Delete, Get, Param, Post, Req } from '@nestjs/common';
import { DocumentManagementService } from './document-management/document-management.service';
import { QueryEngineService } from './query-engine/query-engine.service';
import { DocumentCategory } from './rag.types';
import { Roles } from '../auth/roles.decorator';
import { Throttle } from '@nestjs/throttler';

const VALID_ROLES = ['super_admin', 'tenant_admin', 'employee'];

@Controller('rag')
export class RagController {
  constructor(
    private readonly documentManagement: DocumentManagementService,
    private readonly queryEngine: QueryEngineService,
  ) {}

  @Roles('tenant_admin', 'super_admin')
  @Post('documents')
  async uploadDocument(
    @Body()
    body: {
      title: string;
      category: DocumentCategory;
      content: string;
      allowedRoles?: string[];
    },
    @Req() req: any,
  ) {
    const tenantId = req.user?.tenantId ?? null;
    const uploadedBy = req.user?.email ?? 'system';
    return this.documentManagement.createAndIndex({
      tenantId,
      title: body.title,
      category: body.category,
      content: body.content,
      allowedRoles: body.allowedRoles?.filter((r) => VALID_ROLES.includes(r)),
      uploadedBy,
    });
  }

  @Get('documents')
  listDocuments(@Req() req: any) {
    const tenantId = req.user?.tenantId ?? null;
    const role = req.user?.role ?? 'employee';
    return this.documentManagement.listByTenant(tenantId, role);
  }

  @Roles('tenant_admin', 'super_admin')
  @Post('documents/:id/reindex')
  reindexDocument(@Param('id') id: string, @Req() req: any) {
    const tenantId = req.user?.tenantId ?? null;
    return this.documentManagement.reindex(id, tenantId);
  }

  @Roles('tenant_admin', 'super_admin')
  @Post('documents/:id/archive')
  archiveDocument(@Param('id') id: string, @Req() req: any) {
    const tenantId = req.user?.tenantId ?? null;
    return this.documentManagement.archive(id, tenantId);
  }

  @Roles('tenant_admin', 'super_admin')
  @Delete('documents/:id')
  async deleteDocument(@Param('id') id: string, @Req() req: any) {
    const tenantId = req.user?.tenantId ?? null;
    await this.documentManagement.delete(id, tenantId);
    return { deleted: true };
  }

  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('query')
  queryKnowledgeBase(@Body() body: { question: string }, @Req() req: any) {
    const tenantId = req.user?.tenantId ?? null;
    const role = req.user?.role ?? 'employee';
    return this.queryEngine.query(body.question, tenantId, role);
  }
}

