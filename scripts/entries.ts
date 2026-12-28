/** The content directory as the command-line tools see it. */
import { spawnSync } from 'node:child_process';
import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';

import type { z } from 'astro/zod';

import { type Locale, parseEntryPath } from '../src/lib/text.ts';
import { claimSchema, essaySchema, noteSchema } from '../src/schemas/entries.ts';

type Kind = {
  schema: z.ZodObject;
  files: string;
  path: (no: string, locale: Locale) => string;
};

export const KINDS: Record<'essay' | 'note' | 'claim', Kind> = {
  essay: {
    schema: essaySchema,
    files: 'src/content/essays/*/*.{md,mdx}',
    path: (no, locale) => `src/content/essays/${no}/${locale}.md`,
  },
  note: {
    schema: noteSchema,
    files: 'src/content/notes/*/*.{md,mdx}',
    path: (no, locale) => `src/content/notes/${no}/${locale}.md`,
  },
  claim: {
    schema: claimSchema,
    files: 'src/content/ledger/*/*.md',
    path: (no, locale) => `src/content/ledger/${no}/${locale}.md`,
  },
};

export const isKind = (name: string | undefined): name is keyof typeof KINDS =>
  name !== undefined && Object.hasOwn(KINDS, name);

export type Entry = {
  file: string;
  no: number;
  locale: Locale;
  draft: boolean;
  tags: string[];
};

/** Reads only the few keys the tools need; the build does the real validation. */
export function parseEntry(file: string, source: string): Entry {
  const { no, locale } = parseEntryPath(file);
  const head = /^---\n([\s\S]*?)\n---$/m.exec(source)?.[1] ?? '';
  const tags = /^tags:(.*(?:\n[ \t-].*)*)/m.exec(head)?.[1] ?? '';
  return {
    file,
    no,
    locale,
    draft: /^draft:\s*true\b/m.test(head),
    tags: tags
      .replaceAll(/\s#.*$/gm, '')
      .split(/[[\],\n]|^\s*-\s/m)
      .map((tag) => tag.trim().replaceAll(/^(?:-\s+)?["']?|["']$/g, ''))
      .filter(Boolean),
  };
}

export const entriesOf = (kind: keyof typeof KINDS): Entry[] =>
  globSync(KINDS[kind].files)
    .toSorted()
    .map((file) => parseEntry(file, readFileSync(file, 'utf8')));

export function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

/** Lets the author choose lines in fzf; `null` when there is no terminal or no fzf. */
export function pick(lines: string[], options: string[]): string[] | null {
  if (!process.stdin.isTTY || !process.stderr.isTTY) return null;
  const { error, status, stdout } = spawnSync('fzf', ['--height=~50%', '--reverse', ...options], {
    input: lines.join('\n'),
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'inherit'],
  });
  if (error) return null;
  if (status !== 0) fail('Cancelled.');
  return stdout.split('\n').filter(Boolean);
}

export const relative = (file: string): string => path.relative(process.cwd(), path.resolve(file));
