import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { TSA_CERTS } from '../consts.ts';

/** RFC 3161 state of a source file. Only `verified` may show the red dot. */
export type Seal =
  | { state: 'verified'; time: Date; sha256: string }
  | { state: 'failed'; sha256: string }
  | { state: 'none'; sha256: string };

export const tokenPath = (file: string): string => `${file}.tsr`;

const cert = (url: string): string => path.join(process.cwd(), 'public', url);

const openssl = (args: string[]): string =>
  execFileSync('openssl', ['ts', ...args], { encoding: 'utf8', stdio: 'pipe' });

/** Throws when the token does not match the file or does not chain to the TSA certificate. */
export function verifyToken(file: string): void {
  openssl([
    '-verify',
    '-data',
    file,
    '-in',
    tokenPath(file),
    '-CAfile',
    cert(TSA_CERTS.ca),
    '-untrusted',
    cert(TSA_CERTS.tsa),
  ]);
}

export function parseTokenTime(replyText: string): Date {
  const stamp = /^Time stamp: (.+)$/m.exec(replyText)?.[1];
  const time = new Date(stamp ?? Number.NaN);
  if (Number.isNaN(time.getTime())) throw new Error(`No time stamp in token: ${replyText}`);
  return time;
}

export function readSeal(file: string): Seal {
  const sha256 = createHash('sha256').update(readFileSync(file)).digest('hex');
  if (!existsSync(tokenPath(file))) return { state: 'none', sha256 };
  try {
    verifyToken(file);
  } catch {
    return { state: 'failed', sha256 };
  }
  const time = parseTokenTime(openssl(['-reply', '-in', tokenPath(file), '-text']));
  return { state: 'verified', time, sha256 };
}
