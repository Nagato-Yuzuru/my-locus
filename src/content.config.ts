import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { defineCollection } from 'astro:content';

const entrySchema = z.object({
  title: z.string().optional(),
  date: z.coerce.date(),
  updated: z.coerce.date().optional(),
  lang: z.enum(['zh', 'en']).default('zh'),
  origin: z.boolean().default(true),
  draft: z.boolean().default(false),
  summary: z.string().optional(),
  tags: z.array(z.string()).default([]),
  sourceUrl: z.url().optional(),
  archiveUrl: z.url().optional(),
});

const essays = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/essays' }),
  schema: entrySchema.extend({
    title: z.string(),
  }),
});

const notes = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/notes' }),
  schema: entrySchema,
});

export { verdictSchema } from './schemas/verdict.ts';

export const collections = { essays, notes };
