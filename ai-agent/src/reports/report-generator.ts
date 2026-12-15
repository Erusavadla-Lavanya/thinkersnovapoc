import * as fs from 'fs';
import * as path from 'path';
import type { TaskRecord } from '../agents/types';
import { PathGuard } from '../safety/path-guard';
import { isRequiredCheck } from './status';

const FOLDER: Record<TaskRecord['type'], string> = {
  feature: 'context/reports/features',
  bug: 'context/reports/bug-fixes',
  review: 'context/reports/reviews',
  explain: 'context/reports/reviews',
};

const list = (items: string[], empty = 'None') => (items.length ? items.map((i) => `- ${i}`).join('\n') : empty);
const code = (s: string) => '```\n' + s.replace(/```/g, "'''").trim() + '\n```';

/** One plain-language paragraph a non-developer can read. */
export function plainSummary(rec: TaskRecord): string {
  const files = rec.changes.length;
  const req = rec.finalChecks.filter((c) => isRequiredCheck(c.id));
  const passed = req.filter((c) => c.status === 'PASSED').length;
  switch (rec.status) {
    case 'BLOCKED':
      return `GLOBAL AGENT stopped without finishing: ${rec.blockedReason}. ${files ? `${files} file(s) were changed on branch ${rec.branch} and can be inspected or discarded.` : 'No files were changed.'}`;
    case 'FAILED':
      return `The task failed${rec.error ? `: ${rec.error}` : ''}. ${files ? `${files} file(s) were touched.` : 'No usable change was produced.'}`;
    default:
      if (rec.type === 'review') return `Reviewed ${rec.contextFiles.filter((f) => !f.startsWith('context/')).length} source file(s) and found ${rec.reviewIssues.length} item(s) to look at. Nothing was changed.`;
      if (rec.type === 'explain') return 'Answered a question from the project context. Nothing was changed.';
      return `Changed ${files} file(s) on branch ${rec.branch}. ${passed} of ${req.length} required checks passed. Status: ${rec.status}.${rec.remainingIssues.length ? ' Some items still need a person to look at them (see Remaining issues).' : ''}`;
  }
}

export function renderReport(rec: TaskRecord): string {
  const created = rec.changes.filter((c) => c.kind === 'created').map((c) => `\`${c.path}\``);
  const modified = rec.changes.filter((c) => c.kind === 'modified').map((c) => `\`${c.path}\``);
  const checkRow = (c: TaskRecord['commands'][number]) =>
    `| ${c.id} | \`${c.command}\` | ${c.status} | ${c.exitCode ?? '-'} | ${Math.round(c.durationMs / 1000)}s | ${(c.note || '').replace(/\|/g, '/')} |`;
  const checksTable = (rows: TaskRecord['commands']) =>
    rows.length ? ['| Check | Command | Result | Exit | Time | Note |', '|---|---|---|---|---|---|', ...rows.map(checkRow)].join('\n') : 'No commands were run.';
  const failedOutputs = rec.finalChecks.filter((c) => c.status === 'FAILED' && c.output);
  const security = rec.reviewIssues.filter((i) => ['secrets', 'raw-sql-unsafe', 'missing-roles', 'untyped-body', 'controlhub'].includes(i.rule));
  const tenancy = rec.reviewIssues.filter((i) => ['tenant-from-request', 'tenant-filter'].includes(i.rule));
  const issueLine = (i: TaskRecord['reviewIssues'][number]) => `**${i.severity}** [${i.rule}] \`${i.file}\`: ${i.message}${i.resolved ? ' (resolved)' : ''}`;
  const build = rec.finalChecks.filter((c) => /build|typecheck/.test(c.id));
  const tests = rec.finalChecks.filter((c) => /test/.test(c.id));

  return `# Report card: ${rec.title}

| Field | Value |
|---|---|
| 1. Task ID | ${rec.taskId} |
| 2. Task name | ${rec.title} |
| 4. Task type | ${rec.type} |
| Started / finished | ${rec.startedAt} / ${rec.finishedAt ?? '-'} |
| Model | ${rec.model} |
| Branch | ${rec.branch ?? '-'} (from ${rec.baseBranch ?? '-'}) |
| Fix attempts | ${rec.fixAttempts} |
| **21. Final status** | **${rec.status}** |

## Summary (plain language)

${plainSummary(rec)}

## 3. User requirement

${rec.request}

## 5. Affected modules

${list((rec.analysis?.modules ?? []).map((m) => `${m} (context/modules/${m}.md)`))}

Areas: ${(rec.analysis?.areas ?? []).join(', ') || '-'}. Analysis by: ${rec.analysis?.source ?? '-'}.

## Plan

${rec.plan ? list(rec.plan.tasks.map((t) => `**${t.agent}**: ${t.description}`)) : 'No plan was produced.'}
${rec.plan?.needsApproval ? `\nNeeded approval because: ${rec.plan.approvalReasons.join('; ')}` : ''}

Expected outcomes:
${list(rec.plan?.expectedOutcomes ?? [])}

## 6. Files created

${list(created)}

## 7. Files modified

${list(modified)}
${rec.diffStat ? `\nGit diff summary:\n${code(rec.diffStat)}` : ''}

## 8. Database changes

${list(rec.databaseChanges)}

## 9. APIs created or modified

${list(rec.apiChanges)}

## 10. Implementation summary

${list(rec.implementationNotes)}
${rec.agentErrors.length ? `\nAgent errors:\n${list(rec.agentErrors)}` : ''}

## 11. Root cause (bugs)

${rec.type === 'bug' ? rec.plan?.rootCause || (rec.plan?.missingEvidence ? `Not identified. Missing evidence: ${rec.plan.missingEvidence}` : 'Not identified.') : 'Not applicable.'}

## 12. Tests executed (all runs, in order)

${checksTable(rec.commands)}

## 13. Test results (final)

${checksTable(tests)}

## 14. Build results (final)

${checksTable(build)}
${failedOutputs.length ? `\nFailure output (last lines):\n${failedOutputs.map((c) => `**${c.id}**\n${code(c.output.slice(-2500))}`).join('\n')}` : ''}

## 15. Code review results

${list(rec.reviewIssues.map(issueLine), 'No issues found.')}

## 16. Security review

${list(security.map(issueLine), 'Automated checks for secrets, unsafe raw SQL, missing @Roles, untyped bodies and controlhub/ access found nothing.')}

## 17. Tenant-isolation review

${list(tenancy.map(issueLine), 'Automated checks for tenantId taken from requests and for new tenant-owned models missing from the Prisma tenant filter found nothing.')}

## 18. Remaining issues

${list(rec.remainingIssues)}
${rec.blockedReason ? `\nBlocked: ${rec.blockedReason}` : ''}${rec.error ? `\nError: ${rec.error}` : ''}

## 19. Known limitations

${list(rec.limitations)}

## 20. Context documentation updated

${list(rec.contextUpdated)}

## Context used

${list(rec.contextFiles.map((f) => `\`${f}\``))}
`;
}

export function writeReport(rec: TaskRecord, guard: PathGuard): string {
  const rel = `${FOLDER[rec.type]}/${rec.taskId}-${rec.title}.md`;
  const abs = guard.assertWritable(rel, 'coordinator');
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, renderReport(rec));
  return rel;
}

/** One JSON line per task in ai-agent/memory/task-history.jsonl. */
export function appendHistory(rec: TaskRecord, guard: PathGuard): void {
  const abs = guard.assertWritable('ai-agent/memory/task-history.jsonl', 'coordinator');
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.appendFileSync(
    abs,
    JSON.stringify({ taskId: rec.taskId, type: rec.type, request: rec.request, status: rec.status, branch: rec.branch ?? null, report: rec.reportPath ?? null, finishedAt: rec.finishedAt }) + '\n',
  );
}
