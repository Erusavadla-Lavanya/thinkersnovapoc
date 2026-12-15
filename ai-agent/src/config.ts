import * as fs from 'fs';
import * as path from 'path';

export interface CommandSpec {
  cwd: string;
  cmd: string;
  args: string[];
  area: 'backend' | 'frontend' | 'database';
}

export interface AgentConfig {
  maxFixAttempts: number;
  contextBudgetChars: number;
  commandTimeoutMs: number;
  branchPrefix: string;
  deny: { dirs: string[]; fileNames: string[]; extensions: string[] };
  writeScopes: Record<'backend' | 'frontend' | 'database' | 'coordinator', string[]>;
  commands: Record<string, CommandSpec>;
}

export interface ModelSettings {
  baseUrl: string;
  apiKey: string;
  model: string;
}

/** ai-agent/ folder (works from src/ and from dist/src/). */
export function agentDir(): string {
  let dir = __dirname;
  while (!fs.existsSync(path.join(dir, 'config', 'agent.config.json'))) {
    const parent = path.dirname(dir);
    if (parent === dir) throw new Error('Cannot locate ai-agent/config/agent.config.json');
    dir = parent;
  }
  return dir;
}

/** Repository root = parent of ai-agent/. */
export function repoRoot(): string {
  return path.dirname(agentDir());
}

export function loadConfig(dir = agentDir()): AgentConfig {
  return JSON.parse(fs.readFileSync(path.join(dir, 'config', 'agent.config.json'), 'utf8'));
}

/**
 * Reads AGENT_AI_* from the process environment, then ai-agent/.env.
 * Only these three keys are read; the values are never logged or written to reports.
 */
export function loadModelSettings(dir = agentDir(), env: NodeJS.ProcessEnv = process.env): ModelSettings | null {
  const fromFile: Record<string, string> = {};
  const file = path.join(dir, '.env');
  if (fs.existsSync(file)) {
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*(AGENT_AI_BASE_URL|AGENT_AI_API_KEY|AGENT_AI_MODEL)\s*=\s*(.*)\s*$/);
      if (m) fromFile[m[1]] = m[2].trim().replace(/^"(.*)"$/, '$1');
    }
  }
  const get = (k: string) => (env[k] ?? fromFile[k] ?? '').trim();
  const baseUrl = get('AGENT_AI_BASE_URL');
  const model = get('AGENT_AI_MODEL');
  if (!baseUrl || !model) return null; // API key may be empty for local servers
  return { baseUrl: baseUrl.replace(/\/$/, ''), apiKey: get('AGENT_AI_API_KEY'), model };
}
