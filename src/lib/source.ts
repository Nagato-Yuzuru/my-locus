import { existsSync, readFileSync } from 'node:fs';

import type { APIRoute } from 'astro';

import { type Claim, type Essay, sourceFile } from './content.ts';
import { tokenPath } from './seal.ts';
import { pad } from './text.ts';

/** `raw.md` is the sealed file byte for byte; `proof.tsr` is its token. */
export function sourcePaths(entries: (Essay | Claim)[]) {
  return entries.flatMap((entry) => {
    const no = pad(entry.data.no);
    const raw = sourceFile(entry);
    const proof = tokenPath(raw);
    const paths = [{ params: { no, file: 'raw.md' }, props: { path: raw } }];
    if (existsSync(proof))
      paths.push({ params: { no, file: 'proof.tsr' }, props: { path: proof } });
    return paths;
  });
}

export const serveSource: APIRoute<{ path: string }> = ({ props }) =>
  new Response(new Uint8Array(readFileSync(props.path)));
