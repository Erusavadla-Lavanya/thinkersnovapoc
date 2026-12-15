import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
import { AidlcOrchestratorService } from './aidlc-orchestrator.service';

@Controller('aidlc')
export class AidlcController {
  constructor(private readonly orchestrator: AidlcOrchestratorService) {}

  @Get('agents')
  listAgents() {
    return this.orchestrator.listAgents();
  }

  @Get('workflows')
  listWorkflows(@Req() req: any) {
    return this.orchestrator.listWorkflows(req.user?.role ?? 'employee');
  }

  @Post('workflows')
  createWorkflow(
    @Body() body: { title: string; requirement: string },
    @Req() req: any,
  ) {
    return this.orchestrator.createAndRunWorkflow(
      body.title,
      body.requirement,
      req.user?.email ?? 'developer',
      req.user?.role ?? 'employee',
    );
  }

  @Post('workflows/:id/approve')
  approveWorkflow(@Param('id') id: string, @Req() req: any) {
    return this.orchestrator.approveWorkflow(
      id,
      req.user?.email ?? 'developer',
      req.user?.role ?? 'employee',
    );
  }
}

