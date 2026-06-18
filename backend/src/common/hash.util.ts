import { createHash } from 'crypto';

/** One-way SHA-256 hash — used for IP addresses and email addresses. */
export function hashValue(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}
