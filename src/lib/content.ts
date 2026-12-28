import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { type CollectionEntry, getCollection } from 'astro:content';

import { type Verdict, verdictSchema } from '../schemas/verdict.ts';
import { readSeal, wholeFile } from './seal.ts';
import { type Locale, pad, parseEntryPath } from './text.ts';

type RawEntry = CollectionEntry<'essays'> | CollectionEntry<'notes'> | CollectionEntry<'ledger'>;
type Located<T extends RawEntry> = T & { no: number; locale: Locale };

export type Essay = Located<CollectionEntry<'essays'>>;
export type Note = Located<CollectionEntry<'notes'>>;
export type Claim = Located<CollectionEntry<'ledger'>>;

export function sourceFile(entry: RawEntry): string {
  if (!entry.filePath) throw new Error(`"${entry.id}" has no source file`);
  return path.resolve(entry.filePath);
}

/** Newest first. `(no, locale)` is a permanent address, so a repeated one fails the build. */
function locate<T extends RawEntry>(entries: T[]): Located<T>[] {
  const seen = new Map<string, string>();
  const located = entries.map((entry) => {
    const { no, locale } = parseEntryPath(sourceFile(entry));
    const key = `${no}:${locale}`;
    const other = seen.get(key);
    if (other) throw new Error(`"${entry.id}" and "${other}" share ${pad(no)}/${locale}`);
    seen.set(key, entry.id);
    return Object.assign(entry, { no, locale });
  });
  return located.toSorted((a, b) => b.no - a.no || a.locale.localeCompare(b.locale));
}

/** One entry per number: the requested locale when translated, else the original version. */
function forLocale<T extends Essay | Note | Claim>(entries: T[], locale: Locale): T[] {
  const groups = new Map<number, T[]>();
  for (const entry of entries) {
    const list = groups.get(entry.no);
    if (list) list.push(entry);
    else groups.set(entry.no, [entry]);
  }
  const chosen: T[] = [];
  for (const list of groups.values()) {
    const match =
      list.find((entry) => entry.locale === locale) ??
      list.find((entry) => entry.data.origin) ??
      list[0];
    if (match) chosen.push(match);
  }
  return chosen;
}

const visible = ({ data }: CollectionEntry<'essays'> | CollectionEntry<'notes'>): boolean =>
  import.meta.env.DEV || !data.draft;

export const getAllEssays = async (): Promise<Essay[]> =>
  locate(await getCollection('essays', visible));
export const getAllNotes = async (): Promise<Note[]> =>
  locate(await getCollection('notes', visible));
export const getAllClaims = async (): Promise<Claim[]> => locate(await getCollection('ledger'));

export const getEssays = async (locale: Locale): Promise<Essay[]> =>
  forLocale(await getAllEssays(), locale);
export const getNotes = async (locale: Locale): Promise<Note[]> =>
  forLocale(await getAllNotes(), locale);
export const getClaims = async (locale: Locale): Promise<Claim[]> =>
  forLocale(await getAllClaims(), locale);

const sections = { essays: ['essays', 'E-'], notes: ['notes', 'NOTE #'], ledger: ['ledger', 'P-'] };

export const label = ({ collection, no }: Essay | Note | Claim): string =>
  `${sections[collection][1]}${pad(no)}`;
export const href = ({ collection, locale, no }: Essay | Note | Claim): string =>
  `/${locale}/${sections[collection][0]}/${pad(no)}/`;

export function alternatesOf<T extends Essay | Note | Claim>(
  all: T[],
  target: T,
): Partial<Record<Locale, string>> {
  const links: Partial<Record<Locale, string>> = {};
  for (const entry of all) {
    if (entry.no === target.no) links[entry.locale] = href(entry);
  }
  return links;
}

export const sealOf = (entry: Essay | Claim) => readSeal(wholeFile(sourceFile(entry)));

export function verdictOf(claim: Claim): Verdict {
  const file = path.join(path.dirname(sourceFile(claim)), 'verdict.json');
  if (!existsSync(file)) return { status: 'pending' };
  return verdictSchema.parse(JSON.parse(readFileSync(file, 'utf8')));
}

export async function backlinksTo(target: Essay): Promise<Essay[]> {
  const essays = await getEssays(target.locale);
  const needle = `/essays/${pad(target.no)}/`;
  return essays.filter((essay) => essay.no !== target.no && essay.body?.includes(needle));
}
