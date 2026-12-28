import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { TSA_CERTS } from '../consts.ts';
import { fragments } from './fragment.ts';

/** Bytes that can carry an RFC 3161 token, and where that token lives. */
export type Sealable = { data: Buffer; token: string };

/** RFC 3161 state of those bytes. Only `verified` may show the red dot. */
export type Seal =
  | { state: 'verified'; time: Date; sha256: string }
  | { state: 'failed'; sha256: string }
  | { state: 'none'; sha256: string };

/** A whole file; its token is `<file>.tsr`. */
export const wholeFile = (file: string): Sealable => ({
  data: readFileSync(file),
  token: `${file}.tsr`,
});

/** Each `<Sealed id="…">` in an `.mdx` file; the token of `017.mdx` is `017.<id>.tsr`. */
export function fragmentsOf(file: string): Map<string, Sealable> {
  if (path.extname(file) !== '.mdx') return new Map();
  const stem = file.slice(0, -'.mdx'.length);
  return new Map(
    [...fragments(readFileSync(file, 'utf8'))].map(([id, text]) => [
      id,
      { data: Buffer.from(text), token: `${stem}.${id}.tsr` },
    ]),
  );
}

const cert = (url: string): string => path.join(process.cwd(), 'public', url);

const openssl = (args: string[]): string =>
  execFileSync('openssl', ['ts', ...args], { encoding: 'utf8', stdio: 'pipe' });

/** Throws when the token does not match the bytes or does not chain to the TSA certificate. */
export function verifyToken({ data, token }: Sealable): void {
  const dir = mkdtempSync(path.join(tmpdir(), 'seal-'));
  try {
    const file = path.join(dir, 'data');
    writeFileSync(file, data);
    openssl([
      '-verify',
      '-data',
      file,
      '-in',
      token,
      '-CAfile',
      cert(TSA_CERTS.ca),
      '-untrusted',
      cert(TSA_CERTS.tsa),
    ]);
  } finally {
    rmSync(dir, { recursive: true });
  }
}

export function parseTokenTime(replyText: string): Date {
  const stamp = /^Time stamp: (.+)$/m.exec(replyText)?.[1];
  const time = new Date(stamp ?? Number.NaN);
  if (Number.isNaN(time.getTime())) throw new Error(`No time stamp in token: ${replyText}`);
  return time;
}

export function readSeal(item: Sealable): Seal {
  const sha256 = createHash('sha256').update(item.data).digest('hex');
  if (!existsSync(item.token)) return { state: 'none', sha256 };
  try {
    verifyToken(item);
  } catch {
    return { state: 'failed', sha256 };
  }
  const time = parseTokenTime(openssl(['-reply', '-in', item.token, '-text']));
  return { state: 'verified', time, sha256 };
}
