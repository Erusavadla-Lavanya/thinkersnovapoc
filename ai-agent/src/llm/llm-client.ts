import type { ModelSettings } from '../config';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/** Anything that can answer a chat prompt. Tests inject a fake. */
export interface LlmClient {
  readonly name: string;
  chat(messages: ChatMessage[]): Promise<string>;
}

/** OpenAI-compatible /chat/completions client (hosted or local servers). */
export class OpenAiCompatibleClient implements LlmClient {
  readonly name: string;

  constructor(private readonly settings: ModelSettings, private readonly timeoutMs = 300000) {
    this.name = settings.model;
  }

  async chat(messages: ChatMessage[]): Promise<string> {
    const res = await fetch(`${this.settings.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(this.settings.apiKey ? { Authorization: `Bearer ${this.settings.apiKey}` } : {}),
      },
      body: JSON.stringify({ model: this.settings.model, messages, temperature: 0.1 }),
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    if (!res.ok) {
      // Do not echo request headers or settings; status and a short body are enough.
      throw new Error(`Model request failed: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
    }
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const content = data.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) throw new Error('Model returned an empty answer');
    return content;
  }
}

/** Extracts the first JSON object from a model answer (handles ```json fences and extra prose). */
export function parseJsonAnswer<T>(answer: string): T {
  const fenced = answer.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : answer;
  const start = body.indexOf('{');
  const end = body.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('Model answer contained no JSON object');
  return JSON.parse(body.slice(start, end + 1)) as T;
}
