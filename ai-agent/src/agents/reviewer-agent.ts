import * as fs from 'fs';
import * as path from 'path';
import { addedLines, FileChange } from '../edits/file-editor';
import type { LlmClient } from '../llm/llm-client';
import { parseJsonAnswer } from '../llm/llm-client';
import type { EditingAgentKind, ReviewIssue } from './types';

/** Models that are tenant-related but deliberately not in the automatic Prisma filter. */
const TENANT_FILTER_EXCEPTIONS = ['Company', 'TenantModule', 'SystemLog', 'KnowledgeDocument', 'DocumentChunk'];
const PRISMA_SERVICE = 'backend/src/prisma/prisma.service.ts';
const SCHEMA = 'backend/prisma/schema.prisma';

export function ownerOf(file: string): EditingAgentKind | 'none' {
  if (file === SCHEMA || file === PRISMA_SERVICE || file.startsWith('backend/prisma/')) return 'database';
  if (file.startsWith('backend/')) return 'backend';
  if (file.startsWith('frontend/')) return 'frontend';
  return 'none';
}

export interface Route {
  method: string;
  path: string;
  file: string;
}

/** Extracts "METHOD /prefix/sub" routes from a Nest controller source. */
export function extractRoutes(source: string, file: string): Route[] {
  const prefix = (source.match(/@Controller\(\s*['"`]([^'"`]*)['"`]\s*\)/) || [])[1] ?? '';
  const routes: Route[] = [];
  for (const m of source.matchAll(/@(Get|Post|Put|Patch|Delete)\(\s*(?:['"`]([^'"`]*)['"`])?\s*\)/g)) {
    const sub = m[2] ?? '';
    const full = `/${[prefix, sub].filter(Boolean).join('/')}`.replace(/\/+/g, '/');
    routes.push({ method: m[1].toUpperCase(), path: full.replace(/:[A-Za-z0-9_]+/g, ':param'), file });
  }
  return routes;
}

export function prismaModels(schema: string): Map<string, string> {
  const models = new Map<string, string>();
  for (const m of schema.matchAll(/^model\s+(\w+)\s*\{([\s\S]*?)^\}/gm)) models.set(m[1], m[2]);
  return models;
}

export function tenantScopedModels(prismaService: string): string[] {
  const m = prismaService.match(/tenantScopedModels\s*=\s*\[([^\]]*)\]/);
  return m ? [...m[1].matchAll(/['"](\w+)['"]/g)].map((x) => x[1]) : [];
}

const SECRET_PATTERNS: Array<[RegExp, string]> = [
  [/AKIA[0-9A-Z]{16}/, 'AWS access key id'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'private key'],
  [/(password|passwd|secret|api[_-]?key|access[_-]?token)\s*[:=]\s*['"][^'"\s]{8,}['"]/i, 'hard-coded credential'],
  [/postgres(ql)?:\/\/[^:\s'"]+:[^@\s'"]+@/i, 'database URL with password'],
];

export class ReviewerAgent {
  constructor(private readonly root: string, private readonly llm: LlmClient | null = null) {}

  private readRepo(rel: string): string {
    const abs = path.join(this.root, rel);
    return fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : '';
  }

  private allControllerRoutes(exclude: Set<string>): Route[] {
    const out: Route[] = [];
    const walk = (dir: string) => {
      const abs = path.join(this.root, dir);
      if (!fs.existsSync(abs)) return;
      for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
        const rel = `${dir}/${e.name}`;
        if (e.isDirectory()) walk(rel);
        else if (e.name.endsWith('.controller.ts') && !exclude.has(rel)) out.push(...extractRoutes(fs.readFileSync(path.join(this.root, rel), 'utf8'), rel));
      }
    };
    walk('backend/src');
    return out;
  }

  /** Deterministic checks over changed files. */
  staticReview(changes: FileChange[]): ReviewIssue[] {
    const issues: ReviewIssue[] = [];
    const add = (severity: ReviewIssue['severity'], rule: string, file: string, message: string) =>
      issues.push({ severity, rule, file, message, agent: ownerOf(file) });
    const changedPaths = new Set(changes.map((c) => c.path));

    for (const c of changes) {
      const added = addedLines(c.before, c.after);
      const isTest = /\.(spec|test)\.tsx?$/.test(c.path);

      if (c.path.toLowerCase().startsWith('controlhub/')) add('critical', 'controlhub', c.path, 'controlhub/ must never be changed');

      for (const line of added) {
        for (const [re, what] of SECRET_PATTERNS) {
          if (re.test(line)) add(isTest ? 'warning' : 'critical', 'secrets', c.path, `Possible ${what} in added code`);
        }
        if (/\b(body|dto|query|params|req\.body|req\.query)\??\.tenantId\b/.test(line)) {
          add('critical', 'tenant-from-request', c.path, 'tenantId must come from the signed-in user, never from the request');
        }
        if (/\$(queryRawUnsafe|executeRawUnsafe)\b/.test(line)) add('critical', 'raw-sql-unsafe', c.path, 'Unsafe raw SQL bypasses parameters and the tenant filter');
        if (/@Body\(\)\s+\w+\s*:\s*any\b/.test(line)) add('warning', 'untyped-body', c.path, 'Use a DTO class with class-validator instead of `any`');
        if (!isTest && /console\.log\(/.test(line)) add('info', 'console-log', c.path, 'console.log added');
        if (c.path.startsWith('frontend/packages/host/src/pages/') && /\bfetch\(/.test(line)) {
          add('warning', 'use-api-client', c.path, 'Use apiRequest from utils/api.ts instead of fetch');
        }
      }

      if (c.path.endsWith('.controller.ts')) {
        const lines = c.after.split(/\r?\n/);
        const addedSet = new Set(added);
        // @Roles/@Public on the class (directly above @Controller) covers every handler.
        const ctrlIdx = lines.findIndex((l) => /@Controller\(/.test(l));
        const classGuarded = ctrlIdx >= 0 && /@Roles\(|@Public\(/.test(lines.slice(Math.max(0, ctrlIdx - 3), ctrlIdx).join('\n'));
        lines.forEach((line, i) => {
          if (classGuarded || !addedSet.has(line) || !/@(Get|Post|Put|Patch|Delete)\(/.test(line)) return;
          const window = lines.slice(Math.max(0, i - 4), i + 1).join('\n');
          if (!/@Roles\(|@Public\(/.test(window)) add('warning', 'missing-roles', c.path, `Handler at line ${i + 1} has no @Roles or @Public`);
        });
        const before = new Set(extractRoutes(c.before, c.path).map((r) => `${r.method} ${r.path}`));
        const others = this.allControllerRoutes(changedPaths);
        const own = extractRoutes(c.after, c.path);
        const seen = new Set<string>();
        for (const r of own) {
          const key = `${r.method} ${r.path}`;
          if (seen.has(key) && !before.has(key)) add('critical', 'duplicate-route', c.path, `${key} is declared twice`);
          seen.add(key);
          const dup = others.find((o) => o.method === r.method && o.path === r.path);
          if (dup && !before.has(key)) add('critical', 'duplicate-route', c.path, `${key} already exists in ${dup.file}`);
        }
      }

      if (c.path === SCHEMA) {
        const beforeModels = prismaModels(c.before);
        const afterModels = prismaModels(c.after);
        for (const [name, body] of beforeModels) {
          if (!afterModels.has(name)) {
            add('critical', 'destructive-schema', c.path, `Model ${name} removed (needs human approval)`);
            continue;
          }
          const fields = (b: string) => new Set([...b.matchAll(/^\s*(\w+)\s+\w/gm)].map((m) => m[1]).filter((f) => !f.startsWith('@')));
          const afterFields = fields(afterModels.get(name)!);
          for (const f of fields(body)) if (!afterFields.has(f)) add('critical', 'destructive-schema', c.path, `Field ${name}.${f} removed or renamed (needs human approval)`);
        }
        const service = changes.find((x) => x.path === PRISMA_SERVICE)?.after ?? this.readRepo(PRISMA_SERVICE);
        const scoped = tenantScopedModels(service);
        for (const [name, body] of afterModels) {
          if (beforeModels.has(name) || TENANT_FILTER_EXCEPTIONS.includes(name)) continue;
          if (/^\s*tenantId\s/m.test(body) && !scoped.includes(name)) {
            issues.push({ severity: 'critical', rule: 'tenant-filter', file: c.path, agent: 'database', message: `New model ${name} has tenantId but is not in tenantScopedModels in ${PRISMA_SERVICE}` });
          }
        }
      }
    }
    return issues;
  }

  /** Optional model review on top of the deterministic checks. */
  async modelReview(changes: FileChange[], context: string): Promise<ReviewIssue[]> {
    if (!this.llm || changes.length === 0) return [];
    const diff = changes
      .map((c) => `--- ${c.path} (${c.kind})\n+ ${addedLines(c.before, c.after).join('\n+ ')}`)
      .join('\n\n')
      .slice(0, 40000);
    const answer = await this.llm.chat([
      {
        role: 'system',
        content:
          'You are the Reviewer Agent for a NestJS + Prisma + React multi-tenant HRMS. Review added code for incorrect business logic, security, tenant isolation, duplicated code, broken integrations, type errors and API compatibility. Reply with JSON only: {"issues":[{"severity":"critical|warning|info","file":"repo/relative/path","message":"..."}]}. Use critical only for real defects.',
      },
      { role: 'user', content: `PROJECT CONTEXT:\n${context.slice(0, 20000)}\n\nCHANGES (added lines):\n${diff}` },
    ]);
    const parsed = parseJsonAnswer<{ issues?: Array<{ severity?: string; file?: string; message?: string }> }>(answer);
    return (parsed.issues || [])
      .filter((i) => i.message && i.file)
      .map((i) => ({
        severity: (['critical', 'warning', 'info'].includes(i.severity || '') ? i.severity : 'warning') as ReviewIssue['severity'],
        rule: 'model-review',
        file: i.file!,
        message: i.message!,
        agent: ownerOf(i.file!),
      }));
  }

  async review(changes: FileChange[], context = ''): Promise<ReviewIssue[]> {
    const issues = this.staticReview(changes);
    try {
      issues.push(...(await this.modelReview(changes, context)));
    } catch (e) {
      issues.push({ severity: 'info', rule: 'model-review', file: '-', message: `Model review skipped: ${(e as Error).message}`, agent: 'none' });
    }
    return issues;
  }
}
