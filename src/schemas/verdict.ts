import { z } from 'astro/zod';

export const verdictSchema = z.strictObject({
  status: z.enum(['pending', 'correct', 'wrong', 'partial']),
  evaluatedAt: z.coerce.date().optional(),
  retroUrl: z.string().optional(),
  note: z.string().optional(),
});

export type Verdict = z.infer<typeof verdictSchema>;
