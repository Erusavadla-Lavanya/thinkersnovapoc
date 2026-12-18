import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import { ServiceUnavailableException } from '@nestjs/common';

/**
 * Encryption at rest for PAN, Aadhaar and personal documents (AES-256-GCM).
 * DATA_ENCRYPTION_KEY = 32 random bytes in base64. Losing the key makes the stored data unreadable.
 */
function key(): Buffer | null {
  const raw = Buffer.from(process.env.DATA_ENCRYPTION_KEY || '', 'base64');
  return raw.length === 32 ? raw : null;
}

export const encryptionEnabled = () => key() !== null;

function requireKey(): Buffer {
  const value = key();
  if (!value) throw new ServiceUnavailableException('Encrypted storage is not set up yet (DATA_ENCRYPTION_KEY)');
  return value;
}

/** Layout: 12 bytes IV, 16 bytes auth tag, encrypted data. */
export function encryptBytes(plain: Buffer): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', requireKey(), iv);
  const data = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]);
}

export function decryptBytes(stored: Uint8Array): Buffer {
  const raw = Buffer.from(stored);
  const decipher = createDecipheriv('aes-256-gcm', requireKey(), raw.subarray(0, 12));
  decipher.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]);
}

export const encryptText = (plain: string) => encryptBytes(Buffer.from(plain, 'utf8')).toString('base64');
export const decryptText = (stored: string) => decryptBytes(Buffer.from(stored, 'base64')).toString('utf8');
