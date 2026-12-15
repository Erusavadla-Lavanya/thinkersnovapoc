import * as path from 'path';
import type { AgentConfig } from '../config';

export class PathDeniedError extends Error {
  constructor(public readonly target: string, reason: string) {
    super(`Access denied to "${target}": ${reason}`);
  }
}

/**
 * Enforces what GLOBAL AGENT may read and write.
 * Every file access in the agent goes through this class.
 */
export class PathGuard {
  private readonly root: string;

  constructor(root: string, private readonly config: Pick<AgentConfig, 'deny' | 'writeScopes'>) {
    this.root = path.resolve(root);
  }

  /** Repo-relative path with forward slashes. Throws when outside the repository. */
  relative(target: string): string {
    const abs = path.resolve(this.root, target);
    const rel = path.relative(this.root, abs);
    if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) {
      throw new PathDeniedError(target, 'outside the repository');
    }
    return rel.split(path.sep).join('/');
  }

  absolute(target: string): string {
    return path.join(this.root, this.relative(target));
  }

  /** Reason the path may not be read, or null when it may. */
  readDenial(target: string): string | null {
    let rel: string;
    try {
      rel = this.relative(target);
    } catch (e) {
      return (e as Error).message;
    }
    const parts = rel.split('/');
    const lowerParts = parts.map((p) => p.toLowerCase());
    if (lowerParts[0] === 'controlhub') return 'controlhub/ is out of scope';
    const deniedDir = lowerParts.slice(0, -1).find((p) => this.config.deny.dirs.map((d) => d.toLowerCase()).includes(p));
    if (deniedDir) return `inside excluded folder "${deniedDir}"`;
    const name = lowerParts[lowerParts.length - 1];
    if (name.startsWith('.env') && name !== '.env.example') return 'environment files may hold secrets';
    if (this.config.deny.fileNames.map((f) => f.toLowerCase()).includes(name)) return 'excluded file';
    const ext = path.extname(name);
    if (ext && this.config.deny.extensions.includes(ext)) return `excluded file type ${ext}`;
    return null;
  }

  canRead(target: string): boolean {
    return this.readDenial(target) === null;
  }

  assertReadable(target: string): string {
    const reason = this.readDenial(target);
    if (reason) throw new PathDeniedError(target, reason);
    return this.absolute(target);
  }

  /** Writable = readable, not under deploy/ or .github, and inside the scope given. */
  assertWritable(target: string, scope: keyof AgentConfig['writeScopes']): string {
    const abs = this.assertReadable(target);
    const rel = this.relative(target);
    if (rel.startsWith('deploy/')) throw new PathDeniedError(target, 'deploy/ changes need human approval');
    if (rel.includes('/.github/') || rel.startsWith('.github/')) throw new PathDeniedError(target, 'CI changes need human approval');
    const allowed = this.config.writeScopes[scope] || [];
    const ok = allowed.some((prefix) => (prefix.endsWith('/') ? rel.startsWith(prefix) : rel === prefix));
    if (!ok) throw new PathDeniedError(target, `outside the ${scope} agent's write scope (${allowed.join(', ')})`);
    return abs;
  }
}
