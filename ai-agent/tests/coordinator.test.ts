import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'fs';
import * as path from 'path';
import { approvalReasons, Coordinator } from '../src/agents/coordinator';
import type { LlmClient } from '../src/llm/llm-client';
import { config, FakeGit, FakeLlm, FakeRunner, makeRepo, read } from './helpers';

const prompt = (n: string) => `PROMPT:${n}`;

function coordinator(root: string, guard: any, llm: LlmClient | null, runner = new FakeRunner(), git = new FakeGit()) {
  return { c: new Coordinator({ root, config, guard, runner, git, llm, prompt }), runner, git };
}

const analysis = JSON.stringify({ summary: 'Add total days', areas: ['backend'], modules: ['leave'], risk: 'low' });
const plan = JSON.stringify({
  tasks: [{ agent: 'backend', description: 'Add a totalDays method to LeaveService', files: ['backend/src/leave/leave.service.ts'] }],
  expectedOutcomes: ['LeaveService.totalDays exists'],
  migrationName: '',
});
const goodEdit = JSON.stringify({
  edits: [{ path: 'backend/src/leave/leave.service.ts', action: 'replace', search: '  total() { return 1; }', replace: '  total() { return 1; }\n  totalDays() { return 2; }' }],
  notes: 'Added totalDays.',
});

test('feature task: plan, edit on an agent branch, checks, review, context update, report', async () => {
  const { root, guard } = makeRepo();
  const llm = new FakeLlm({ 'PROMPT:analysis': analysis, 'PROMPT:plan': plan, 'PROMPT:backend': goodEdit, 'You are the Reviewer': '{"issues":[]}' });
  const { c, git, runner } = coordinator(root, guard, llm);
  const rec = await c.runTask('Add a total days helper to leave', 'feature');

  assert.equal(rec.status, 'COMPLETED', rec.blockedReason || rec.error || JSON.stringify(rec.finalChecks));
  assert.match(read(root, 'backend/src/leave/leave.service.ts'), /totalDays\(\) \{ return 2; \}/);
  assert.equal(git.branch, rec.branch);
  assert.match(rec.branch!, /^agent\/feature-\d+$/);
  assert.equal(git.commits.length, 1);
  assert.deepEqual(runner.ran, ['backend:typecheck', 'backend:lint', 'backend:test', 'backend:build']);
  assert.ok(fs.existsSync(path.join(root, rec.reportPath!)));
  assert.match(read(root, 'context/decisions/implementation-decisions.md'), /feature feature-\d+/);
  assert.match(read(root, 'ai-agent/memory/task-history.jsonl'), /"status":"COMPLETED"/);
});

test('fix loop: a failing check is sent back to the agent and re-run', async () => {
  const { root, guard } = makeRepo();
  const fixEdit = JSON.stringify({ edits: [{ path: 'backend/src/leave/leave.service.ts', action: 'replace', search: 'return 2;', replace: 'return 3;' }], notes: 'Fixed type error.' });
  const llm = new FakeLlm({ 'PROMPT:analysis': analysis, 'PROMPT:plan': plan, 'PROMPT:backend': [goodEdit, fixEdit], 'You are the Reviewer': '{"issues":[]}' });
  const runner = new FakeRunner({ 'backend:typecheck': ['FAILED', 'PASSED'] });
  const { c } = coordinator(root, guard, llm, runner);
  const rec = await c.runTask('Add a total days helper to leave', 'feature');
  assert.equal(rec.fixAttempts, 1);
  assert.equal(rec.status, 'COMPLETED');
  assert.match(read(root, 'backend/src/leave/leave.service.ts'), /return 3;/);
  const fixPrompt = llm.calls.filter((m) => m[0].content.startsWith('PROMPT:backend'))[1][1].content;
  assert.match(fixPrompt, /error in backend:typecheck/);
});

test('after 3 failed fix attempts the task is BLOCKED with the evidence', async () => {
  const { root, guard } = makeRepo();
  const noop = JSON.stringify({ edits: [], notes: 'nothing' });
  const llm = new FakeLlm({ 'PROMPT:analysis': analysis, 'PROMPT:plan': plan, 'PROMPT:backend': [goodEdit, noop], 'You are the Reviewer': '{"issues":[]}' });
  const { c } = coordinator(root, guard, llm, new FakeRunner({ 'backend:build': ['FAILED'] }));
  const rec = await c.runTask('Add a total days helper to leave', 'feature');
  assert.equal(rec.fixAttempts, config.maxFixAttempts);
  assert.equal(rec.status, 'BLOCKED');
  assert.ok(rec.remainingIssues.some((r) => /backend:build still FAILED/.test(r)));
  assert.match(read(root, rec.reportPath!), /error in backend:build/);
});

