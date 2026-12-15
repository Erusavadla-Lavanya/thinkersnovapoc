import { Injectable } from '@nestjs/common';

@Injectable()
export class ChunkingService {
  /**
   * Splits normalized text into overlapping chunks for embedding.
   */
  chunkText(text: string, maxChars = 600, overlapChars = 100): string[] {
    const cleaned = text.trim();
    if (!cleaned) return [];
    if (cleaned.length <= maxChars) return [cleaned];

    const chunks: string[] = [];
    let start = 0;
    while (start < cleaned.length) {
      const end = Math.min(start + maxChars, cleaned.length);
      chunks.push(cleaned.slice(start, end).trim());
      if (end >= cleaned.length) break;
      start = Math.max(0, end - overlapChars);
    }
    return chunks;
  }
}

