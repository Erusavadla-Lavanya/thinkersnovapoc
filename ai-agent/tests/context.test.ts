import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'fs';
import * as path from 'path';
import { loadConfig, repoRoot } from '../src/config';
import { ContextEngine } from '../src/context/context-engine';
import { PathGuard } from '../src/safety/path-guard';
import { makeRepo } from './helpers';

test('parseHeader reads the verification date and sources', () => {
  const h = ContextEngine.parseHeader('# X\n\n> Last verified: 2026-12-14\n> Sources: a/b.ts, `c/d.ts`\n');
  assert.equal(h.lastVerified, '2026-12-14');
  assert.deepEqual(h.sources, ['a/b.ts', 'c/d.ts']);
});

test('detectModules picks modules by keyword', () => {
  const { root, guard } = makeRepo();
  const ctx = new ContextEngine(root, guard);
  assert.deepEqual(ctx.detectModules('Add an employee leave balance feature'), ['leave']);
  assert.deepEqual(ctx.detectModules('Show payslips with net salary'), ['payroll']);
  assert.deepEqual(ctx.detectModules('Change the colour of nothing in particular'), []);
});

test('retrieve always loads README and overview, then module docs and their sources, within budget', () => {
  const { root, guard } = makeRepo();
  const ctx = new ContextEngine(root, guard).retrieve('leave balance', ['backend'], 100000);
  const paths = ctx.items.map((i) => i.path);
  assert.equal(paths[0], 'context/README.md');
  assert.equal(paths[1], 'context/project-overview.md');
  assert.ok(paths.includes('context/modules/leave.md'));
  assert.ok(paths.includes('backend/src/leave/leave.service.ts'));
  assert.ok(!paths.some((p) => p.startsWith('controlhub')));
  const small = new ContextEngine(root, guard).retrieve('leave balance', ['backend'], 150);
  assert.ok(small.usedChars <= 150);
  assert.ok(small.skipped.length > 0);
});

test('retrieve never loads controlhub/ or .env even when a doc lists them as sources', () => {
  const { root, guard } = makeRepo({
    'context/modules/evil.md': '# evil\n\n> Last verified: 2026-12-14\n> Sources: controlhub/notes.md, backend/.env\n\n**Keywords:** evil\n',
  });
  const ctx = new ContextEngine(root, guard).retrieve('evil', [], 100000);
  assert.ok(!ctx.items.some((i) => i.path.startsWith('controlhub') || i.path.endsWith('.env')));
  assert.equal(ctx.skipped.length, 2);
});

test('checkHealth marks docs stale when a source changed after verification, invalid when a source is missing', () => {
  const { root, guard } = makeRepo({
    'context/old.md': '# old\n\n> Last verified: 2020-01-01\n> Sources: backend/src/leave/leave.service.ts\n',
    'context/broken.md': '# broken\n\n> Last verified: 2026-12-14\n> Sources: backend/src/gone.ts\n',
    'context/noheader.md': '# no header\n',
  });
  const byPath = Object.fromEntries(new ContextEngine(root, guard).checkHealth().map((d) => [d.path, d.health]));
  assert.equal(byPath['context/old.md'], 'stale');
  assert.equal(byPath['context/broken.md'], 'invalid');
  assert.equal(byPath['context/noheader.md'], 'invalid');
  assert.equal(byPath['context/modules/leave.md'], 'fresh');
});

test('recordKnownIssue appends the next KI number; recordDecision appends a dated entry', () => {
  const { root, guard } = makeRepo();
  const engine = new ContextEngine(root, guard);
  assert.equal(engine.recordKnownIssue('leave', 'wrong | total', 'users see bad data'), 'KI-002');
  assert.match(fs.readFileSync(path.join(root, 'context/known-issues.md'), 'utf8'), /\| KI-002 \| leave \| wrong \/ total \|/);
  engine.recordDecision('Test entry', 'Body text', new Date('2026-12-15T10:00:00Z'));
  assert.match(fs.readFileSync(path.join(root, 'context/decisions/implementation-decisions.md'), 'utf8'), /## 2026-12-15: Test entry\n\nBody text/);
});

test('the real context/ folder has no invalid docs and covers every backend module', () => {
  const root = repoRoot();
  if (!fs.existsSync(path.join(root, 'backend', 'src'))) return; // running outside the repo
  const engine = new ContextEngine(root, new PathGuard(root, loadConfig()));
  const invalid = engine.checkHealth().filter((d) => d.health === 'invalid');
  assert.deepEqual(invalid, []);
  const backendModules = fs.readdirSync(path.join(root, 'backend', 'src'), { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name !== 'prisma').map((e) => e.name).sort();
  assert.deepEqual(engine.listModules(), backendModules);
});
