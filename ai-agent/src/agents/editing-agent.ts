import * as fs from 'fs';
import * as path from 'path';
import { agentDir } from '../config';
import { EditError, EditOp, FileChange, FileEditor } from '../edits/file-editor';
import type { LlmClient } from '../llm/llm-client';
import { parseJsonAnswer } from '../llm/llm-client';
import { PathDeniedError, PathGuard } from '../safety/path-guard';
import type { EditingAgentKind, PlanTask } from './types';

export interface AgentResult {
  changes: FileChange[];
  notes: string;
  errors: string[];
}

export function loadPrompt(name: string, dir = agentDir()): string {
  return fs.readFileSync(path.join(dir, 'prompts', `${name}.md`), 'utf8');
}

/**
 * Backend, Frontend and Database agents share this loop: build a prompt from the
 * task, the targeted context and the current content of the files involved; ask the
 * model for JSON edits; apply them inside the agent's write scope only.
 */
export class EditingAgent {
  constructor(
    readonly kind: EditingAgentKind,
    private readonly llm: LlmClient,
    private readonly editor: FileEditor,
    private readonly guard: PathGuard,
    private readonly rolePrompt = loadPrompt(kind),
    private readonly formatPrompt = loadPrompt('edit-format'),
  ) {}

  /** Current text of the files a task names (only readable, existing files). */
  private filesBlock(files: string[]): string {
    const out: string[] = [];
    for (const f of [...new Set(files)]) {
      if (!this.guard.canRead(f)) continue;
      const abs = this.guard.absolute(f);
      if (fs.existsSync(abs) && fs.statSync(abs).isFile()) out.push(`=== CURRENT FILE: ${this.guard.relative(f)} ===\n${fs.readFileSync(abs, 'utf8')}`);
    }
    return out.join('\n\n');
  }

  private async askAndApply(userPrompt: string): Promise<AgentResult> {
    const answer = await this.llm.chat([
      { role: 'system', content: `${this.rolePrompt}\n\n${this.formatPrompt}` },
      { role: 'user', content: userPrompt },
    ]);
    const result: AgentResult = { changes: [], notes: '', errors: [] };
    let parsed: { edits?: EditOp[]; notes?: string };
    try {
      parsed = parseJsonAnswer(answer);
    } catch (e) {
      result.errors.push(`${this.kind} agent: unreadable model answer (${(e as Error).message})`);
      return result;
    }
    result.notes = parsed.notes || '';
    for (const op of parsed.edits || []) {
      try {
        result.changes.push(this.editor.apply(op, this.kind));
      } catch (e) {
        if (e instanceof EditError || e instanceof PathDeniedError) result.errors.push(`${this.kind} agent: ${e.message}`);
        else throw e;
      }
    }
    return result;
  }

  implement(task: PlanTask, request: string, context: string): Promise<AgentResult> {
    return this.askAndApply(
      [
        `DEVELOPER REQUEST:\n${request}`,
        `YOUR TASK:\n${task.description}`,
        `PROJECT CONTEXT:\n${context}`,
        this.filesBlock(task.files),
      ].filter(Boolean).join('\n\n'),
    );
  }

  /** Second chance after failing checks or review findings. */
  fix(problems: string, request: string, context: string, files: string[]): Promise<AgentResult> {
    return this.askAndApply(
      [
        `DEVELOPER REQUEST:\n${request}`,
        `PROBLEMS TO FIX (from checks and code review). Fix the root cause, change nothing unrelated:\n${problems}`,
        `PROJECT CONTEXT:\n${context}`,
        this.filesBlock(files),
      ].join('\n\n'),
    );
  }
}
