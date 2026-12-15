import * as fs from 'fs';
import type { AgentConfig } from '../config';
import { Area, ContextEngine } from '../context/context-engine';
import { FileEditor } from '../edits/file-editor';
import type { GitOps } from '../git/git';
import type { LlmClient } from '../llm/llm-client';
import { parseJsonAnswer } from '../llm/llm-client';
import { appendHistory, writeReport } from '../reports/report-generator';
import { decideStatus } from '../reports/status';
import type { CommandResult, Runner } from '../safety/command-runner';
import { PathGuard } from '../safety/path-guard';
import { AgentResult, EditingAgent, loadPrompt } from './editing-agent';
import { extractRoutes, ReviewerAgent } from './reviewer-agent';
import { TestingAgent } from './testing-agent';
import { Analysis, EditingAgentKind, newTaskRecord, Plan, PlanTask, ReviewIssue, TaskRecord, TaskType } from './types';

export interface CoordinatorDeps {
  root: string;
  config: AgentConfig;
  guard: PathGuard;
  runner: Runner;
  git: GitOps;
  llm: LlmClient | null;
  /** Override prompt loading (tests). */
  prompt?: (name: string) => string;
  /** Progress lines for the CLI. */
  log?: (line: string) => void;
}

export interface RunOptions {
  approve?: boolean;
}

const AREA_WORDS: Record<Area, RegExp> = {
  frontend: /\b(page|screen|button|ui|component|form|tab|sidebar|dashboard|display|show|view|modal|layout|frontend)\b/i,
  backend: /\b(api|endpoint|service|controller|validation|backend|server|route|dto|guard|cron)\b/i,
  database: /\b(table|column|schema|migration|model|database|db|store|persist|field|prisma)\b/i,
};
const AREA_ORDER: EditingAgentKind[] = ['database', 'backend', 'frontend'];

/** Fallback analysis when no model is configured (analysis-only commands still work). */
export function heuristicAnalysis(request: string, context: ContextEngine): Analysis {
  const areas = (Object.keys(AREA_WORDS) as Area[]).filter((a) => AREA_WORDS[a].test(request));
  const modules = context.detectModules(request);
  return {
    summary: request,
    areas: areas.length ? AREA_ORDER.filter((a) => areas.includes(a)) : ['backend', 'frontend'],
    modules,
    risk: areas.includes('database') || modules.includes('auth') ? 'high' : 'medium',
    source: 'heuristic',
  };
}

