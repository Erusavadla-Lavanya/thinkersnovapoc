import * as fs from 'fs';
import * as path from 'path';
import { PathGuard } from '../safety/path-guard';

export type Area = 'backend' | 'frontend' | 'database';

export interface DocHeader {
  lastVerified: string | null; // YYYY-MM-DD
  sources: string[];
}

export interface ContextItem {
  path: string; // repo-relative
  kind: 'doc' | 'source';
  content: string;
}

export interface RetrievedContext {
  modules: string[];
  items: ContextItem[];
  skipped: string[]; // left out because of the size budget or the path guard
  usedChars: number;
}

export type DocHealth = 'fresh' | 'stale' | 'invalid';

export interface DocHealthEntry {
  path: string;
  health: DocHealth;
  problems: string[];
}

const CONTEXT_DIR = 'context';
const ALWAYS = ['context/README.md', 'context/project-overview.md'];
const BY_AREA: Record<Area, string[]> = {
  backend: ['context/backend-architecture.md', 'context/authorization-and-tenancy.md', 'context/api-reference.md', 'context/coding-standards.md'],
  frontend: ['context/frontend-architecture.md', 'context/frontend-flows.md', 'context/coding-standards.md'],
  database: ['context/database-schema.md', 'context/authorization-and-tenancy.md'],
};

/**
 * Targeted retrieval over context/ plus the source files each doc names.
 * Never loads the whole repository; every read goes through the PathGuard.
 */
export class ContextEngine {
  constructor(private readonly root: string, private readonly guard: PathGuard) {}

  read(rel: string): string {
    return fs.readFileSync(this.guard.assertReadable(rel), 'utf8');
  }

  exists(rel: string): boolean {
    return this.guard.canRead(rel) && fs.existsSync(path.join(this.root, rel));
  }

