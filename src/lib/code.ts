import { transformerMetaHighlight, transformerNotationDiff } from '@shikijs/transformers';
import type { AstroUserConfig } from 'astro';

type ShikiConfig = NonNullable<NonNullable<AstroUserConfig['markdown']>['shikiConfig']>;
type ShikiTransformer = NonNullable<ShikiConfig['transformers']>[number];

const color = (scope: string[], name: string) => ({
  scope,
  settings: { foreground: `var(--code-${name})` },
});

/** Five colours, all read from the CSS variables so one theme serves light and dark. */
const settings = [
  { settings: { foreground: 'var(--ink)', background: 'var(--code-bg)' } },
  color(['keyword', 'storage', 'constant.language', 'keyword.operator.word'], 'key'),
  color(['entity.name', 'support', 'entity.other.inherited-class'], 'name'),
  color(['string', 'constant.numeric', 'punctuation.definition.string'], 'str'),
  color(['comment', 'punctuation.definition.comment'], 'note'),
  { scope: ['keyword.operator'], settings: { foreground: 'var(--ink)' } },
];

export const codeTheme = { name: 'archive', settings } satisfies ShikiConfig['theme'];

/** ```` ```py title="ledger/chain.py" ```` puts the file name in the block's top bar. */
const titleBar: ShikiTransformer = {
  name: 'title-bar',
  pre(node) {
    // oxlint-disable-next-line no-underscore-dangle -- Shiki's own name for the raw fence text
    const file = /title="([^"]+)"/.exec(this.options.meta?.__raw ?? '')?.[1];
    const language = this.options.lang.toUpperCase();
    node.properties['data-title'] = file ? `${file} · ${language}` : language;
  },
};

export const codeTransformers = [titleBar, transformerMetaHighlight(), transformerNotationDiff()];
