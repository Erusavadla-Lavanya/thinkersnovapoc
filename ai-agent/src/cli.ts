#!/usr/bin/env node
import { agentDir, loadConfig, loadModelSettings, repoRoot } from './config';
import { Coordinator, readHistory } from './agents/coordinator';
import type { TaskRecord } from './agents/types';
import { Area, ContextEngine } from './context/context-engine';
import { Git } from './git/git';
import { OpenAiCompatibleClient } from './llm/llm-client';
import { APPROVAL_REQUIRED, CommandRunner } from './safety/command-runner';
import { PathGuard } from './safety/path-guard';

const HELP = `GLOBAL AGENT: development assistant for enterprise-main

Usage: npm run agent -- <command> [arguments] [--approve]

Analysis (no model needed, changes nothing):
  analyze                      Repository, git, model, tests and context health
  context:check                Which context/ docs are fresh, stale or invalid
  context:query "<text>"       Which docs and source files a request would load
  validate [backend|frontend|database ...]  Run the allowlisted checks
  history                      Past tasks and their report cards
  review <module>              Review a module's code (deterministic checks; plus model review if configured)

Needs a model (AGENT_AI_BASE_URL + AGENT_AI_MODEL in ai-agent/.env):
  explain "<question>"         Answer a question about the code
  plan feature|bug "<text>"    Phases 1-4 only; shows the plan, changes nothing
  feature "<requirement>"      Full workflow on a new agent/<task-id> git branch
  bug "<description>"          Bug workflow: root cause, fix, checks, known-issues entry

  --approve   Pre-approve a plan that touches the database, auth or several modules.

Never automatic (needs a human): ${APPROVAL_REQUIRED.join('; ')}.`;

function build(log = (l: string) => console.log(l)) {
  const root = repoRoot();
  const config = loadConfig();
  const guard = new PathGuard(root, config);
  const settings = loadModelSettings();
  const coordinator = new Coordinator({
    root,
    config,
    guard,
    runner: new CommandRunner(root, config),
    git: new Git(root),
    llm: settings ? new OpenAiCompatibleClient(settings) : null,
    log,
  });
  return { root, config, guard, settings, coordinator };
}

function printRecord(rec: TaskRecord): void {
  console.log('');
  console.log(`Task ${rec.taskId}: ${rec.status}`);
  if (rec.blockedReason) console.log(`Reason: ${rec.blockedReason}`);
  if (rec.error) console.log(`Error: ${rec.error}`);
  if (rec.analysis) console.log(`Areas: ${rec.analysis.areas.join(', ') || '-'} | Modules: ${rec.analysis.modules.join(', ') || '-'} (${rec.analysis.source})`);
  if (rec.plan) {
    console.log('Plan:');
    for (const t of rec.plan.tasks) console.log(`  [${t.agent}] ${t.description}`);
    if (rec.plan.rootCause) console.log(`Root cause: ${rec.plan.rootCause}`);
    if (rec.plan.needsApproval) console.log(`Needs approval: ${rec.plan.approvalReasons.join('; ')}`);
  }
  if (rec.changes.length) console.log(`Files changed: ${rec.changes.map((c) => c.path).join(', ')}`);
  if (rec.finalChecks.length) for (const c of rec.finalChecks) console.log(`  ${c.id}: ${c.status}${c.note ? ` (${c.note})` : ''}`);
  if (rec.reviewIssues.length) {
    console.log(`Review findings: ${rec.reviewIssues.length}`);
    for (const i of rec.reviewIssues.slice(0, 30)) console.log(`  ${i.severity.padEnd(8)} [${i.rule}] ${i.file}: ${i.message}`);
  }
  if (rec.answer) console.log(`\n${rec.answer}`);
  if (rec.reportPath) console.log(`\nReport card: ${rec.reportPath}`);
}

