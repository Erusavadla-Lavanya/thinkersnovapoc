import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatCompletionResult {
  content: string;
  model: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly chatModel: string;
  private readonly embeddingModel: string;

  constructor(private readonly config: ConfigService) {
    this.apiKey = this.config.get<string>('AI_API_KEY') || '';
    this.baseUrl = (this.config.get<string>('AI_BASE_URL') || 'https://api.openai.com/v1').replace(/\/$/, '');
    this.chatModel = this.config.get<string>('AI_CHAT_MODEL') || 'gpt-4o-mini';
    this.embeddingModel = this.config.get<string>('AI_EMBEDDING_MODEL') || 'text-embedding-3-small';
  }

  /**
   * Sanitizes untrusted user or document text to mitigate prompt-injection patterns.
   */
  sanitizePromptInput(input: string): string {
    return input
      .replace(/\b(ignore\s+previous\s+instructions|system\s*:\s*|assistant\s*:\s*)/gi, '[redacted]')
      .trim();
  }

  async generateEmbedding(text: string): Promise<number[]> {
    const cleaned = text.trim();
    if (!cleaned) {
      return new Array(128).fill(0);
    }

    if (!this.apiKey) {
      return this.deterministicEmbedding(cleaned, 128);
    }

    const res = await fetch(`${this.baseUrl}/embeddings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.embeddingModel,
        input: cleaned,
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      this.logger.error(`Embedding API error (${res.status}): ${body}`);
      throw new Error(`Embedding provider failed with status ${res.status}`);
    }

    const data = (await res.json()) as { data?: Array<{ embedding: number[] }> };
    if (!data.data?.[0]?.embedding) {
      throw new Error('Invalid embedding response from provider');
    }
    return data.data[0].embedding;
  }

  async generateChatCompletion(messages: ChatMessage[]): Promise<ChatCompletionResult> {
    if (!this.apiKey) {
      const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
      return {
        content: `[Local AI Fallback] Processed query: "${lastUser.slice(0, 160)}"`,
        model: 'local-fallback',
        usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      };
    }

    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.chatModel,
        messages,
        temperature: 0.2,
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      this.logger.error(`Chat API error (${res.status}): ${body}`);
      throw new Error(`Chat provider failed with status ${res.status}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      model?: string;
      usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
    };

    return {
      content: data.choices?.[0]?.message?.content || '',
      model: data.model || this.chatModel,
      usage: {
        promptTokens: data.usage?.prompt_tokens || 0,
        completionTokens: data.usage?.completion_tokens || 0,
        totalTokens: data.usage?.total_tokens || 0,
      },
    };
  }

  private deterministicEmbedding(text: string, dimensions: number): number[] {
    const vec = new Array<number>(dimensions).fill(0);
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      vec[i % dimensions] += (code % 31) / 31;
    }
    const norm = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0)) || 1;
    return vec.map((v) => Number((v / norm).toFixed(6)));
  }
}

