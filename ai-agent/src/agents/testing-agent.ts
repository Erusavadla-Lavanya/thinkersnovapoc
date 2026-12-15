import * as fs from 'fs';
import * as path from 'path';
import type { Area } from '../context/context-engine';
import type { CommandResult, Runner } from '../safety/command-runner';

const CHECKS: Record<Area, string[]> = {
  database: ['prisma:validate', 'backend:typecheck'],
  backend: ['backend:typecheck', 'backend:lint', 'backend:test', 'backend:build'],
  frontend: ['frontend:typecheck', 'frontend:build'],
};

const ESLINT_CONFIGS = ['.eslintrc', '.eslintrc.js', '.eslintrc.cjs', '.eslintrc.json', '.eslintrc.yml', 'eslint.config.js', 'eslint.config.mjs', 'eslint.config.cjs'];

/** Runs only allowlisted checks and reports honestly what did not run or does not exist. */
export class TestingAgent {
  constructor(private readonly root: string, private readonly runner: Runner) {}

  checksFor(areas: Area[]): string[] {
    const ids: string[] = [];
    for (const a of areas) for (const id of CHECKS[a]) if (!ids.includes(id)) ids.push(id);
    return ids;
  }

  /** True when the area has at least one test file. */
  hasTests(area: 'backend' | 'frontend'): boolean {
    const base = area === 'backend' ? path.join(this.root, 'backend', 'src') : path.join(this.root, 'frontend', 'packages');
    const pattern = /\.(spec|test)\.(ts|tsx|js|jsx)$/;
    const walk = (dir: string): boolean => {
      if (!fs.existsSync(dir)) return false;
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        if (e.name === 'node_modules' || e.name === 'dist') continue;
        const p = path.join(dir, e.name);
        if (e.isDirectory() ? walk(p) : pattern.test(e.name)) return true;
      }
      return false;
    };
    return walk(base);
  }

  hasEslintConfig(dir: 'backend' | 'frontend'): boolean {
    return ESLINT_CONFIGS.some((f) => fs.existsSync(path.join(this.root, dir, f)));
  }

  private info(id: string, status: CommandResult['status'], note: string): CommandResult {
    return { id, command: '-', status, exitCode: null, output: '', durationMs: 0, note };
  }

  validate(areas: Area[]): CommandResult[] {
    const results: CommandResult[] = [];
    for (const id of this.checksFor(areas)) {
      if (id === 'backend:test' && !this.hasTests('backend')) {
        results.push(this.info(id, 'NO_TESTS', 'No backend test files exist'));
        continue;
      }
      try {
        results.push(this.runner.run(id));
      } catch (e) {
        results.push(this.info(id, 'NOT_RUN', (e as Error).message));
      }
    }
    if (areas.includes('frontend') && !this.hasTests('frontend')) {
      results.push(this.info('info:frontend-tests', 'NO_TESTS', 'No frontend test framework or tests exist; validated by type check and build only'));
    }
    for (const dir of ['backend', 'frontend'] as const) {
      const touched = dir === 'backend' ? areas.some((a) => a !== 'frontend') : areas.includes('frontend');
      if (touched && !this.hasEslintConfig(dir)) {
        results.push(this.info(`info:${dir}-lint`, 'NOT_RUN', `No ESLint config in ${dir}/; lint skipped (npm run lint would also rewrite files with --fix)`));
      }
    }
    return results;
  }

  static failures(results: CommandResult[]): CommandResult[] {
    return results.filter((r) => !r.id.startsWith('info:') && (r.status === 'FAILED' || r.status === 'NOT_RUN'));
  }
}