async function main(argv: string[]): Promise<number> {
  const approve = argv.includes('--approve');
  const args = argv.filter((a) => a !== '--approve');
  const [command, ...rest] = args;
  const text = rest.join(' ').trim();

  switch (command) {
    case undefined:
    case 'help':
    case '--help':
      console.log(HELP);
      return 0;

    case 'analyze': {
      const { root, config, settings, coordinator } = build();
      const git = new Git(root);
      const health = coordinator.context.checkHealth();
      const count = (h: string) => health.filter((d) => d.health === h).length;
      console.log(`Repository: ${root}`);
      console.log(`Agent folder: ${agentDir()}`);
      console.log(`Git: ${git.isRepo() ? `yes (branch ${git.hasCommits() ? git.currentBranch() : 'no commits'}, ${git.isClean() ? 'clean' : 'uncommitted changes'})` : 'NOT a git repository: code-changing tasks are blocked until git is set up'}`);
      console.log(`Model: ${settings ? `${settings.model} via configured endpoint` : 'not configured (analysis commands only)'}`);
      console.log(`Modules with context: ${coordinator.context.listModules().join(', ')}`);
      console.log(`Context docs: ${health.length} (${count('fresh')} fresh, ${count('stale')} stale, ${count('invalid')} invalid)`);
      console.log(`Backend tests: ${coordinator.testing.hasTests('backend') ? 'present' : 'none'} | Frontend tests: ${coordinator.testing.hasTests('frontend') ? 'present' : 'none'}`);
      console.log(`ESLint config: backend ${coordinator.testing.hasEslintConfig('backend') ? 'yes' : 'no'}, frontend ${coordinator.testing.hasEslintConfig('frontend') ? 'yes' : 'no'}`);
      console.log(`Allowlisted commands: ${Object.keys(config.commands).join(', ')}`);
      console.log('Excluded from reading: controlhub/, .env files, node_modules, dist, lock files, binaries');
      return 0;
    }

    case 'context:check': {
      const { coordinator } = build();
      const health = coordinator.context.checkHealth();
      for (const d of health) {
        console.log(`${d.health.toUpperCase().padEnd(7)} ${d.path}`);
        for (const p of d.problems) console.log(`        - ${p}`);
      }
      return health.some((d) => d.health === 'invalid') ? 1 : 0;
    }

    case 'context:query': {
      if (!text) throw new Error('Usage: context:query "<text>"');
      const { config, coordinator } = build();
      const modules = coordinator.context.detectModules(text);
      const ctx = coordinator.context.retrieve(text, ['backend', 'frontend'], config.contextBudgetChars, modules);
      console.log(`Modules: ${modules.join(', ') || 'none detected'}`);
      for (const i of ctx.items) console.log(`  ${i.kind.padEnd(6)} ${i.path} (${i.content.length} chars)`);
      for (const s of ctx.skipped) console.log(`  skipped ${s}`);
      console.log(`Total: ${ctx.usedChars} of ${config.contextBudgetChars} chars`);
      return 0;
    }

    case 'validate': {
      const areas = (rest.length ? rest : ['backend', 'frontend']).filter((a): a is Area => ['backend', 'frontend', 'database'].includes(a));
      const { coordinator } = build();
      const results = coordinator.testing.validate(areas);
      for (const r of results) console.log(`${r.status.padEnd(8)} ${r.id}  ${r.command}${r.note ? `  (${r.note})` : ''}`);
      return results.some((r) => !r.id.startsWith('info:') && r.status === 'FAILED') ? 1 : 0;
    }

    case 'history': {
      const { guard } = build();
      const rows = readHistory(guard);
      if (!rows.length) console.log('No tasks yet.');
      for (const r of rows) console.log(`${r.finishedAt}  ${String(r.status).padEnd(24)} ${r.taskId}  ${r.report ?? ''}`);
      return 0;
    }

    case 'review': {
      if (!text) throw new Error('Usage: review <module>');
      const rec = await build().coordinator.review(text);
      printRecord(rec);
      return rec.status === 'FAILED' ? 1 : 0;
    }

    case 'explain': {
      if (!text) throw new Error('Usage: explain "<question>"');
      const rec = await build(() => undefined).coordinator.explain(text);
      printRecord(rec);
      return rec.error ? 1 : 0;
    }

    case 'plan': {
      const [kind, ...words] = rest;
      if (!['feature', 'bug'].includes(kind) || !words.length) throw new Error('Usage: plan feature|bug "<text>"');
      const rec = await build().coordinator.planOnly(words.join(' '), kind as 'feature' | 'bug');
      printRecord(rec);
      return 0;
    }

    case 'feature':
    case 'bug': {
      if (!text) throw new Error(`Usage: ${command} "<text>"`);
      const rec = await build().coordinator.runTask(text, command, { approve });
      printRecord(rec);
      return ['COMPLETED', 'COMPLETED WITH WARNINGS'].includes(rec.status!) ? 0 : 1;
    }

    default:
      console.log(HELP);
      return 1;
  }
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (e) => {
    console.error(`Error: ${(e as Error).message}`);
    process.exit(1);
  },
);
