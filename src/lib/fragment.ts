const BLOCK = /^<Sealed id="([a-z0-9-]+)">\n([\s\S]*?\n)<\/Sealed>$/gm;
const CODE = /^(```+|~~~+)[\s\S]*?^\1|`[^`\n]+`/gm;

/**
 * The text of each `<Sealed id="…">` block: exactly the lines between the two tag lines. A token
 * covers these bytes, so nothing is trimmed or normalised.
 */
export function fragments(source: string): Map<string, string> {
  // Blank out code of the same length, so examples are skipped and offsets still match `source`.
  const visible = source.replaceAll(CODE, (code) => code.replaceAll(/[^\n]/g, ' '));
  const found = new Map<string, string>();
  for (const match of visible.matchAll(BLOCK)) {
    const [block, id = '', inner = ''] = match;
    if (found.has(id)) throw new Error(`<Sealed id="${id}"> appears twice`);
    const start = match.index + block.indexOf('\n') + 1;
    found.set(id, source.slice(start, start + inner.length));
  }
  if ((visible.match(/<\/?Sealed\b/g)?.length ?? 0) !== found.size * 2) {
    throw new Error(
      'Write a sealed fragment as <Sealed id="lower-case-id">, its text and </Sealed>, each tag alone on a line and not nested',
    );
  }
  return found;
}
