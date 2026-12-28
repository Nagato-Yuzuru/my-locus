import { glob } from 'astro/loaders';
import { defineCollection } from 'astro:content';

import { claimSchema, essaySchema, noteSchema } from './schemas/entries.ts';

const essays = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/essays' }),
  schema: essaySchema,
});

const notes = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/notes' }),
  schema: noteSchema,
});

/** One directory per judgement: `<dir>/claim.md`, `claim.md.tsr` and, once settled, `verdict.json`. */
const ledger = defineCollection({
  loader: glob({ pattern: '*/claim.md', base: './src/content/ledger' }),
  schema: claimSchema,
});

export const collections = { essays, notes, ledger };
