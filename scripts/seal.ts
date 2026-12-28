/**
 * `node scripts/seal.ts [number|number/locale|file] [fragment]`: get an RFC 3161 token for a file
 * or for one `<Sealed>` fragment. FreeTSA receives only a hash.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { fragmentsOf, readSeal, verifyToken, wholeFile } from '../src/lib/seal.ts';
import { entriesOf, fail, pick } from './entries.ts';

const TSA_URL = 'https://freetsa.org/tsr';

const entries = [...entriesOf('essay'), ...entriesOf('claim')];

function chooseTarget(): string[] {
  const open = entries
    .filter(({ draft }) => !draft)
    .flatMap(({ file }) =>
      [['', wholeFile(file)] as const, ...fragmentsOf(file)]
        .filter(([, { token }]) => !existsSync(token))
        .map(([id]) => (id ? `${file}\t${id}` : file)),
    );
  if (open.length === 0) fail('Nothing left to seal.');
  const chosen = pick(open, ['--header=Enter seals, Esc cancels']);
  return chosen?.[0]?.split('\t') ?? fail(`Name a target:\n${open.join('\n')}`);
}

const args = process.argv.slice(2);
const [target = '', id] = args.length > 0 ? args : chooseTarget();
const pair = /^(\d+)\/(zh-cn|en)$/.exec(target);

const matches = entries.filter(({ file, locale, no }) => {
  if (/^\d+$/.test(target)) return no === Number(target);
  if (pair) return no === Number(pair[1]) && locale === pair[2];
  return path.resolve(file) === path.resolve(target);
});
const [entry, ...others] = matches;
if (!entry) fail(`No essay or claim matches "${target}".`);
if (others.length > 0) {
  fail(`"${target}" is ambiguous; name the file:\n${matches.map(({ file }) => file).join('\n')}`);
}
if (entry.draft) fail(`${entry.file} is a draft. Remove "draft: true" first; a seal is final.`);

const item = id ? fragmentsOf(entry.file).get(id) : wholeFile(entry.file);
if (!item) fail(`${entry.file} has no <Sealed id="${id}">. Fragments need an .mdx file.`);
if (existsSync(item.token)) {
  const { state } = readSeal(item);
  fail(
    state === 'verified'
      ? `Already sealed: ${item.token}`
      : `${item.token} no longer matches the text. Restore the text, or delete the token to seal again.`,
  );
}

const query = execFileSync('openssl', ['ts', '-query', '-sha512', '-cert'], {
  input: item.data,
  stdio: ['pipe', 'pipe', 'ignore'],
});
const response = await fetch(TSA_URL, {
  method: 'POST',
  headers: { 'Content-Type': 'application/timestamp-query' },
  body: new Uint8Array(query),
  signal: AbortSignal.timeout(30_000),
});
if (!response.ok) fail(`${TSA_URL} answered ${response.status}.`);

writeFileSync(item.token, new Uint8Array(await response.arrayBuffer()), { flag: 'wx' });
try {
  verifyToken(item);
} catch (error) {
  rmSync(item.token);
  throw error;
}
console.log(item.token);
