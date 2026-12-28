export type Attempt = { term: string | null; tag?: string };

/**
 * Searches to try in order, stopping at the first with results. Pagefind splits Chinese into
 * words and also reports loose matches, so a single Chinese term is first tried as an exact
 * phrase. `#name` lists the entries with that tag.
 */
export function attempts(input: string): Attempt[] {
  const query = input.trim();
  if (/^#\S+$/.test(query)) return [{ term: null, tag: query.slice(1) }];
  // One Latin letter matches almost everything.
  if (query.length < 2 && !/\P{ASCII}/u.test(query)) return [];
  if (/^\p{Script=Han}+$/u.test(query)) return [{ term: `"${query}"` }, { term: query }];
  return [{ term: query }];
}
