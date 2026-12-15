import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CommandNotAllowedError, CommandRunner } from '../src/safety/command-runner';
import { PathDeniedError } from '../src/safety/path-guard';
import { config, makeRepo } from './helpers';

test('controlhub/ can never be read or written, including via ../ tricks and case changes', () => {
  const { guard } = makeRepo();
  for (const p of ['controlhub/notes.md', 'ControlHub/notes.md', 'backend/../controlhub/notes.md', './controlhub']) {
    assert.equal(guard.canRead(p), false, p);
    assert.throws(() => guard.assertWritable(p, 'backend'), PathDeniedError);
  }
});

test('.env files are unreadable; .env.example is readable', () => {
  const { guard } = makeRepo();
  assert.equal(guard.canRead('backend/.env'), false);
  assert.equal(guard.canRead('frontend/packages/host/.env'), false);
  assert.equal(guard.canRead('backend/.env.production'), false);
  assert.equal(guard.canRead('backend/.env.example'), true);
});

test('paths outside the repo, node_modules, dist, lock files and binaries are denied', () => {
  const { guard } = makeRepo();
  for (const p of ['../outside.txt', 'C:/Windows/win.ini', 'backend/node_modules/x/index.js', 'frontend/packages/host/dist/main.js', 'backend/package-lock.json', 'design.pdf', 'deploy/terraform/terraform.tfstate']) {
    assert.equal(guard.canRead(p), false, p);
  }
  assert.equal(guard.canRead('backend/src/main.ts'), true);
});

test('write scopes keep each agent in its own area', () => {
  const { guard } = makeRepo();
  assert.ok(guard.assertWritable('backend/src/leave/leave.service.ts', 'backend'));
  assert.throws(() => guard.assertWritable('frontend/packages/host/src/App.tsx', 'backend'), /write scope/);
  assert.throws(() => guard.assertWritable('backend/src/leave/leave.service.ts', 'frontend'), /write scope/);
  assert.ok(guard.assertWritable('backend/prisma/schema.prisma', 'database'));
  assert.throws(() => guard.assertWritable('backend/prisma/seed.ts', 'database'), /write scope/);
  assert.throws(() => guard.assertWritable('deploy/Dockerfile.backend', 'backend'), /deploy/);
  assert.throws(() => guard.assertWritable('backend/.github/workflows/deploy.yml', 'backend'), /CI|deploy|write scope/);
});

test('command runner only runs allowlisted ids and validates migration names', () => {
  const runner = new CommandRunner(process.cwd(), config);
  assert.throws(() => runner.run('rm -rf /'), CommandNotAllowedError);
  assert.throws(() => runner.run('deploy'), CommandNotAllowedError);
  assert.throws(() => runner.resolveArgs('prisma:create-migration', { name: 'x; rm -rf /' }), /Invalid migration name/);
  assert.deepEqual(runner.resolveArgs('prisma:create-migration', { name: 'add_leave_balance' }).slice(-2), ['--name', 'add_leave_balance']);
});

test('allowlist contains no deploy, apply, push or lint --fix commands', () => {
  const all = Object.values(config.commands).map((c) => `${c.cmd} ${c.args.join(' ')}`).join('\n');
  // `npm run lint` only checks; anything that rewrites files (lint:fix, --fix) stays forbidden.
  for (const bad of ['migrate deploy', 'db push', 'migrate reset', 'terraform', 'docker', 'git push', 'lint:fix', '--fix', 'aws ']) {
    assert.ok(!all.includes(bad), `allowlist must not include "${bad}"`);
  }
  assert.deepEqual(config.commands['backend:lint']?.args, ['run', 'lint']);
  const migrate = config.commands['prisma:create-migration'];
  assert.ok(migrate.args.includes('--create-only'));
});
