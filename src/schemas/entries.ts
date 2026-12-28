/**
 * The one definition of entry frontmatter. The build validates against it, editors read the JSON
 * schema Astro derives from it, and `scripts/new.ts` writes its template from it. Descriptions are
 * shown to the author as comments in that template.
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

const no = z.int().positive().describe('永久编号，也是网址');
const lang = withDefault(z.enum(['zh', 'en']), 'zh');
const tags = withDefault(
  z
    .array(z.enum(Object.keys(TAGS), { error: ({ input }) => unknownTag(String(input)) }))
    .max(MAX_TAGS)
    .refine((names) => new Set(names).size === names.length, 'the same tag is listed twice')
    .describe(`最多 ${MAX_TAGS} 个，见 src/schemas/tags.ts`),
  [],
);

const source = {
  sourceUrl: optional(z.url()),
  archiveUrl: optional(z.url().describe('sourceUrl 的存档快照')),
};
const state = {
  lang,
  origin: withDefault(z.boolean(), true),
  updated: optional(date),
  draft: withDefault(z.boolean().describe('true 时不发布'), false),
};

const summary = optional(z.string().describe('列表里显示的一两句话'));
const abstract = optional(z.string().describe('文章顶部方框里的摘要'));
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
  translation: optional(
    z
      .object({ title: optional(z.string()), subtitle, summary, abstract })
      .describe('以上几项的另一种语言'),
  ),
  ...source,
  ...state,
});

export const noteSchema = z.object({
  no,
  date,
  sourceTitle: optional(z.string().describe('所评论的作品，链接到 sourceUrl')),
  ...source,
  tags,
  ...state,
});

export const claimSchema = z.object({
  no,
  claim: z.string().describe('可以裁定对错的命题'),
  translation: optional(z.string().describe('命题的另一种语言')),
  confidence: z.int().min(0).max(100).describe('把握，百分比'),
  due: date.describe('裁定期限'),
  tags,
  lang,
});
