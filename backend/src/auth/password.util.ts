import { randomBytes } from 'crypto';

/**
 * Generates a strong temporary password that satisfies the default Cognito
 * password policy (upper, lower, digit, symbol, length >= 8).
 */
export function generateTemporaryPassword(): string {
  const core = randomBytes(12).toString('base64url');
  return `${core}Aa1!`;
}
