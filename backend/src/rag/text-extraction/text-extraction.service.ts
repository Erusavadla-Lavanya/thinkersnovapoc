import { Injectable } from '@nestjs/common';

@Injectable()
export class TextExtractionService {
  /**
   * Normalizes raw text or buffer content into clean, searchable text.
   */
  extractAndNormalize(raw: string | Buffer): string {
    const text = Buffer.isBuffer(raw) ? raw.toString('utf8') : raw;
    return text
      .replace(/\r\n/g, '\n')
      .replace(/\t+/g, ' ')
      .replace(/[ ]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }
}

