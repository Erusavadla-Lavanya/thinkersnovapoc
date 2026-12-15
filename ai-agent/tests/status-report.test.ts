import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newTaskRecord, TaskRecord } from '../src/agents/types';
import { renderReport } from '../src/reports/report-generator';
import { decideStatus } from '../src/reports/status';
import type { CommandResult } from '../src/safety/command-runner';

const check = (id: string, status: CommandResult['status']): CommandResult => ({ id, command: id, status, exitCode: status === 'PASSED' ? 0 : 1, output: '', durationMs: 0 });
const change = { path: 'backend/src/a.ts', kind: 'modified' as const, before: 'a', after: 'b' };

function rec(patch: Partial<TaskRecord>): TaskRecord {
  return { ...newTaskRecord('Add a thing', 'feature', 'fake'), ...patch };
}

test('COMPLETED only when every required check passed and nothing is open', () => {
  assert.equal(decideStatus(rec({ changes: [change], finalChecks: [check('backend:typecheck', 'PASSED'), check('backend:test', 'PASSED')] })), 'COMPLETED');
});

test('never COMPLETED with a failed or not-run required check', () => {
  assert.equal(decideStatus(rec({ changes: [change], finalChecks: [check('backend:typecheck', 'PASSED'), check('backend:test', 'FAILED')] })), 'PARTIALLY COMPLETED');
  assert.equal(decideStatus(rec({ changes: [change], finalChecks: [check('backend:build', 'NOT_RUN')] })), 'PARTIALLY COMPLETED');
  assert.equal(decideStatus(rec({ changes: [change], finalChecks: [] })), 'PARTIALLY COMPLETED');
});

test('never COMPLETED with an open critical review issue', () => {
  const critical = { severity: 'critical' as const, rule: 'secrets', file: 'x', message: 'y', agent: 'backend' as const };
  assert.equal(decideStatus(rec({ changes: [change], finalChecks: [check('backend:typecheck', 'PASSED')], reviewIssues: [critical] })), 'PARTIALLY COMPLETED');
  assert.equal(decideStatus(rec({ changes: [change], finalChecks: [check('backend:typecheck', 'PASSED')], reviewIssues: [{ ...critical, resolved: true }] })), 'COMPLETED');
});

test('missing tests or lint info gives COMPLETED WITH WARNINGS, not a failure', () => {
  assert.equal(
    decideStatus(rec({ changes: [change], finalChecks: [check('frontend:typecheck', 'PASSED'), check('info:frontend-tests', 'NO_TESTS'), check('info:frontend-lint', 'NOT_RUN')] })),
    'COMPLETED WITH WARNINGS',
  );
});

test('blocked, errors and empty changes', () => {
  assert.equal(decideStatus(rec({ blockedReason: 'needs approval' })), 'BLOCKED');
  assert.equal(decideStatus(rec({ error: 'boom' })), 'FAILED');
  assert.equal(decideStatus(rec({ finalChecks: [check('backend:typecheck', 'PASSED')] })), 'FAILED');
});

test('report card contains all required sections and the plain-language summary', () => {
  const r = rec({ changes: [change], finalChecks: [check('backend:typecheck', 'PASSED')], branch: 'agent/x', baseBranch: 'main' });
  r.status = decideStatus(r);
  const md = renderReport(r);
  const sections = ['1. Task ID', '2. Task name', '3. User requirement', '4. Task type', '5. Affected modules', '6. Files created', '7. Files modified', '8. Database changes', '9. APIs created or modified', '10. Implementation summary', '11. Root cause', '12. Tests executed', '13. Test results', '14. Build results', '15. Code review results', '16. Security review', '17. Tenant-isolation review', '18. Remaining issues', '19. Known limitations', '20. Context documentation updated', '21. Final status', 'Summary (plain language)'];
  for (const s of sections) assert.ok(md.includes(s), `missing section ${s}`);
  assert.ok(md.includes('**COMPLETED**'));
});
