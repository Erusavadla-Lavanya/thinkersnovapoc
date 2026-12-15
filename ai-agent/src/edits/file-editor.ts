import * as fs from 'fs';
import * as path from 'path';
import type { AgentConfig } from '../config';
import { PathGuard } from '../safety/path-guard';

export interface EditOp {
  path: string; // repo-relative
  action: 'create' | 'replace';
  content?: string; // create: full file content
  search?: string; // replace: exact text that must occur exactly once
  replace?: string;
}

export interface FileChange {
  path: string;
  kind: 'created' | 'modified';
  before: string; // '' for created files
  after: string;
}

export class EditError extends Error {}

/**
 * Applies model-proposed edits through the PathGuard and the agent's write scope,
 * and keeps a before/after record for review, reports and undo.
 */
export class FileEditor {
  private readonly changes = new Map<string, FileChange>();

  constructor(private readonly guard: PathGuard) {}

  apply(op: EditOp, scope: keyof AgentConfig['writeScopes']): FileChange {
    const rel = this.guard.relative(op.path);
    const abs = this.guard.assertWritable(rel, scope);
    const exists = fs.existsSync(abs);
    const before = exists ? fs.readFileSync(abs, 'utf8') : '';
    let after: string;
    if (op.action === 'create') {
      if (exists) throw new EditError(`${rel} already exists; use a replace edit`);
      if (typeof op.content !== 'string' || !op.content.length) throw new EditError(`create ${rel}: content is empty`);
      after = op.content;
    } else if (op.action === 'replace') {
      if (!exists) throw new EditError(`${rel} does not exist`);
      if (!op.search) throw new EditError(`replace ${rel}: search text is empty`);
      const count = before.split(op.search).length - 1;
      if (count !== 1) throw new EditError(`replace ${rel}: search text found ${count} times (must be exactly once)`);
      after = before.replace(op.search, () => op.replace ?? '');
    } else {
      throw new EditError(`Unknown edit action "${(op as EditOp).action}"`);
    }
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, after);
    const prior = this.changes.get(rel);
    const change: FileChange = {
      path: rel,
      kind: prior ? prior.kind : exists ? 'modified' : 'created',
      before: prior ? prior.before : before,
      after,
    };
    this.changes.set(rel, change);
    return change;
  }

  list(): FileChange[] {
    return [...this.changes.values()];
  }

  /** Restores every touched file to its original content (used when a task is abandoned). */
  revertAll(): void {
    for (const c of this.changes.values()) {
      const abs = this.guard.absolute(c.path);
      if (c.kind === 'created') fs.rmSync(abs, { force: true });
      else fs.writeFileSync(abs, c.before);
    }
    this.changes.clear();
  }
}

/** Lines present in `after` that were not in `before` (order-preserving, multiset aware). */
export function addedLines(before: string, after: string): string[] {
  const counts = new Map<string, number>();
  for (const l of before.split(/\r?\n/)) counts.set(l, (counts.get(l) || 0) + 1);
  const out: string[] = [];
  for (const l of after.split(/\r?\n/)) {
    const n = counts.get(l) || 0;
    if (n > 0) counts.set(l, n - 1);
    else out.push(l);
  }
  return out;
}
