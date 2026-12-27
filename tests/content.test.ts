import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import { TSA_CERTS } from '../src/consts.ts';
import { verdictSchema } from '../src/schemas/verdict.ts';

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, 'src/content');
const PUBLIC_DIR = path.join(ROOT, 'public');

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walk(full));
    } else if (entry.isFile()) {
      results.push(full);
    }
  }
  return results;
}

const rel = (filePath: string): string => path.relative(ROOT, filePath);

test('verdictSchema validates expected shapes and rejects invalid inputs', () => {
  const valid = verdictSchema.safeParse({
    status: 'correct',
    evaluatedAt: '2026-12-28',
    retroUrl: 'https://blog.yuzuru.me/notes/retro',
    note: 'verified',
  });
  assert.equal(valid.success, true);

  const invalidStatus = verdictSchema.safeParse({ status: 'unknown' });
  assert.equal(invalidStatus.success, false);

  const unknownKey = verdictSchema.safeParse({ status: 'pending', extra: true });
  assert.equal(unknownKey.success, false);
});

test('RFC 3161 .tsr seals match immutable content files', () => {
  const caCert = path.join(PUBLIC_DIR, TSA_CERTS.ca.replace(/^\//, ''));
  const tsaCert = path.join(PUBLIC_DIR, TSA_CERTS.tsa.replace(/^\//, ''));

  assert.equal(existsSync(caCert), true, `Missing TSA CA cert: ${rel(caCert)}`);
  assert.equal(existsSync(tsaCert), true, `Missing TSA cert: ${rel(tsaCert)}`);

  const tsrFiles = walk(CONTENT_DIR).filter((file) => file.endsWith('.tsr'));
  for (const tsrFile of tsrFiles) {
    const target = tsrFile.slice(0, -4);
    assert.equal(
      existsSync(target),
      true,
      `Orphan timestamp token "${rel(tsrFile)}" has no matching "${rel(target)}"`,
    );
    assert.doesNotThrow(
      () => {
        execFileSync(
          'openssl',
          [
            'ts',
            '-verify',
            '-data',
            target,
            '-in',
            tsrFile,
            '-CAfile',
            caCert,
            '-untrusted',
            tsaCert,
          ],
          { stdio: 'pipe' },
        );
      },
      `RFC 3161 verification failed for "${rel(target)}"; sealed entries are immutable`,
    );
  }
});

test('verdict.json files conform to verdictSchema', () => {
  const verdictFiles = walk(CONTENT_DIR).filter((file) => file.endsWith('verdict.json'));
  for (const file of verdictFiles) {
    const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'));
    const result = verdictSchema.safeParse(parsed);
    assert.equal(
      result.success,
      true,
      `"${rel(file)}" failed verdictSchema validation: ${result.success ? '' : result.error.message}`,
    );
  }
});
