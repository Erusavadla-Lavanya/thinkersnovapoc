import { ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiService } from '../ai/ai.service';
import { AidlcOrchestratorService } from './aidlc-orchestrator.service';
import { InMemoryAidlcRepository } from './aidlc.repository';

describe('AidlcOrchestratorService', () => {
  const mockConfig = { get: jest.fn(() => '') } as unknown as ConfigService;
  let orchestrator: AidlcOrchestratorService;

  beforeEach(() => {
    orchestrator = new AidlcOrchestratorService(new AiService(mockConfig), new InMemoryAidlcRepository());
  });

  it('lists all 10 specialized AIDLC agents', () => {
    expect(orchestrator.listAgents()).toHaveLength(10);
  });

  it('blocks non-super_admin users from running AIDLC workflows', async () => {
    await expect(
      orchestrator.createAndRunWorkflow('Test', 'Add feature', 'emp@acme.com', 'employee'),
    ).rejects.toThrow(ForbiddenException);
  });

  it('runs all 10 agents and pauses at awaiting_approval until human approval', async () => {
    const wf = await orchestrator.createAndRunWorkflow(
      'Leave Carryover',
      'Allow 5 days of annual leave carryover',
      'super@admin.com',
      'super_admin',
    );

    expect(wf.status).toBe('awaiting_approval');
    expect(wf.steps).toHaveLength(10);
    expect(wf.steps.every((s) => s.status === 'completed')).toBe(true);

    const approved = await orchestrator.approveWorkflow(wf.id, 'super@admin.com', 'super_admin');
    expect(approved.status).toBe('approved');
    expect(approved.approvedBy).toBe('super@admin.com');
  });

  it('refuses to approve a workflow twice', async () => {
    const wf = await orchestrator.createAndRunWorkflow('X', 'Do Y', 'super@admin.com', 'super_admin');
    await orchestrator.approveWorkflow(wf.id, 'super@admin.com', 'super_admin');
    await expect(orchestrator.approveWorkflow(wf.id, 'super@admin.com', 'super_admin')).rejects.toThrow();
  });
});
