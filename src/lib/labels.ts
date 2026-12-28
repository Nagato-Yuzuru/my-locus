import type { CollectionEntry } from 'astro:content';

import type { Verdict } from '../schemas/verdict.ts';

type Label = { zh: string; en: string };
type EssayData = CollectionEntry<'essays'>['data'];

export const STATUS: Record<NonNullable<EssayData['status']>, Label> = {
  draft: { zh: '草稿', en: 'draft' },
  active: { zh: '进行中', en: 'in progress' },
  finished: { zh: '已完成', en: 'finished' },
  abandoned: { zh: '已废弃', en: 'abandoned' },
};

export const CERTAINTY: Record<NonNullable<EssayData['certainty']>, Label> = {
  certain: { zh: '确定', en: 'certain' },
  likely: { zh: '很可能', en: 'highly likely' },
  possible: { zh: '可能', en: 'possible' },
  unlikely: { zh: '不太可能', en: 'unlikely' },
  refuted: { zh: '已证伪', en: 'refuted' },
};

export const VERDICT: Record<Verdict['status'], Label> = {
  correct: { zh: '正确', en: 'Correct' },
  wrong: { zh: '错误', en: 'Wrong' },
  partial: { zh: '部分正确', en: 'Partial' },
  pending: { zh: '未决', en: 'Pending' },
};
