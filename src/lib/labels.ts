import type { Verdict } from '../schemas/verdict.ts';
import type { Locale } from './text.ts';

export const VERDICT: Record<Verdict['status'], Record<Locale, string>> = {
  correct: { 'zh-cn': '正确', en: 'Correct' },
  wrong: { 'zh-cn': '错误', en: 'Wrong' },
  partial: { 'zh-cn': '部分正确', en: 'Partial' },
  pending: { 'zh-cn': '未决', en: 'Pending' },
};
