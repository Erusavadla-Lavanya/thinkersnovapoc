export type AidlcAgentRole =
  | 'requirement_analysis'
  | 'architecture'
  | 'database'
  | 'frontend_dev'
  | 'backend_dev'
  | 'qa'
  | 'security'
  | 'code_review'
  | 'devops'
  | 'documentation';

export type AidlcTaskStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'
  | 'awaiting_approval'
  | 'approved'
  | 'rejected';

export interface AidlcAgentStep {
  agent: AidlcAgentRole;
  status: AidlcTaskStatus;
  output?: string;
  startedAt?: string;
  completedAt?: string;
  error?: string;
}

export interface AidlcWorkflow {
  id: string;
  title: string;
  requirement: string;
  requestedBy: string;
  status: AidlcTaskStatus;
  steps: AidlcAgentStep[];
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

