import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import { TSA_CERTS } from '../src/consts.ts';
import { fragmentsOf, type Sealable, verifyToken, wholeFile } from '../src/lib/seal.ts';
import { parseEntryPath } from '../src/lib/text.ts';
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

test('content files follow <no>/<locale>.md(x) addressing', () => {
  for (const file of walk(CONTENT_DIR)) {
    if (/\.mdx?$/.test(file)) {
      assert.doesNotThrow(() => parseEntryPath(rel(file)));
    }
  }
});

test('verdictSchema validates expected shapes and rejects invalid inputs', () => {
  const valid = verdictSchema.safeParse({
    status: 'correct',
    evaluatedAt: '2026-12-28',
    retroUrl: 'https://blog.yuzuru.me/zh-cn/notes/001/',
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

  const files = walk(CONTENT_DIR);
  const sealable: Sealable[] = [];
  for (const file of files) {
    if (/\.mdx?$/.test(file)) sealable.push(wholeFile(file), ...fragmentsOf(file).values());
  }

  for (const token of files.filter((file) => file.endsWith('.tsr'))) {
    const item = sealable.find((candidate) => candidate.token === token);
    assert.ok(item, `Timestamp token "${rel(token)}" has no matching file or <Sealed> fragment`);
    assert.doesNotThrow(
      () => verifyToken(item),
      `RFC 3161 verification failed for "${rel(token)}"; sealed text is immutable`,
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
