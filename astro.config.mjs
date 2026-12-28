import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

import { SITE_URL } from './src/consts.ts';
import { codeTheme, codeTransformers } from './src/lib/code.ts';

export default defineConfig({
  site: SITE_URL,
  output: 'static',
  integrations: [mdx(), sitemap()],
  markdown: {
    shikiConfig: {
      theme: codeTheme,
      transformers: codeTransformers,
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
