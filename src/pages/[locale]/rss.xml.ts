import rss from '@astrojs/rss';
import type { APIRoute, GetStaticPaths } from 'astro';

import { SITE_URL } from '../../consts.ts';
import { getEssays, getNotes, href, label } from '../../lib/content.ts';
import { LOCALES, type Locale } from '../../lib/text.ts';

export const getStaticPaths = (() =>
  LOCALES.map((locale) => ({ params: { locale }, props: { locale } }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ locale: Locale }> = async ({ props: { locale } }) => {
  const essays = (await getEssays(locale)).map((essay) => ({
    title: essay.data.title,
    link: href(essay),
    pubDate: essay.data.date,
    description: essay.data.summary ?? '',
  }));
  const notes = (await getNotes(locale)).map((note) => ({
    title: [label(note), note.data.title].filter(Boolean).join(' · '),
    link: href(note),
    pubDate: note.data.date,
  }));
  return rss({
    title: "Yuzuru's locus",
    description: 'blog.yuzuru.me',
    site: SITE_URL,
    items: [...essays, ...notes].toSorted((a, b) => b.pubDate.getTime() - a.pubDate.getTime()),
  });
};
