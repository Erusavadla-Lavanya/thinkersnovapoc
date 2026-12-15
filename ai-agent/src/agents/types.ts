import type { Area } from '../context/context-engine';
import type { CommandResult } from '../safety/command-runner';
import type { FileChange } from '../edits/file-editor';

export type TaskType = 'feature' | 'bug' | 'review' | 'explain';
export type EditingAgentKind = 'backend' | 'frontend' | 'database';
export type FinalStatus = 'COMPLETED' | 'COMPLETED WITH WARNINGS' | 'PARTIALLY COMPLETED' | 'BLOCKED' | 'FAILED';

export interface Analysis {
  summary: string;
  areas: Area[];
  modules: string[];
  risk: 'low' | 'medium' | 'high';
  source: 'model' | 'heuristic';
}

export interface PlanTask {
  agent: EditingAgentKind;
  description: string;
  files: string[];
}

export interface Plan {
  tasks: PlanTask[];
  expectedOutcomes: string[];
  migrationName?: string;
  rootCause?: string; // bug tasks
  missingEvidence?: string; // bug tasks the model could not diagnose
  needsApproval: boolean;
  approvalReasons: string[];
}

export interface ReviewIssue {
  severity: 'critical' | 'warning' | 'info';
  rule: string;
  file: string;
  message: string;
  agent: EditingAgentKind | 'none';
  resolved?: boolean;
}

export interface TaskRecord {
  taskId: string;
  title: string;
  request: string;
  type: TaskType;
  startedAt: string;
  finishedAt?: string;
  model: string;
  analysis?: Analysis;
  plan?: Plan;
  contextFiles: string[];
  changes: FileChange[];
  databaseChanges: string[];
  apiChanges: string[];
  implementationNotes: string[];
  agentErrors: string[];
  commands: CommandResult[]; // every command run, in order
  finalChecks: CommandResult[];
  reviewIssues: ReviewIssue[];
  fixAttempts: number;
  contextUpdated: string[];
  remainingIssues: string[];
  limitations: string[];
  branch?: string;
  baseBranch?: string;
  diffStat?: string;
  blockedReason?: string;
  error?: string;
  answer?: string; // explain tasks
  status?: FinalStatus;
  reportPath?: string;
}

export function newTaskRecord(request: string, type: TaskType, model: string, now = new Date()): TaskRecord {
  const stamp = now.toISOString().replace(/[-:T]/g, '').slice(0, 14);
  const slug = request.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'task';
  return {
    taskId: `${type}-${stamp}`,
    title: slug,
    request,
    type,
    startedAt: now.toISOString(),
    model,
    contextFiles: [],
    changes: [],
    databaseChanges: [],
    apiChanges: [],
    implementationNotes: [],
    agentErrors: [],
    commands: [],
    finalChecks: [],
    reviewIssues: [],
    fixAttempts: 0,
    contextUpdated: [],
    remainingIssues: [],
    limitations: [],
  };
}
