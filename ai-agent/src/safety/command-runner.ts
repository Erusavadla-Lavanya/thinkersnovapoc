import { spawnSync } from 'child_process';
import * as path from 'path';
import type { AgentConfig, CommandSpec } from '../config';

export type CheckStatus = 'PASSED' | 'FAILED' | 'NOT_RUN' | 'NO_TESTS';

export interface CommandResult {
  id: string;
  command: string;
  status: CheckStatus;
  exitCode: number | null;
  output: string; // last part of combined stdout/stderr
  durationMs: number;
  note?: string;
}

/** Runs a command by allowlist id. */
export interface Runner {
  run(id: string, params?: Record<string, string>): CommandResult;
}

const MIGRATION_NAME = /^[a-z0-9_]{3,60}$/;

/** Commands that always need a human, documented so callers can explain refusals. */
export const APPROVAL_REQUIRED = [
  'prisma migrate deploy / migrate dev (apply)',
  'prisma db push / db seed / migrate reset',
  'terraform apply / destroy',
  'docker push, aws, any deploy',
  'git push / merge / rebase / reset',
  'npm install <new package>',
  'npm run lint (uses --fix and rewrites files)',
];

export class CommandNotAllowedError extends Error {}

export class CommandRunner implements Runner {
  constructor(private readonly root: string, private readonly config: Pick<AgentConfig, 'commands' | 'commandTimeoutMs'>) {}

  spec(id: string): CommandSpec {
    const spec = this.config.commands[id];
    if (!spec) throw new CommandNotAllowedError(`Command "${id}" is not in the allowlist`);
    return spec;
  }

  /** Builds the argument list; only {name} placeholders with a strict format are allowed. */
  resolveArgs(id: string, params: Record<string, string> = {}): string[] {
    return this.spec(id).args.map((a) => {
      if (a === '{name}') {
        const v = params.name ?? '';
        if (!MIGRATION_NAME.test(v)) throw new CommandNotAllowedError(`Invalid migration name "${v}" (use a-z, 0-9, _)`);
        return v;
      }
      return a;
    });
  }

  describe(id: string, params?: Record<string, string>): string {
    const s = this.spec(id);
    return `${s.cmd} ${this.resolveArgs(id, params).join(' ')}  (in ${s.cwd}/)`;
  }

  run(id: string, params?: Record<string, string>): CommandResult {
    const s = this.spec(id);
    const args = this.resolveArgs(id, params);
    const started = Date.now();
    const options = {
      cwd: path.join(this.root, s.cwd),
      encoding: 'utf8' as const,
      timeout: this.config.commandTimeoutMs,
      env: { ...process.env, FORCE_COLOR: '0', CI: '1' },
      maxBuffer: 64 * 1024 * 1024,
    };
    // Windows needs a shell to run the npm/npx .cmd shims. Every token comes from the
    // allowlist or a validated name, so joining them into one command line is safe.
    const res =
      process.platform === 'win32'
        ? spawnSync([s.cmd, ...args].join(' '), { ...options, shell: true })
        : spawnSync(s.cmd, args, options);
    const output = `${res.stdout || ''}${res.stderr || ''}${res.error ? `\n${res.error.message}` : ''}`;
    return {
      id,
      command: this.describe(id, params),
      status: res.status === 0 ? 'PASSED' : 'FAILED',
      exitCode: res.status,
      output: output.slice(-6000),
      durationMs: Date.now() - started,
    };
  }
}
