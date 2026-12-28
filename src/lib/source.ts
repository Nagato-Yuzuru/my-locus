import { existsSync, readFileSync } from 'node:fs';

import type { APIRoute } from 'astro';

import { type Claim, type Essay, sourceFile } from './content.ts';
import { fragmentsOf, type Sealable, wholeFile } from './seal.ts';
import { pad } from './text.ts';

/**
 * What a reader needs to check a seal: `raw.md` and `proof.tsr` for the file, `raw.<id>.md` and
 * `proof.<id>.tsr` for a fragment. The raw files are the sealed bytes.
 */
export function sourcePaths(entries: (Essay | Claim)[]) {
  return entries.flatMap((entry) => {
    const { locale } = entry;
    const no = pad(entry.no);
    const file = sourceFile(entry);
    const pair = (suffix: string, { data, token }: Sealable) => [
      { params: { locale, no, file: `raw${suffix}.md` }, props: { body: data } },
      ...(existsSync(token)
        ? [
            {
              params: { locale, no, file: `proof${suffix}.tsr` },
              props: { body: readFileSync(token) },
            },
          ]
        : []),
    ];
    return [
      ...pair('', wholeFile(file)),
      ...[...fragmentsOf(file)].flatMap(([id, item]) => pair(`.${id}`, item)),
    ];
  });
}

export const serveSource: APIRoute<{ body: Buffer }> = ({ props }) =>
  new Response(new Uint8Array(props.body));
