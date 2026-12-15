import { BadRequestException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { AiService } from '../ai/ai.service';
import { AidlcAgentRole, AidlcAgentStep, AidlcWorkflow } from './aidlc.types';
import { AIDLC_REPOSITORY, AidlcRepository } from './aidlc.repository';

const PIPELINE_ORDER: AidlcAgentRole[] = [
  'requirement_analysis',
  'architecture',
  'database',
  'frontend_dev',
  'backend_dev',
  'qa',
  'security',
  'code_review',
  'devops',
  'documentation',
];

@Injectable()
export class AidlcOrchestratorService {
  constructor(
    private readonly ai: AiService,
    @Inject(AIDLC_REPOSITORY) private readonly repo: AidlcRepository,
  ) {}

  listAgents(): Array<{ role: AidlcAgentRole; description: string }> {
    return [
      { role: 'requirement_analysis', description: 'Converts requirements into user stories, acceptance criteria, and tasks' },
      { role: 'architecture', description: 'Designs frontend/backend modules, APIs, and dependencies' },
      { role: 'database', description: 'Reviews Prisma schema, indexes, and tenant relationships' },
      { role: 'frontend_dev', description: 'Plans/generates React + Tailwind MFE components' },
      { role: 'backend_dev', description: 'Plans/generates NestJS modules, DTOs, and services' },
      { role: 'qa', description: 'Generates unit, integration, and regression test plans' },
      { role: 'security', description: 'Audits RBAC, tenant isolation, and prompt-injection risks' },
      { role: 'code_review', description: 'Checks TypeScript standards, duplication, and maintainability' },
      { role: 'devops', description: 'Validates Docker, Terraform, and CI/CD (requires human approval)' },
      { role: 'documentation', description: 'Updates architecture, API, and module documentation' },
    ];
  }

  async createAndRunWorkflow(
    title: string,
    requirement: string,
    requestedBy: string,
    userRole: string,
  ): Promise<AidlcWorkflow> {
    if (userRole !== 'super_admin') {
      throw new ForbiddenException('AIDLC development agents are restricted to authorized platform developers.');
    }

    const now = new Date().toISOString();
    const steps: AidlcAgentStep[] = PIPELINE_ORDER.map((agent) => ({
      agent,
      status: 'pending',
    }));

    const workflow: AidlcWorkflow = {
      id: randomUUID(),
      title: (title || '').trim(),
      requirement: this.ai.sanitizePromptInput(requirement || ''),
      requestedBy,
      status: 'running',
      steps,
      createdAt: now,
      updatedAt: now,
    };

    if (!workflow.title || !workflow.requirement) {
      throw new BadRequestException('title and requirement are required');
    }
    await this.repo.save(workflow);

    for (const step of workflow.steps) {
      step.status = 'running';
      step.startedAt = new Date().toISOString();
      try {
        const res = await this.ai.generateChatCompletion([
          {
            role: 'system',
            content: `You are the ${step.agent} AIDLC agent for the enterprise-main HRMS. Provide concise, actionable output.`,
          },
          {
            role: 'user',
            content: `Requirement: ${workflow.requirement}`,
          },
        ]);
        step.output = res.content;
        step.status = 'completed';
        step.completedAt = new Date().toISOString();
      } catch (err: any) {
        step.status = 'failed';
        step.error = err?.message || 'Agent execution failed';
        step.completedAt = new Date().toISOString();
        workflow.status = 'failed';
        workflow.updatedAt = new Date().toISOString();
        await this.repo.save(workflow);
        return workflow;
      }
    }

    workflow.status = 'awaiting_approval';
    workflow.updatedAt = new Date().toISOString();
    await this.repo.save(workflow);
    return workflow;
  }

  async listWorkflows(userRole: string): Promise<AidlcWorkflow[]> {
    if (userRole !== 'super_admin') {
      throw new ForbiddenException('AIDLC workflows are restricted to authorized platform developers.');
    }
    return this.repo.list();
  }

  async approveWorkflow(id: string, approvedBy: string, userRole: string): Promise<AidlcWorkflow> {
    if (userRole !== 'super_admin') {
      throw new ForbiddenException('Only authorized platform developers can approve deployments.');
    }
    const wf = await this.repo.get(id);
    if (!wf) {
      throw new NotFoundException('AIDLC workflow not found');
    }
    if (wf.status !== 'awaiting_approval') {
      throw new BadRequestException(`Workflow cannot be approved from status "${wf.status}"`);
    }
    wf.status = 'approved';
    wf.approvedBy = approvedBy;
    wf.approvedAt = new Date().toISOString();
    wf.updatedAt = wf.approvedAt;
    await this.repo.save(wf);
    return wf;
  }
}

