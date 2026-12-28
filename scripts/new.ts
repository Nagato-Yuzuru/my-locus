/** `node scripts/new.ts essay|note|claim zh-cn|en [tag…]`: write the next entry with every field listed. */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { isLocale, LOCALES, pad } from '../src/lib/text.ts';
import { MAX_TAGS, TAGS, unknownTag } from '../src/schemas/tags.ts';
import { entriesOf, fail, isKind, KINDS, pick } from './entries.ts';
import { tagLines } from './tags.ts';
import { template } from './template.ts';

const [kind, locale, ...given] = process.argv.slice(2);
if (!isKind(kind) || !isLocale(locale)) {
  fail(`Usage: new.ts ${Object.keys(KINDS).join('|')} ${LOCALES.join('|')} [tag…]`);
}

function chooseTags(): string[] {
  const listed = tagLines();
  if (listed.length === 0) return [];
  const chosen = pick(
    ['-\t(none)', ...listed],
    [`--multi=${MAX_TAGS}`, '--header=Tab marks a tag, Enter confirms, Esc cancels'],
  );
  return (chosen ?? []).map((line) => line.split('\t')[0] ?? '').filter((tag) => tag !== '-');
}

const tags = given.length > 0 ? given : chooseTags();
const unknown = tags.filter((tag) => !Object.hasOwn(TAGS, tag));
if (unknown.length > 0) fail(unknown.map(unknownTag).join('\n'));
if (tags.length > MAX_TAGS) fail(`At most ${MAX_TAGS} tags.`);

const { schema, path: pathOf } = KINDS[kind];
const no = Math.max(0, ...entriesOf(kind).map((entry) => entry.no)) + 1;
const now = new Date();
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
  .map((part) => String(part).padStart(2, '0'))
  .join('-');

const file = pathOf(pad(no), locale);
mkdirSync(path.dirname(file), { recursive: true });
writeFileSync(file, template(schema, { date: today, tags, draft: true }), { flag: 'wx' });
console.log(file);