/** Decides approval needs from facts, not from the model: DB, auth, or several modules. */
export function approvalReasons(analysis: Analysis, plan: Pick<Plan, 'tasks'>): string[] {
  const reasons: string[] = [];
  if (analysis.areas.includes('database') || plan.tasks.some((t) => t.agent === 'database')) reasons.push('changes the database schema');
  const touchesAuth =
    analysis.modules.includes('auth') ||
    plan.tasks.some((t) => t.files.some((f) => /backend\/src\/(auth|prisma)\//.test(f) || /packages\/auth\//.test(f)));
  if (touchesAuth) reasons.push('touches authentication, authorization or tenant isolation');
  if (analysis.modules.length > 1) reasons.push(`touches more than one module (${analysis.modules.join(', ')})`);
  return reasons;
}

export class Coordinator {
  readonly context: ContextEngine;
  readonly testing: TestingAgent;
  private readonly log: (line: string) => void;
  private readonly prompt: (name: string) => string;

  constructor(private readonly deps: CoordinatorDeps) {
    this.context = new ContextEngine(deps.root, deps.guard);
    this.testing = new TestingAgent(deps.root, deps.runner);
    this.log = deps.log ?? (() => undefined);
    this.prompt = deps.prompt ?? ((n) => loadPrompt(n));
  }

  private get modelName(): string {
    return this.deps.llm ? this.deps.llm.name : 'none (no model configured)';
  }

  // ---------- Phases 1-4 ----------

  async analyze(request: string): Promise<Analysis> {
    const fallback = heuristicAnalysis(request, this.context);
    if (!this.deps.llm) return fallback;
    const ctx = this.context.retrieve(request, fallback.areas, Math.min(20000, this.deps.config.contextBudgetChars), fallback.modules);
    const answer = await this.deps.llm.chat([
      { role: 'system', content: this.prompt('analysis') },
      { role: 'user', content: `AVAILABLE MODULES: ${this.context.listModules().join(', ')}\n\nPROJECT CONTEXT:\n${ContextEngine.render(ctx)}\n\nREQUEST:\n${request}` },
    ]);
    const parsed = parseJsonAnswer<Partial<Analysis>>(answer);
    const known = this.context.listModules();
    const areas = (parsed.areas || []).filter((a): a is Area => ['backend', 'frontend', 'database'].includes(a));
    const modelModules = (parsed.modules || []).filter((m) => known.includes(m)).slice(0, 4);
    return {
      summary: parsed.summary || request,
      areas: areas.length ? AREA_ORDER.filter((a) => areas.includes(a)) : fallback.areas,
      modules: modelModules.length ? modelModules : fallback.modules,
      risk: (['low', 'medium', 'high'].includes(parsed.risk || '') ? parsed.risk : 'medium') as Analysis['risk'],
      source: 'model',
    };
  }

  async plan(request: string, type: TaskType, analysis: Analysis, contextText: string): Promise<Plan> {
    const answer = await this.deps.llm!.chat([
      { role: 'system', content: this.prompt('plan') },
      { role: 'user', content: `TASK TYPE: ${type}\nAREAS: ${analysis.areas.join(', ')}\nMODULES: ${analysis.modules.join(', ')}\n\nPROJECT CONTEXT:\n${contextText}\n\nREQUEST:\n${request}` },
    ]);
    const parsed = parseJsonAnswer<Partial<Plan> & { tasks?: Partial<PlanTask>[] }>(answer);
    const tasks: PlanTask[] = (parsed.tasks || [])
      .filter((t) => t.agent && ['backend', 'frontend', 'database'].includes(t.agent) && t.description)
      .map((t) => ({ agent: t.agent as EditingAgentKind, description: t.description!, files: (t.files || []).filter((f) => this.deps.guard.canRead(f)) }))
      .sort((a, b) => AREA_ORDER.indexOf(a.agent) - AREA_ORDER.indexOf(b.agent));
    const migrationName = (parsed.migrationName || '').trim();
    const plan: Plan = {
      tasks,
      expectedOutcomes: parsed.expectedOutcomes || [],
      migrationName: /^[a-z0-9_]{3,60}$/.test(migrationName) ? migrationName : undefined,
      rootCause: (parsed.rootCause || '').trim() || undefined,
      missingEvidence: (parsed.missingEvidence || '').trim() || undefined,
      needsApproval: false,
      approvalReasons: [],
    };
    plan.approvalReasons = approvalReasons(analysis, plan);
    plan.needsApproval = plan.approvalReasons.length > 0;
    return plan;
  }

  // ---------- Entry points ----------

  /** Feature or bug: the full 11-phase workflow. */
  async runTask(request: string, type: 'feature' | 'bug', opts: RunOptions = {}): Promise<TaskRecord> {
    const rec = newTaskRecord(request, type, this.modelName);
    const editor = new FileEditor(this.deps.guard);
    try {
      await this.execute(rec, editor, opts);
    } catch (e) {
      rec.error = (e as Error).message;
    }
    return this.finish(rec);
  }

  private block(rec: TaskRecord, reason: string): void {
    rec.blockedReason = reason;
    this.log(`BLOCKED: ${reason}`);
  }

  private async execute(rec: TaskRecord, editor: FileEditor, opts: RunOptions): Promise<void> {
    const { config, guard, git } = this.deps;

    // 1. Requirement analysis
    this.log('Phase 1: requirement analysis');
    rec.analysis = await this.analyze(rec.request);

    // 2-3. Context and impact analysis
    this.log(`Phase 2-3: context and impact (modules: ${rec.analysis.modules.join(', ') || 'none detected'})`);
    const ctx = this.context.retrieve(rec.request, rec.analysis.areas, config.contextBudgetChars, rec.analysis.modules);
    rec.contextFiles = ctx.items.map((i) => i.path);
    const contextText = ContextEngine.render(ctx);
    if (ctx.skipped.length) rec.limitations.push(`Context left out: ${ctx.skipped.join('; ')}`);

    if (!this.deps.llm) {
      return this.block(rec, 'no model is configured (set AGENT_AI_BASE_URL and AGENT_AI_MODEL in ai-agent/.env); code changes need a model');
    }

    // 4. Plan
    this.log('Phase 4: planning');
    rec.plan = await this.plan(rec.request, rec.type, rec.analysis, contextText);
    if (rec.type === 'bug' && !rec.plan.rootCause) {
      rec.remainingIssues.push(`Root cause not identified. ${rec.plan.missingEvidence ? `Missing evidence: ${rec.plan.missingEvidence}` : ''}`.trim());
      return this.block(rec, 'the bug could not be traced to a root cause from the code; nothing was changed');
    }
    if (rec.plan.tasks.length === 0) return this.block(rec, 'the plan contains no tasks');
    if (rec.plan.needsApproval && !opts.approve) {
      return this.block(rec, `plan needs approval (${rec.plan.approvalReasons.join('; ')}). Review the plan in this report and rerun with --approve`);
    }

    // Git preconditions (rule: version control first, never disturb user changes)
    if (!git.isRepo()) return this.block(rec, 'the repository is not under git. Approve `git init`, a .gitignore and a baseline commit first');
    if (!git.hasCommits()) return this.block(rec, 'the git repository has no baseline commit yet');
    if (!git.isClean()) return this.block(rec, 'the working tree has uncommitted changes; commit or stash them first so they are not mixed with agent changes');
    rec.baseBranch = git.currentBranch();
    rec.branch = `${config.branchPrefix}${rec.taskId}`;
    git.createBranch(rec.branch);

    // 5. Implementation
    this.log('Phase 5: implementation');
    const agents = new Map<EditingAgentKind, EditingAgent>();
    const agentFor = (k: EditingAgentKind) => {
      if (!agents.has(k)) agents.set(k, new EditingAgent(k, this.deps.llm!, editor, guard, this.prompt(k), this.prompt('edit-format')));
      return agents.get(k)!;
    };
    const absorb = (r: AgentResult) => {
      if (r.notes) rec.implementationNotes.push(r.notes);
      rec.agentErrors.push(...r.errors);
    };
    for (const task of rec.plan.tasks) {
      this.log(`  ${task.agent} agent: ${task.description.slice(0, 100)}`);
      absorb(await agentFor(task.agent).implement(task, rec.request, contextText));
    }
    if (editor.list().length === 0) {
      rec.changes = [];
      return this.block(rec, `no file was changed by the agents${rec.agentErrors.length ? ` (${rec.agentErrors.join('; ')})` : ''}`);
    }
    this.maybeCreateMigration(rec, editor);

    // 6-9. Testing, review, fixing (max attempts), final validation
    let checks = this.runChecks(rec);
    const reviewer = new ReviewerAgent(this.deps.root, this.deps.llm);
    let issues: ReviewIssue[] = await reviewer.review(editor.list(), contextText);
    while (true) {
      const failing = TestingAgent.failures(checks);
      const critical = issues.filter((i) => i.severity === 'critical');
      if (failing.length === 0 && critical.length === 0) break;
      if (rec.fixAttempts >= config.maxFixAttempts) {
        rec.remainingIssues.push(...failing.map((f) => `Check ${f.id} still ${f.status}`), ...critical.map((i) => `${i.file}: ${i.message}`));
        this.block(rec, `${config.maxFixAttempts} fix attempts used and problems remain`);
        break;
      }
      rec.fixAttempts++;
      this.log(`Phase 7: fix attempt ${rec.fixAttempts}/${config.maxFixAttempts}`);
      const byAgent = new Map<EditingAgentKind, string[]>();
      const push = (k: EditingAgentKind, msg: string) => byAgent.set(k, [...(byAgent.get(k) || []), msg]);
      for (const f of failing) {
        const area = (this.deps.config.commands[f.id]?.area ?? 'backend') as EditingAgentKind;
        push(area, `Check ${f.id} (${f.command}) ${f.status}:\n${f.output.slice(-3000)}`);
      }
      for (const i of critical) push(i.agent === 'none' ? 'backend' : i.agent, `Review [${i.rule}] ${i.file}: ${i.message}`);
      for (const [kind, problems] of byAgent) {
        const files = editor.list().map((c) => c.path);
        absorb(await agentFor(kind).fix(problems.join('\n\n'), rec.request, contextText, files));
      }
      this.maybeCreateMigration(rec, editor);
      checks = this.runChecks(rec);
      const previous = issues;
      issues = await reviewer.review(editor.list(), contextText);
      for (const p of previous) {
        if (!issues.some((i) => i.rule === p.rule && i.file === p.file && i.message === p.message)) rec.reviewIssues.push({ ...p, resolved: true });
      }
    }
    rec.reviewIssues.push(...issues);
    rec.finalChecks = checks;
    rec.changes = editor.list();
    rec.databaseChanges = this.describeDatabaseChanges(rec);
    rec.apiChanges = this.describeApiChanges(rec);
    for (const i of issues.filter((x) => x.severity === 'warning')) rec.remainingIssues.push(`${i.file}: ${i.message}`);

    // 10. Context update
    this.log('Phase 10: context update');
    rec.contextUpdated.push(
      this.context.recordDecision(
        `${rec.type} ${rec.taskId}`,
        `Request: ${rec.request}\n\nBranch: ${rec.branch}. Files: ${rec.changes.map((c) => c.path).join(', ')}.\n\n${rec.implementationNotes.join(' ')}`,
      ),
    );
    if (rec.type === 'bug') {
      const id = this.context.recordKnownIssue(rec.analysis.modules.join(', ') || 'unknown', `${rec.request} Root cause: ${rec.plan.rootCause}`, `Fix on branch ${rec.branch}; status in report ${rec.taskId}`);
      rec.contextUpdated.push(`context/known-issues.md (${id})`);
    }
    const stale = this.context.checkHealth().filter((d) => d.health !== 'fresh').map((d) => d.path);
    if (stale.length) rec.remainingIssues.push(`Context docs to re-verify after this change: ${stale.join(', ')}`);

    git.commitAll(`agent(${rec.type}): ${rec.request.slice(0, 60)}\n\nTask ${rec.taskId}. Generated by GLOBAL AGENT.`);
    rec.diffStat = git.diffStat(rec.baseBranch);
  }

  private runChecks(rec: TaskRecord): CommandResult[] {
    this.log('Phase 6/9: running checks');
    const checks = this.testing.validate(rec.analysis!.areas.length ? rec.analysis!.areas : ['backend']);
    rec.commands.push(...checks);
    for (const c of checks) this.log(`  ${c.id}: ${c.status}`);
    return checks;
  }

  private maybeCreateMigration(rec: TaskRecord, editor: FileEditor): void {
    const schema = editor.list().find((c) => c.path === 'backend/prisma/schema.prisma');
    if (!schema || !rec.plan?.migrationName || rec.commands.some((c) => c.id === 'prisma:create-migration' && c.status === 'PASSED')) return;
    try {
      const res = this.deps.runner.run('prisma:create-migration', { name: rec.plan.migrationName });
      rec.commands.push(res);
      if (res.status !== 'PASSED') rec.remainingIssues.push('Migration file could not be created (prisma migrate dev --create-only failed; it needs a reachable DATABASE_URL). Create it manually after review.');
    } catch (e) {
      rec.agentErrors.push((e as Error).message);
    }
  }

  private describeDatabaseChanges(rec: TaskRecord): string[] {
    const out: string[] = [];
    if (rec.changes.some((c) => c.path === 'backend/prisma/schema.prisma')) out.push('`backend/prisma/schema.prisma` changed');
    if (rec.changes.some((c) => c.path === 'backend/src/prisma/prisma.service.ts')) out.push('Prisma tenant filter (`prisma.service.ts`) changed');
    const mig = rec.commands.find((c) => c.id === 'prisma:create-migration');
    if (mig) out.push(`Migration \`${rec.plan?.migrationName}\` creation: ${mig.status}. **Not applied**; applying needs human approval (\`npx prisma migrate deploy\`).`);
    return out;
  }

  private describeApiChanges(rec: TaskRecord): string[] {
    const out: string[] = [];
    for (const c of rec.changes.filter((x) => x.path.endsWith('.controller.ts'))) {
      const before = new Set(extractRoutes(c.before, c.path).map((r) => `${r.method} /api${r.path}`));
      const after = new Set(extractRoutes(c.after, c.path).map((r) => `${r.method} /api${r.path}`));
      for (const r of after) if (!before.has(r)) out.push(`Added ${r} (${c.path})`);
      for (const r of before) if (!after.has(r)) out.push(`Removed ${r} (${c.path})`);
      if (c.kind === 'modified' && [...after].every((r) => before.has(r)) && [...before].every((r) => after.has(r))) out.push(`Handlers changed in ${c.path} (no route added or removed)`);
    }
    return out;
  }

  /** Review a module's existing source files (no changes made). */
  async review(moduleName: string): Promise<TaskRecord> {
    const rec = newTaskRecord(`Review the ${moduleName} module`, 'review', this.modelName);
    try {
      if (!this.context.listModules().includes(moduleName)) throw new Error(`Unknown module "${moduleName}". Known: ${this.context.listModules().join(', ')}`);
      const ctx = this.context.retrieve(moduleName, [], this.deps.config.contextBudgetChars, [moduleName]);
      rec.analysis = { summary: rec.request, areas: [], modules: [moduleName], risk: 'low', source: 'heuristic' };
      rec.contextFiles = ctx.items.map((i) => i.path);
      const sources = ctx.items.filter((i) => i.kind === 'source' && /\.(ts|tsx)$/.test(i.path));
      // Whole files are reviewed as if newly added, so every line is checked.
      const pseudo = sources.map((s) => ({ path: s.path, kind: 'modified' as const, before: '', after: s.content }));
      const reviewer = new ReviewerAgent(this.deps.root, this.deps.llm);
      rec.reviewIssues = await reviewer.review(pseudo, ContextEngine.render(ctx));
      if (!this.deps.llm) rec.limitations.push('No model configured: only the deterministic checks ran.');
    } catch (e) {
      rec.error = (e as Error).message;
    }
    return this.finish(rec);
  }

  /** Answer a question from context (no changes, no report file). */
  async explain(question: string): Promise<TaskRecord> {
    const rec = newTaskRecord(question, 'explain', this.modelName);
    const analysis = heuristicAnalysis(question, this.context);
    const ctx = this.context.retrieve(question, analysis.areas, this.deps.config.contextBudgetChars, analysis.modules);
    rec.analysis = analysis;
    rec.contextFiles = ctx.items.map((i) => i.path);
    if (!this.deps.llm) {
      rec.answer = `No model configured. The most relevant files are:\n${rec.contextFiles.map((f) => `- ${f}`).join('\n')}`;
    } else {
      try {
        rec.answer = await this.deps.llm.chat([
          { role: 'system', content: this.prompt('explain') },
          { role: 'user', content: `PROJECT CONTEXT:\n${ContextEngine.render(ctx)}\n\nQUESTION:\n${question}` },
        ]);
      } catch (e) {
        rec.error = (e as Error).message;
      }
    }
    rec.finishedAt = new Date().toISOString();
    rec.status = decideStatus(rec);
    return rec;
  }

  /** Plan only (phases 1-4), nothing changed. */
  async planOnly(request: string, type: 'feature' | 'bug'): Promise<TaskRecord> {
    const rec = newTaskRecord(request, type, this.modelName);
    rec.analysis = await this.analyze(request);
    const ctx = this.context.retrieve(request, rec.analysis.areas, this.deps.config.contextBudgetChars, rec.analysis.modules);
    rec.contextFiles = ctx.items.map((i) => i.path);
    if (this.deps.llm) rec.plan = await this.plan(request, type, rec.analysis, ContextEngine.render(ctx));
    rec.blockedReason = this.deps.llm ? 'plan only (no changes made)' : 'plan only; no model configured, so only the heuristic impact analysis is shown';
    rec.status = decideStatus(rec);
    return rec;
  }

  private finish(rec: TaskRecord): TaskRecord {
    rec.finishedAt = new Date().toISOString();
    rec.status = decideStatus(rec);
    try {
      rec.reportPath = writeReport(rec, this.deps.guard);
      appendHistory(rec, this.deps.guard);
    } catch (e) {
      rec.limitations.push(`Report could not be written: ${(e as Error).message}`);
    }
    this.log(`Status: ${rec.status}${rec.reportPath ? ` | report: ${rec.reportPath}` : ''}`);
    return rec;
  }
}

/** Reads ai-agent/memory/task-history.jsonl. */
export function readHistory(guard: PathGuard): Array<Record<string, unknown>> {
  const abs = guard.absolute('ai-agent/memory/task-history.jsonl');
  if (!fs.existsSync(abs)) return [];
  return fs.readFileSync(abs, 'utf8').split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
}
