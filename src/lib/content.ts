import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { type CollectionEntry, getCollection } from 'astro:content';

import { type Verdict, verdictSchema } from '../schemas/verdict.ts';
import { readSeal, wholeFile } from './seal.ts';
import { pad } from './text.ts';

export type Essay = CollectionEntry<'essays'>;
export type Note = CollectionEntry<'notes'>;
export type Claim = CollectionEntry<'ledger'>;

/** Newest first. Numbers are permanent addresses, so a repeated one fails the build. */
function byNumber<T extends Essay | Note | Claim>(entries: T[]): T[] {
  const seen = new Map<number, string>();
  for (const { id, data } of entries) {
    const other = seen.get(data.no);
    if (other) throw new Error(`"${id}" and "${other}" share number ${data.no}`);
    seen.set(data.no, id);
  }
  return entries.toSorted((a, b) => b.data.no - a.data.no);
}

const visible = ({ data }: Essay | Note): boolean => import.meta.env.DEV || !data.draft;

export const getEssays = async (): Promise<Essay[]> =>
  byNumber(await getCollection('essays', visible));
export const getNotes = async (): Promise<Note[]> =>
  byNumber(await getCollection('notes', visible));
export const getClaims = async (): Promise<Claim[]> => byNumber(await getCollection('ledger'));

const sections = { essays: ['essays', 'E-'], notes: ['notes', 'NOTE #'], ledger: ['ledger', 'P-'] };

export const label = ({ collection, data }: Essay | Note | Claim): string =>
  `${sections[collection][1]}${pad(data.no)}`;
export const href = ({ collection, data }: Essay | Note | Claim): string =>
  `/${sections[collection][0]}/${pad(data.no)}/`;

export function sourceFile(entry: Essay | Note | Claim): string {
  if (!entry.filePath) throw new Error(`"${entry.id}" has no source file`);
  return path.resolve(entry.filePath);
}

export const sealOf = (entry: Essay | Claim) => readSeal(wholeFile(sourceFile(entry)));

export function verdictOf(claim: Claim): Verdict {
  const file = path.join(path.dirname(sourceFile(claim)), 'verdict.json');
  if (!existsSync(file)) return { status: 'pending' };
  return verdictSchema.parse(JSON.parse(readFileSync(file, 'utf8')));
}

export async function backlinksTo(target: Essay): Promise<Essay[]> {
  const essays = await getEssays();
  return essays.filter((essay) => essay.id !== target.id && essay.body?.includes(href(target)));
}