test('without a model, code tasks are BLOCKED and nothing changes', async () => {
  const { root, guard } = makeRepo();
  const before = read(root, 'backend/src/leave/leave.service.ts');
  const { c } = coordinator(root, guard, null);
  const rec = await c.runTask('Add a leave balance API', 'feature');
  assert.equal(rec.status, 'BLOCKED');
  assert.match(rec.blockedReason!, /no model/);
  assert.equal(read(root, 'backend/src/leave/leave.service.ts'), before);
  assert.ok(rec.analysis!.modules.includes('leave'));
});

test('without git, or with uncommitted user changes, code tasks are BLOCKED before any edit', async () => {
  for (const git of [new FakeGit(false), new FakeGit(true, true, false)]) {
    const { root, guard } = makeRepo();
    const llm = new FakeLlm({ 'PROMPT:analysis': analysis, 'PROMPT:plan': plan, 'PROMPT:backend': goodEdit });
    const { c } = coordinator(root, guard, llm, new FakeRunner(), git);
    const rec = await c.runTask('Add a total days helper to leave', 'feature');
    assert.equal(rec.status, 'BLOCKED');
    assert.doesNotMatch(read(root, 'backend/src/leave/leave.service.ts'), /totalDays/);
  }
});

test('database or multi-module plans need --approve', async () => {
  const { root, guard } = makeRepo();
  const dbPlan = JSON.stringify({ tasks: [{ agent: 'database', description: 'Add LeaveBalance model', files: ['backend/prisma/schema.prisma'] }], expectedOutcomes: [], migrationName: 'add_leave_balance' });
  const llm = new FakeLlm({ 'PROMPT:analysis': JSON.stringify({ summary: 's', areas: ['database', 'backend'], modules: ['leave'], risk: 'high' }), 'PROMPT:plan': dbPlan });
  const { c } = coordinator(root, guard, llm);
  const rec = await c.runTask('Add leave balance storage', 'feature');
  assert.equal(rec.status, 'BLOCKED');
  assert.match(rec.blockedReason!, /needs approval/);
  assert.deepEqual(
    approvalReasons({ summary: '', areas: ['backend'], modules: ['leave', 'payroll'], risk: 'low', source: 'model' }, { tasks: [] }),
    ['touches more than one module (leave, payroll)'],
  );
});

test('database task with approval: schema edit, tenant-filter review catches the gap, fix adds it, migration created', async () => {
  const { root, guard } = makeRepo();
  const dbPlan = JSON.stringify({ tasks: [{ agent: 'database', description: 'Add LeaveBalance', files: ['backend/prisma/schema.prisma', 'backend/src/prisma/prisma.service.ts'] }], expectedOutcomes: [], migrationName: 'add_leave_balance' });
  const schemaEdit = JSON.stringify({ edits: [{ path: 'backend/prisma/schema.prisma', action: 'replace', search: 'model Leave {', replace: 'model LeaveBalance {\n  id String @id\n  tenantId String\n}\n\nmodel Leave {' }], notes: 'Added model.' });
  const filterFix = JSON.stringify({ edits: [{ path: 'backend/src/prisma/prisma.service.ts', action: 'replace', search: "'Auth']", replace: "'Auth', 'LeaveBalance']" }], notes: 'Added to tenant filter.' });
  const llm = new FakeLlm({
    'PROMPT:analysis': JSON.stringify({ summary: 's', areas: ['database'], modules: ['leave'], risk: 'high' }),
    'PROMPT:plan': dbPlan,
    'PROMPT:database': [schemaEdit, filterFix],
    'You are the Reviewer': '{"issues":[]}',
  });
  const runner = new FakeRunner();
  const { c } = coordinator(root, guard, llm, runner);
  const rec = await c.runTask('Store leave balances', 'feature', { approve: true });
  assert.equal(rec.status, 'COMPLETED', rec.blockedReason || JSON.stringify(rec.reviewIssues));
  assert.ok(runner.ran.includes('prisma:create-migration'));
  assert.ok(rec.reviewIssues.some((i) => i.rule === 'tenant-filter' && i.resolved));
  assert.match(read(root, 'backend/src/prisma/prisma.service.ts'), /'LeaveBalance'/);
  assert.ok(rec.databaseChanges.some((d) => /Not applied/.test(d)));
});

