/**
 * The one definition of entry frontmatter. The build validates against it, editors read the JSON
 * schema Astro derives from it, and `scripts/new.ts` writes its template from it.
 */
import { z } from 'astro/zod';

import { MAX_TAGS, TAGS, unknownTag } from './tags.ts';

/** A key left blank is `null` in YAML; it counts as not set. */
const optional = <T extends z.ZodType>(schema: T) =>
  schema.nullish().transform((value) => value ?? undefined);

const withDefault = <T extends z.ZodType>(schema: T, value: z.output<T>) =>
  schema
    .nullish()
    .meta({ default: value })
    .transform((given) => given ?? value);

/** Not `z.coerce.date()` alone, which reads a blank as 1970-01-01. */
const date = z
  .union([z.date(), z.iso.date()], 'expected a date such as 2026-12-28')
  .pipe(z.coerce.date());

const no = z.int().positive();
const lang = withDefault(z.enum(['zh', 'en']), 'zh');
const tags = withDefault(
  z
    .array(z.enum(Object.keys(TAGS), { error: ({ input }) => unknownTag(String(input)) }))
    .max(MAX_TAGS)
    .refine((names) => new Set(names).size === names.length, 'the same tag is listed twice'),
  [],
);

const source = {
  sourceUrl: optional(z.url()),
  archiveUrl: optional(z.url()),
};
const state = {
  lang,
  origin: withDefault(z.boolean(), true),
  updated: optional(date),
  draft: withDefault(z.boolean(), false),
};

/** One or two sentences, shown in lists. */
const summary = optional(z.string());
/** Shown in the box at the top of the essay. */
const abstract = optional(z.string());
const subtitle = optional(z.string());

export const essaySchema = z.object({
  no,
  date,
  title: z.string(),
  subtitle,
  summary,
  abstract,
  tags,
  status: optional(z.enum(['draft', 'active', 'finished', 'abandoned'])),
  certainty: optional(z.enum(['certain', 'likely', 'possible', 'unlikely', 'refuted'])),
  importance: optional(z.int().min(0).max(10)),
  translation: optional(z.object({ title: optional(z.string()), subtitle, summary, abstract })),
  ...source,
  ...state,
});

export const noteSchema = z.object({
  no,
  date,
  sourceTitle: optional(z.string()),
  ...source,
  tags,
  ...state,
});

export const claimSchema = z.object({
  no,
  claim: z.string(),
  translation: optional(z.string()),
  confidence: z.int().min(0).max(100),
  due: date,
  tags,
  lang,
});
