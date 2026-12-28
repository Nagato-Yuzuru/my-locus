import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { defineCollection } from 'astro:content';

const lang = z.enum(['zh', 'en']).default('zh');
const no = z.int().positive();

const entrySchema = z.object({
  no,
  date: z.coerce.date(),
  updated: z.coerce.date().optional(),
  lang,
  origin: z.boolean().default(true),
  draft: z.boolean().default(false),
  tags: z.array(z.string()).default([]),
  sourceUrl: z.url().optional(),
  archiveUrl: z.url().optional(),
});

const headSchema = z.object({
  title: z.string(),
  subtitle: z.string().optional(),
  /** One or two sentences, shown in lists. */
  summary: z.string().optional(),
  /** Shown in the box at the top of the essay. */
  abstract: z.string().optional(),
});

const essays = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/essays' }),
  schema: entrySchema.extend({
    ...headSchema.shape,
    /** The same head in the other language. */
    translation: headSchema.partial().optional(),
    status: z.enum(['draft', 'active', 'finished', 'abandoned']).optional(),
    certainty: z.enum(['certain', 'likely', 'possible', 'unlikely', 'refuted']).optional(),
    importance: z.int().min(0).max(10).optional(),
  }),
});

const notes = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/notes' }),
  schema: entrySchema.extend({
    /** Title of the work being commented on; links to `sourceUrl`. */
    sourceTitle: z.string().optional(),
  }),
});

/** One directory per judgement: `<dir>/claim.md`, `claim.md.tsr` and, once settled, `verdict.json`. */
const ledger = defineCollection({
  loader: glob({ pattern: '*/claim.md', base: './src/content/ledger' }),
  schema: z.object({
    no,
    lang,
    claim: z.string(),
    /** The claim in the other language. */
    translation: z.string().optional(),
    /** Probability the author gives the claim, in percent. */
    confidence: z.int().min(0).max(100),
    due: z.coerce.date(),
    tags: z.array(z.string()).default([]),
  }),
});

export const collections = { essays, notes, ledger };
