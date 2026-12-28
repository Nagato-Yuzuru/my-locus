/** `node scripts/tags.ts`: every registered tag, how often it is used, and what it covers. */
import { TAGS } from '../src/schemas/tags.ts';
import { entriesOf } from './entries.ts';

/** Most used first, as `tag<TAB>count<TAB>scope`. */
export function tagLines(): string[] {
  const used = (['essay', 'note', 'claim'] as const).flatMap(entriesOf).flatMap(({ tags }) => tags);
  return Object.entries(TAGS)
    .map(([tag, scope]) => ({ tag, scope, count: used.filter((name) => name === tag).length }))
    .toSorted((a, b) => b.count - a.count)
    .map(({ tag, scope, count }) => `${tag}\t${count}\t${scope}`);
}

if (import.meta.main) {
  console.log(tagLines().join('\n') || 'No tags yet. Add them in src/schemas/tags.ts.');
}
