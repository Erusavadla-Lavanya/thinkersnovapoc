import { spawnSync } from 'child_process';
import * as path from 'path';

/** The only git operations GLOBAL AGENT uses. No push, merge, rebase or reset. */
export interface GitOps {
  isRepo(): boolean;
  hasCommits(): boolean;
  currentBranch(): string;
  isClean(): boolean;
  createBranch(name: string): void;
  commitAll(message: string): void;
  diffStat(base: string): string;
  changedFiles(base: string): string[];
}

const BRANCH = /^agent\/[a-z0-9-]{3,80}$/;

export class Git implements GitOps {
  constructor(private readonly root: string) {}

  private git(args: string[], allowFail = false): string {
    const res = spawnSync('git', args, { cwd: this.root, encoding: 'utf8' });
    if (res.status !== 0 && !allowFail) {
      throw new Error(`git ${args[0]} failed: ${(res.stderr || res.stdout || '').trim().slice(0, 300)}`);
    }
    return (res.stdout || '').trim();
  }

  isRepo(): boolean {
    const res = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: this.root, encoding: 'utf8' });
    if (res.status !== 0) return false;
    // Must be this repository, not a parent folder that happens to be a repo.
    return path.resolve(res.stdout.trim()).toLowerCase() === path.resolve(this.root).toLowerCase();
  }

  hasCommits(): boolean {
    return spawnSync('git', ['rev-parse', '--verify', 'HEAD'], { cwd: this.root }).status === 0;
  }

  currentBranch(): string {
    return this.git(['rev-parse', '--abbrev-ref', 'HEAD']);
  }

  isClean(): boolean {
    return this.git(['status', '--porcelain']) === '';
  }

  /** Creates and switches to a local agent/<id> branch. Refuses any other name. */
  createBranch(name: string): void {
    if (!BRANCH.test(name)) throw new Error(`Refusing branch name "${name}": must match agent/<id>`);
    this.git(['switch', '-c', name]);
  }

  /** Commits only on agent/* branches. */
  commitAll(message: string): void {
    const branch = this.currentBranch();
    if (!BRANCH.test(branch)) throw new Error(`Refusing to commit on "${branch}": only agent/* branches`);
    this.git(['add', '-A']);
    this.git(['commit', '-m', message, '--no-verify'], true);
  }

  diffStat(base: string): string {
    return this.git(['diff', '--stat', base], true);
  }

  changedFiles(base: string): string[] {
    return this.git(['diff', '--name-only', base], true).split(/\r?\n/).filter(Boolean);
  }
}