  static parseHeader(markdown: string): DocHeader {
    const verified = markdown.match(/^>\s*Last verified:\s*(\d{4}-\d{2}-\d{2})/m);
    const sources = markdown.match(/^>\s*Sources:\s*(.+)$/m);
    return {
      lastVerified: verified ? verified[1] : null,
      sources: sources ? sources[1].split(',').map((s) => s.trim().replace(/`/g, '')).filter(Boolean) : [],
    };
  }

  /** Module names that have a context/modules/<name>.md file. */
  listModules(): string[] {
    const dir = path.join(this.root, CONTEXT_DIR, 'modules');
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, '')).sort();
  }

  keywords(moduleName: string): string[] {
    const doc = this.read(`${CONTEXT_DIR}/modules/${moduleName}.md`);
    const line = doc.match(/^\*\*Keywords:\*\*\s*(.+)$/m);
    const words = line ? line[1].split(',').map((k) => k.trim().toLowerCase()).filter(Boolean) : [];
    return [moduleName.toLowerCase(), ...words];
  }

  /** Scores each module by keyword hits in the request; returns the best matches. */
  detectModules(request: string): string[] {
    const text = ` ${request.toLowerCase().replace(/[^a-z0-9 -]/g, ' ')} `;
    const scored = this.listModules()
      .map((m) => ({
        m,
        score: this.keywords(m).reduce((s, k) => (text.includes(` ${k} `) || text.includes(` ${k}s `) ? s + (k.includes(' ') ? 2 : 1) : s), 0),
      }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || a.m.localeCompare(b.m));
    if (scored.length === 0) return [];
    const top = scored[0].score;
    return scored.filter((x) => x.score >= Math.max(1, top / 2)).map((x) => x.m).slice(0, 3);
  }

  /**
   * Loads, in order: README and overview, module docs, area docs, then the source files the
   * module docs list, until the character budget is used.
   */
  retrieve(request: string, areas: Area[], budgetChars: number, modules?: string[]): RetrievedContext {
    const mods = modules && modules.length ? modules : this.detectModules(request);
    const docPaths = [
      ...ALWAYS,
      ...mods.map((m) => `${CONTEXT_DIR}/modules/${m}.md`),
      ...areas.flatMap((a) => BY_AREA[a]),
    ];
    const sourcePaths: string[] = [];
    for (const m of mods) {
      const p = `${CONTEXT_DIR}/modules/${m}.md`;
      if (this.exists(p)) sourcePaths.push(...ContextEngine.parseHeader(this.read(p)).sources);
    }
    const result: RetrievedContext = { modules: mods, items: [], skipped: [], usedChars: 0 };
    const seen = new Set<string>();
    const add = (rel: string, kind: ContextItem['kind']) => {
      if (seen.has(rel)) return;
      seen.add(rel);
      if (!this.exists(rel)) {
        result.skipped.push(`${rel} (missing or not readable)`);
        return;
      }
      const content = this.read(rel);
      if (result.usedChars + content.length > budgetChars) {
        result.skipped.push(`${rel} (size budget)`);
        return;
      }
      result.items.push({ path: rel, kind, content });
      result.usedChars += content.length;
    };
    docPaths.forEach((p) => add(p, 'doc'));
    sourcePaths.forEach((p) => add(p, 'source'));
    return result;
  }

  /** Renders retrieved context for a model prompt. */
  static render(ctx: RetrievedContext): string {
    return ctx.items.map((i) => `=== ${i.kind.toUpperCase()}: ${i.path} ===\n${i.content}`).join('\n\n');
  }

  /** Every markdown file under context/ except reports. */
  listDocs(): string[] {
    const out: string[] = [];
    const walk = (rel: string) => {
      for (const e of fs.readdirSync(path.join(this.root, rel), { withFileTypes: true })) {
        const child = `${rel}/${e.name}`;
        if (e.isDirectory() && child !== `${CONTEXT_DIR}/reports`) walk(child);
        else if (e.isFile() && e.name.endsWith('.md')) out.push(child);
      }
    };
    if (fs.existsSync(path.join(this.root, CONTEXT_DIR))) walk(CONTEXT_DIR);
    return out.sort();
  }

  /**
   * A doc is stale when a listed source changed after its "Last verified" day, and invalid when
   * the header is missing or a listed source no longer exists.
   */
  checkHealth(): DocHealthEntry[] {
    return this.listDocs().map((doc) => {
      const header = ContextEngine.parseHeader(this.read(doc));
      const problems: string[] = [];
      let health: DocHealth = 'fresh';
      if (!header.lastVerified) {
        problems.push('missing "Last verified" line');
        health = 'invalid';
      }
      if (header.sources.length === 0) {
        problems.push('missing "Sources" line');
        health = 'invalid';
      }
      const verifiedEnd = header.lastVerified ? new Date(`${header.lastVerified}T23:59:59`).getTime() : 0;
      for (const src of header.sources) {
        if (!this.guard.canRead(src)) {
          problems.push(`source ${src} is outside the readable area`);
          health = 'invalid';
          continue;
        }
        const abs = path.join(this.root, src);
        if (!fs.existsSync(abs)) {
          problems.push(`source ${src} no longer exists`);
          health = 'invalid';
        } else if (header.lastVerified && fs.statSync(abs).mtimeMs > verifiedEnd) {
          problems.push(`source ${src} changed after ${header.lastVerified}`);
          if (health === 'fresh') health = 'stale';
        }
      }
      return { path: doc, health, problems };
    });
  }

  /** Appends a dated entry to context/decisions/implementation-decisions.md. */
  recordDecision(title: string, body: string, date = new Date()): string {
    const rel = `${CONTEXT_DIR}/decisions/implementation-decisions.md`;
    const abs = this.guard.assertWritable(rel, 'coordinator');
    fs.appendFileSync(abs, `\n## ${date.toISOString().slice(0, 10)}: ${title}\n\n${body.trim()}\n`);
    return rel;
  }

  /** Appends a row to the known-issues table. */
  recordKnownIssue(area: string, issue: string, impact: string): string {
    const rel = `${CONTEXT_DIR}/known-issues.md`;
    const abs = this.guard.assertWritable(rel, 'coordinator');
    const text = fs.readFileSync(abs, 'utf8');
    const ids = [...text.matchAll(/\| KI-(\d+) \|/g)].map((m) => Number(m[1]));
    const next = `KI-${String((ids.length ? Math.max(...ids) : 0) + 1).padStart(3, '0')}`;
    const clean = (s: string) => s.replace(/\|/g, '/').replace(/\r?\n/g, ' ');
    fs.writeFileSync(abs, `${text.replace(/\s*$/, '')}\n| ${next} | ${clean(area)} | ${clean(issue)} | ${clean(impact)} |\n`);
    return next;
  }
}