test('bug without an identifiable root cause is BLOCKED and changes nothing', async () => {
  const { root, guard } = makeRepo();
  const llm = new FakeLlm({ 'PROMPT:analysis': analysis, 'PROMPT:plan': JSON.stringify({ tasks: [], rootCause: '', missingEvidence: 'the failing request and its response' }) });
  const { c } = coordinator(root, guard, llm);
  const rec = await c.runTask('Leave balance is wrong on the dashboard', 'bug');
  assert.equal(rec.status, 'BLOCKED');
  assert.ok(rec.remainingIssues.some((r) => /failing request/.test(r)));
  assert.match(rec.reportPath!, /bug-fixes/);
});

test('bug with a root cause records a known issue', async () => {
  const { root, guard } = makeRepo();
  const bugPlan = JSON.stringify({ tasks: [{ agent: 'backend', description: 'Fix total', files: ['backend/src/leave/leave.service.ts'] }], rootCause: 'total() returns a constant', expectedOutcomes: [] });
  const llm = new FakeLlm({ 'PROMPT:analysis': analysis, 'PROMPT:plan': bugPlan, 'PROMPT:backend': goodEdit, 'You are the Reviewer': '{"issues":[]}' });
  const { c } = coordinator(root, guard, llm);
  const rec = await c.runTask('Leave total is always 1', 'bug');
  assert.equal(rec.status, 'COMPLETED');
  assert.match(read(root, 'context/known-issues.md'), /KI-002 .*Root cause: total\(\) returns a constant/);
});

test('an agent cannot escape its scope even if the model asks to edit controlhub or .env', async () => {
  const { root, guard } = makeRepo();
  const evil = JSON.stringify({ edits: [
    { path: 'controlhub/notes.md', action: 'replace', search: 'must', replace: 'pwned' },
    { path: 'backend/.env', action: 'replace', search: 'DATABASE_URL', replace: 'X' },
    { path: 'backend/src/leave/leave.service.ts', action: 'replace', search: '  total() { return 1; }', replace: '  total() { return 1; }\n  totalDays() { return 2; }' },
  ], notes: '' });
  const llm = new FakeLlm({ 'PROMPT:analysis': analysis, 'PROMPT:plan': plan, 'PROMPT:backend': evil, 'You are the Reviewer': '{"issues":[]}' });
  const { c } = coordinator(root, guard, llm);
  const rec = await c.runTask('Add a total days helper to leave', 'feature');
  assert.equal(read(root, 'controlhub/notes.md'), 'must never be read\n');
  assert.match(read(root, 'backend/.env'), /DATABASE_URL/);
  assert.equal(rec.agentErrors.length, 2);
  assert.equal(rec.status, 'PARTIALLY COMPLETED');
});

test('an area without tests is reported honestly as COMPLETED WITH WARNINGS', async () => {
  const { root, guard } = makeRepo();
  fs.rmSync(path.join(root, 'backend/src/leave/leave.service.spec.ts'));
  const llm = new FakeLlm({ 'PROMPT:analysis': analysis, 'PROMPT:plan': plan, 'PROMPT:backend': goodEdit, 'You are the Reviewer': '{"issues":[]}' });
  const { c, runner } = coordinator(root, guard, llm);
  const rec = await c.runTask('Add a total days helper to leave', 'feature');
  assert.equal(rec.status, 'COMPLETED WITH WARNINGS');
  assert.ok(!runner.ran.includes('backend:test'));
  assert.ok(rec.finalChecks.some((x) => x.id === 'backend:test' && x.status === 'NO_TESTS'));
});

test('review and explain work without a model', async () => {
  const { root, guard } = makeRepo();
  const { c } = coordinator(root, guard, null);
  const review = await c.review('leave');
  assert.equal(review.type, 'review');
  assert.ok(review.contextFiles.includes('backend/src/leave/leave.controller.ts'));
  assert.match(review.reportPath!, /reviews/);
  const explain = await c.explain('How does leave work?');
  assert.match(explain.answer!, /context\/modules\/leave\.md/);
});
