import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addedLines, EditError, FileEditor } from '../src/edits/file-editor';
import { extractRoutes, ReviewerAgent, tenantScopedModels } from '../src/agents/reviewer-agent';
import { makeRepo, read } from './helpers';

test('file editor: replace must match exactly once; create refuses existing files; revert restores', () => {
  const { root, guard } = makeRepo();
  const ed = new FileEditor(guard);
  ed.apply({ path: 'backend/src/leave/leave.service.ts', action: 'replace', search: 'return 1;', replace: 'return 2;' }, 'backend');
  assert.match(read(root, 'backend/src/leave/leave.service.ts'), /return 2;/);
  assert.throws(() => ed.apply({ path: 'backend/src/leave/leave.service.ts', action: 'replace', search: 'nope', replace: 'x' }, 'backend'), EditError);
  assert.throws(() => ed.apply({ path: 'backend/src/leave/leave.service.ts', action: 'create', content: 'x' }, 'backend'), /already exists/);
  ed.apply({ path: 'backend/src/leave/new.ts', action: 'create', content: 'export const a = 1;\n' }, 'backend');
  assert.deepEqual(ed.list().map((c) => [c.path, c.kind]), [['backend/src/leave/leave.service.ts', 'modified'], ['backend/src/leave/new.ts', 'created']]);
  ed.revertAll();
  assert.match(read(root, 'backend/src/leave/leave.service.ts'), /return 1;/);
});

test('file editor refuses controlhub and other scopes', () => {
  const { guard } = makeRepo();
  const ed = new FileEditor(guard);
  assert.throws(() => ed.apply({ path: 'controlhub/notes.md', action: 'replace', search: 'must', replace: 'x' }, 'backend'));
  assert.throws(() => ed.apply({ path: 'frontend/packages/host/src/x.tsx', action: 'create', content: 'x' }, 'backend'), /write scope/);
});

test('addedLines finds new lines only', () => {
  assert.deepEqual(addedLines('a\nb\nb', 'a\nb\nc\nb\nb'), ['c', 'b']);
});

test('extractRoutes builds full paths and normalises params', () => {
  const src = "@Controller('payroll')\nclass X {\n @Get()\n a(){}\n @Patch(':id')\n b(){}\n @Post('runs/:runId/approve')\n c(){}\n}";
  assert.deepEqual(extractRoutes(src, 'f').map((r) => `${r.method} ${r.path}`), ['GET /payroll', 'PATCH /payroll/:param', 'POST /payroll/runs/:param/approve']);
  assert.deepEqual(tenantScopedModels("const tenantScopedModels = ['Employee', 'Leave'];"), ['Employee', 'Leave']);
});

test('reviewer flags secrets, tenantId from request, unsafe SQL, untyped body, missing roles and duplicate routes', () => {
  const { root } = makeRepo();
  const reviewer = new ReviewerAgent(root);
  const before = "@Controller('leave')\nexport class LeaveController {\n}\n";
  const after = [
    "@Controller('leave')",
    'export class LeaveController {',
    '  @Post()',
    '  create(@Body() dto: any) { return this.s.create({ tenantId: dto.tenantId }); }',
    "  @Roles('tenant_admin')",
    "  @Get(':id')",
    '  one() { return this.prisma.$queryRawUnsafe(q); }',
    '}',
    "const apiKey = 'sk-live-1234567890abcdef';",
  ].join('\n');
  const rules = reviewer.staticReview([{ path: 'backend/src/leave/leave.controller.ts', kind: 'modified', before, after }]).map((i) => `${i.severity}:${i.rule}`);
  for (const r of ['critical:secrets', 'critical:tenant-from-request', 'critical:raw-sql-unsafe', 'warning:untyped-body', 'warning:missing-roles']) {
    assert.ok(rules.includes(r), `expected ${r} in ${rules.join(', ')}`);
  }
  const dup = reviewer.staticReview([{ path: 'backend/src/other/other.controller.ts', kind: 'created', before: '', after: "@Controller('payroll')\nclass Y {\n @Roles('x')\n @Get(':id')\n a(){}\n}" }]);
  assert.ok(dup.some((i) => i.rule === 'duplicate-route' && /payroll\.controller\.ts/.test(i.message)));
});

test('reviewer accepts @Roles on the controller class for every handler', () => {
  const { root } = makeRepo();
  const reviewer = new ReviewerAgent(root);
  const after = "@Roles('super_admin')\n@Controller('aidlc')\nexport class A {\n  @Get('agents')\n  a() {}\n  @Post('workflows')\n  b() {}\n}\n";
  const issues = reviewer.staticReview([{ path: 'backend/src/aidlc/aidlc.controller.ts', kind: 'created', before: '', after }]);
  assert.ok(!issues.some((i) => i.rule === 'missing-roles'));
});

test('reviewer: new tenant model must be in the tenant filter; removed fields are destructive', () => {
  const { root } = makeRepo();
  const reviewer = new ReviewerAgent(root);
  const before = 'model Leave {\n  id String @id\n  tenantId String\n}\n';
  const withNew = before + 'model LeaveBalance {\n  id String @id\n  tenantId String\n  days Int\n}\n';
  const a = reviewer.staticReview([{ path: 'backend/prisma/schema.prisma', kind: 'modified', before, after: withNew }]);
  assert.ok(a.some((i) => i.rule === 'tenant-filter' && i.severity === 'critical' && i.agent === 'database'));
  const fixedService = "const tenantScopedModels = ['Employee', 'Payroll', 'Attendance', 'Leave', 'Auth', 'LeaveBalance'];";
  const b = reviewer.staticReview([
    { path: 'backend/prisma/schema.prisma', kind: 'modified', before, after: withNew },
    { path: 'backend/src/prisma/prisma.service.ts', kind: 'modified', before: '', after: fixedService },
  ]);
  assert.ok(!b.some((i) => i.rule === 'tenant-filter'));
  const removed = reviewer.staticReview([{ path: 'backend/prisma/schema.prisma', kind: 'modified', before, after: 'model Leave {\n  id String @id\n}\n' }]);
  assert.ok(removed.some((i) => i.rule === 'destructive-schema' && /tenantId/.test(i.message)));
});
