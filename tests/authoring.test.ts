import assert from 'node:assert/strict';
import test from 'node:test';

import { z } from 'astro/zod';

import { parseEntry } from '../scripts/entries.ts';
import { template } from '../scripts/template.ts';
import { fragments } from '../src/lib/fragment.ts';
import { claimSchema, essaySchema } from '../src/schemas/entries.ts';
import { similarTags } from '../src/schemas/tags.ts';

const date = new Date('2026-12-28');
const read = (tags: string) => parseEntry('x', `---\nno: 3\n${tags}\ndraft: true  # x\n---\n`);

test('a blank optional field counts as unset; a blank required one is an error', () => {
  const essay = essaySchema.parse({ no: 1, date, title: 'x', summary: null, tags: null });
  assert.equal(essay.summary, undefined);
  assert.deepEqual(essay.tags, []);
  assert.equal(essaySchema.safeParse({ no: 1, date, title: null }).success, false);
  assert.equal(
    claimSchema.safeParse({ no: 1, claim: 'x', confidence: 80, due: null }).success,
    false,
  );
});

test('an unregistered tag is rejected and names where to add it', () => {
  const result = essaySchema.safeParse({ no: 1, date, title: 'x', tags: ['no such tag'] });
  assert.match(
    result.error?.issues[0]?.message ?? '',
    /"no such tag" is not in src\/schemas\/tags/,
  );
});

test('similar tags are suggested closest first', () => {
  assert.deepEqual(similarTags('时间戳记', ['归档', '时间', '时间戳']), ['时间戳', '时间']);
});

test('the template lists every field, with values, defaults and hints', () => {
  const schema = z.object({
    no: z.int().positive(),
    title: z.string(),
    state: z.enum(['a', 'b']).nullish().describe('说明'),
    on: z.boolean().nullish().meta({ default: true }),
    other: z.object({ title: z.string().nullish() }).nullish(),
  });
  assert.equal(
    template(schema, { no: 7 }),
    '---\nno: 7\ntitle:\nstate:  # a | b，说明\non: true\nother:\n  title:\n---\n\n',
  );
});

test('tags are read from either YAML list style', () => {
  assert.deepEqual(read("tags: [归档, 'a-b']  # hint"), {
    file: 'x',
    no: 3,
    draft: true,
    tags: ['归档', 'a-b'],
  });
  assert.deepEqual(read('tags:\n  - 归档\n  - a-b').tags, ['归档', 'a-b']);
  assert.deepEqual(read('tags:').tags, []);
});

test('a fragment is exactly the lines between its tags; code examples are skipped', () => {
  const source =
    '`<Sealed>`\n\n```mdx\n<Sealed id="x">\nno\n</Sealed>\n```\n\n<Sealed id="a">\n用`x`，**二** \n\n三\n</Sealed>\n';
  assert.deepEqual([...fragments(source)], [['a', '用`x`，**二** \n\n三\n']]);
});

test('malformed, nested or repeated fragments are errors', () => {
  const block = '<Sealed id="a">\nx\n</Sealed>\n';
  assert.throws(() => fragments(block + block), /twice/);
  assert.throws(() => fragments('text <Sealed id="a">x</Sealed>'), /alone on a line/);
  assert.throws(() => fragments(`<Sealed id="b">\n${block}</Sealed>`), /alone on a line/);
});
