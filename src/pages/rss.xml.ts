import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';

import { SITE_URL } from '../consts.ts';
import { getEssays, getNotes, href, label } from '../lib/content.ts';

export const GET: APIRoute = async () => {
  const essays = (await getEssays()).map((essay) => ({
    title: essay.data.title,
    link: href(essay),
    pubDate: essay.data.date,
    description: essay.data.summary ?? '',
  }));
  const notes = (await getNotes()).map((note) => ({
    title: [label(note), note.data.sourceTitle].filter(Boolean).join(' · '),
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
