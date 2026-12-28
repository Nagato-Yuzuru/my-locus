export const LOCALES = ['zh-cn', 'en'] as const;

export type Locale = (typeof LOCALES)[number];

export const isLocale = (value: string | undefined): value is Locale =>
  value === 'zh-cn' || value === 'en';

export const htmlLang = (locale: Locale): 'zh-CN' | 'en' => (locale === 'en' ? 'en' : 'zh-CN');

export function parseEntryPath(file: string): { no: number; locale: Locale } {
  const match = /(?:^|[/\\])(\d+)[/\\](zh-cn|en)\.mdx?$/.exec(file);
  const no = Number(match?.[1] ?? 0);
  const locale = match?.[2];
  if (!Number.isInteger(no) || no <= 0 || !isLocale(locale)) {
    throw new Error(`Expected "<no>/<zh-cn|en>.md(x)", got "${file}"`);
  }
  return { no, locale };
}

export const pad = (no: number): string => String(no).padStart(3, '0');

export const day = (date: Date): string => date.toISOString().slice(0, 10);

/** `2026-12-18T09:41:07Z` */
export const instant = (date: Date): string => date.toISOString().replace(/\.\d+Z$/, 'Z');

/** Han characters plus Latin words, ignoring code blocks, tags and link targets. */
export function countWords(markdown: string): number {
  const text = markdown
    .replaceAll(/^(```|~~~)[\s\S]*?^\1/gm, ' ')
    .replaceAll(/<svg[\s\S]*?<\/svg>/g, ' ')
    .replaceAll(/<[^>]+>/g, ' ')
    .replaceAll(/\]\([^)]*\)/g, ' ');
  const han = text.match(/\p{Script=Han}/gu)?.length ?? 0;
  const words = text.match(/[\p{Script=Latin}\p{N}][\p{Script=Latin}\p{N}'’.-]*/gu)?.length ?? 0;
  return han + words;
}
