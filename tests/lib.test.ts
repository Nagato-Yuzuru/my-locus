import assert from 'node:assert/strict';
import test from 'node:test';

import { parseTokenTime } from '../src/lib/seal.ts';
import { countWords } from '../src/lib/text.ts';
import { attempts } from '../src/scripts/query.ts';

test('a single Chinese term is tried as an exact phrase before a loose match', () => {
  assert.deepEqual(attempts(' 哈希 '), [{ term: '"哈希"' }, { term: '哈希' }]);
  assert.deepEqual(attempts('哈希 时间戳'), [{ term: '哈希 时间戳' }]);
  assert.deepEqual(attempts('SHA-256'), [{ term: 'SHA-256' }]);
});

test('#name filters by tag; a lone Latin letter does not search', () => {
  assert.deepEqual(attempts('#哈希'), [{ term: null, tag: '哈希' }]);
  assert.deepEqual(attempts('a'), []);
  assert.deepEqual(attempts(''), []);
});

test('word count covers Han characters and Latin words, not code, tags or link targets', () => {
  assert.equal(countWords('用TSA盖章，see [the RFC](https://example.com/a/b).'), 7);
  assert.equal(countWords('正文\n\n```ts\nconst ignored = 1;\n```\n\n<Src>nist</Src>'), 3);
});

test('token time is read as UTC from openssl output', () => {
  const text =
    'Hash Algorithm: sha256\nTime stamp: Dec 18 09:41:07 2026 GMT\nAccuracy: unspecified\n';
  assert.equal(parseTokenTime(text).toISOString(), '2026-12-18T09:41:07.000Z');
  assert.throws(() => parseTokenTime('no token'));
});
