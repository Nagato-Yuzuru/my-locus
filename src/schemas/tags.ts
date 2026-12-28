/**
 * Every tag in use, with what it covers. An entry may only use tags listed here, so adding one is
 * a separate, visible change. Prefer an existing tag; add a line only when none covers the topic:
 *
 *   时间戳: '可信时间戳、存在性证明',
 */
export const TAGS: Readonly<Record<string, string>> = {};

export const MAX_TAGS = 4;

const pairs = (text: string): Set<string> => {
  const chars = [...text.toLowerCase()];
  return new Set(chars.length < 2 ? chars : chars.slice(1).map((char, i) => `${chars[i]}${char}`));
};

/** Registered tags that share the most characters with `name`, closest first. */
export function similarTags(name: string, tags: string[] = Object.keys(TAGS)): string[] {
  const wanted = pairs(name);
  return tags
    .map((tag) => {
      const own = pairs(tag);
      const shared = [...own].filter((pair) => wanted.has(pair)).length;
      return { tag, score: (2 * shared) / (own.size + wanted.size) };
    })
    .filter(({ score }) => score > 0)
    .toSorted((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ tag }) => tag);
}

export function unknownTag(name: string): string {
  const similar = similarTags(name);
  const hint = similar.length > 0 ? ` Did you mean ${similar.join(', ')}?` : '';
  return `Tag "${name}" is not in src/schemas/tags.ts.${hint}`;
}
