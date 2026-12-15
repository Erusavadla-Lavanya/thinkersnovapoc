import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { loadConfig } from '../src/config';
import type { GitOps } from '../src/git/git';
import type { ChatMessage, LlmClient } from '../src/llm/llm-client';
import type { CommandResult, Runner } from '../src/safety/command-runner';
import { PathGuard } from '../src/safety/path-guard';

export const config = loadConfig();

const TODAY = new Date().toISOString().slice(0, 10);

/** Writes files (repo-relative path -> content) into a fresh temp folder. */
export function makeRepo(extra: Record<string, string> = {}): { root: string; guard: PathGuard } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'global-agent-'));
  const files: Record<string, string> = {
    'context/README.md': `# Context\n\n> Last verified: ${TODAY}\n> Sources: backend/src/leave/leave.service.ts\n`,
    'context/project-overview.md': `# Overview\n\n> Last verified: ${TODAY}\n> Sources: backend/src/leave/leave.service.ts\n\nMulti-tenant HRMS.\n`,
    'context/known-issues.md': `# Known issues\n\n> Last verified: ${TODAY}\n> Sources: backend/src/leave/leave.service.ts\n\n| ID | Area | Issue | Impact |\n|---|---|---|---|\n| KI-001 | x | y | z |\n`,
    'context/decisions/implementation-decisions.md': `# Decisions\n\n> Last verified: ${TODAY}\n> Sources: backend/src/leave/leave.service.ts\n`,
    'context/modules/leave.md': `# Module: leave\n\n> Last verified: ${TODAY}\n> Sources: backend/src/leave/leave.controller.ts, backend/src/leave/leave.service.ts\n\n**Keywords:** leave, holiday, vacation, leave balance\n`,
    'context/modules/payroll.md': `# Module: payroll\n\n> Last verified: ${TODAY}\n> Sources: backend/src/payroll/payroll.controller.ts\n\n**Keywords:** payroll, salary, payslip\n`,
    'backend/src/leave/leave.controller.ts': `import { Controller, Get } from '@nestjs/common';\n@Controller('leave')\nexport class LeaveController {\n  @Roles('tenant_admin')\n  @Get()\n  findAll() { return []; }\n}\n`,
    'backend/src/leave/leave.service.ts': `export class LeaveService {\n  total() { return 1; }\n}\n`,
    'backend/src/leave/leave.service.spec.ts': `it('works', () => expect(1).toBe(1));\n`,
    'backend/src/payroll/payroll.controller.ts': `@Controller('payroll')\nexport class PayrollController {\n  @Roles('tenant_admin')\n  @Get(':id')\n  findOne() {}\n}\n`,
    'backend/src/prisma/prisma.service.ts': `const tenantScopedModels = ['Employee', 'Payroll', 'Attendance', 'Leave', 'Auth'];\n`,
    'backend/prisma/schema.prisma': `model Leave {\n  id String @id\n  tenantId String\n}\n`,
    'backend/.env': 'DATABASE_URL="postgresql://u:secretpw@h/db"\n',
    'controlhub/notes.md': 'must never be read\n',
    ...extra,
  };
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content);
  }
  fs.mkdirSync(path.join(root, 'ai-agent', 'memory'), { recursive: true });
  return { root, guard: new PathGuard(root, config) };
}

export function read(root: string, rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

/** LLM fake: picks an answer by the start of the system prompt. */
export class FakeLlm implements LlmClient {
  readonly name = 'fake-model';
  readonly calls: ChatMessage[][] = [];
  constructor(private readonly answers: Record<string, string | string[]>) {}
  async chat(messages: ChatMessage[]): Promise<string> {
    this.calls.push(messages);
    const sys = messages[0].content;
    const key = Object.keys(this.answers).find((k) => sys.startsWith(k));
    if (!key) throw new Error(`FakeLlm: no answer for prompt starting "${sys.slice(0, 30)}"`);
    const a = this.answers[key];
    if (Array.isArray(a)) return a.length > 1 ? a.shift()! : a[0];
    return a;
  }
}

/** Runner fake: each id returns the next status from its list (last one repeats). */
export class FakeRunner implements Runner {
  readonly ran: string[] = [];
  constructor(private readonly script: Record<string, Array<'PASSED' | 'FAILED'>> = {}) {}
  run(id: string): CommandResult {
    this.ran.push(id);
    const list = this.script[id] || ['PASSED'];
    const status = list.length > 1 ? list.shift()! : list[0];
    return { id, command: `fake ${id}`, status, exitCode: status === 'PASSED' ? 0 : 1, output: status === 'FAILED' ? `error in ${id}` : 'ok', durationMs: 1 };
  }
}

export class FakeGit implements GitOps {
  branch = 'main';
  commits: string[] = [];
  constructor(public repo = true, public commitsExist = true, public clean = true) {}
  isRepo() { return this.repo; }
  hasCommits() { return this.commitsExist; }
  currentBranch() { return this.branch; }
  isClean() { return this.clean; }
  createBranch(name: string) { this.branch = name; }
  commitAll(message: string) { this.commits.push(message); }
  diffStat() { return ' 1 file changed'; }
  changedFiles() { return []; }
}
