import assert from 'node:assert/strict';
import test from 'node:test';

import { z } from 'astro/zod';

import { parseEntry } from '../scripts/entries.ts';
import { template } from '../scripts/template.ts';
import { fragments } from '../src/lib/fragment.ts';
import { parseEntryPath } from '../src/lib/text.ts';
import { claimSchema, essaySchema, noteSchema } from '../src/schemas/entries.ts';
import { similarTags } from '../src/schemas/tags.ts';

const date = new Date('2026-12-28');
const read = (tags: string) =>
  parseEntry('src/content/essays/003/zh-cn.md', `---\n${tags}\ndraft: true  # x\n---\n`);

test('entry number and locale come from <no>/<locale>.md(x) paths', () => {
  assert.deepEqual(parseEntryPath('src/content/essays/003/zh-cn.md'), {
    no: 3,
    locale: 'zh-cn',
  });
  assert.deepEqual(parseEntryPath('/abs/src/content/essays/012/en.mdx'), {
    no: 12,
    locale: 'en',
  });
  assert.throws(() => parseEntryPath('src/content/essays/003.md'), /Expected "<no>\/<zh-cn\|en>/);
  assert.throws(
    () => parseEntryPath('src/content/essays/003/zh.md'),
    /Expected "<no>\/<zh-cn\|en>/,
  );
  assert.throws(
    () => parseEntryPath('src/content/essays/000/en.md'),
    /Expected "<no>\/<zh-cn\|en>/,
  );
});

test('a blank optional field counts as unset; a blank required one is an error', () => {
  const essay = essaySchema.parse({ date, title: 'x', summary: null, tags: null });
  assert.equal(essay.summary, undefined);
  assert.deepEqual(essay.tags, []);
  assert.equal(essay.origin, true);
  assert.equal(essay.draft, false);

  const untitledNote = noteSchema.parse({ date, title: null });
  assert.equal(untitledNote.title, undefined);
  const titledNote = noteSchema.parse({ date, title: 'Note', origin: false });
  assert.equal(titledNote.title, 'Note');
  assert.equal(titledNote.origin, false);

  assert.equal(essaySchema.safeParse({ date, title: null }).success, false);
  assert.equal(claimSchema.safeParse({ claim: 'x', confidence: 80, due: null }).success, false);
});

test('an unregistered tag is rejected and names where to add it', () => {
  const result = essaySchema.safeParse({ date, title: 'x', tags: ['no such tag'] });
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
    title: z.string(),
    on: z.boolean().nullish().meta({ default: true }),
    other: z.object({ title: z.string().nullish() }).nullish(),
  });
  assert.equal(template(schema, {}), '---\ntitle:\non: true\nother:\n  title:\n---\n\n');
});

test('tags are read from either YAML list style', () => {
  assert.deepEqual(read("tags: [归档, 'a-b']  # hint"), {
    file: 'src/content/essays/003/zh-cn.md',
    no: 3,
    locale: 'zh-cn',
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
