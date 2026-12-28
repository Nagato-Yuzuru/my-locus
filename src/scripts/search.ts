import { type Attempt, attempts } from './query.ts';

type Hit = { url: string; title: string; excerpt: string };
type Page = { url: string; excerpt: string; meta: Record<string, string>; sub_results: Hit[] };
type Pagefind = {
  search: (
    term: string | null,
    options?: { filters: { tag: string } },
  ) => Promise<{ results: { data: () => Promise<Page> }[] }>;
};

const GROUPS = [
  { kind: 'essay', 'zh-cn': '长文', en: 'Essays' },
  { kind: 'note', 'zh-cn': '短评', en: 'Notes' },
  { kind: 'ledger', 'zh-cn': '判断', en: 'Ledger' },
] as const;
const MAX_RESULTS = 50;
const MAX_HITS = 3;

function need<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type)) throw new Error(`Missing #${id}`);
  return element;
}

const input = need('find', HTMLInputElement);
const clear = need('find-clear', HTMLButtonElement);
const results = need('results', HTMLElement);
const summary = need('results-summary', HTMLElement);
const groups = need('results-groups', HTMLElement);
const page = need('page', HTMLElement);

/** Clones a template and returns a getter for its `data-*` slots; `''` is the clone itself. */
function clone(id: string): (slot: string) => HTMLElement {
  const top = need(id, HTMLTemplateElement).content.firstElementChild?.cloneNode(true);
  if (!(top instanceof HTMLElement)) throw new Error(`Empty template #${id}`);
  return (slot) => {
    const element = slot === '' ? top : top.querySelector<HTMLElement>(`[data-${slot}]`);
    if (!element) throw new Error(`Missing data-${slot} in #${id}`);
    return element;
  };
}

let engine: Promise<Pagefind> | undefined;
function load(): Promise<Pagefind> {
  // Written by the Pagefind CLI after the build, so the bundler must leave it alone.
  const url = '/pagefind/pagefind.js';
  engine ??= import(/* @vite-ignore */ url) as Promise<Pagefind>;
  return engine;
}

/** When two translations of the same entry match, keep the one in the reader's locale. */
function deduplicate(pages: Page[], locale: string): Page[] {
  const chosen = new Map<string, Page>();
  for (const item of pages) {
    const key = item.meta['key'] ?? item.url;
    const prev = chosen.get(key);
    if (!prev || (prev.meta['locale'] !== locale && item.meta['locale'] === locale)) {
      chosen.set(key, item);
    }
  }
  return [...chosen.values()];
}

async function find(tries: Attempt[], locale: string): Promise<Page[]> {
  const pagefind = await load();
  let matched: { data: () => Promise<Page> }[] = [];
  for (const { term, tag } of tries) {
    // oxlint-disable-next-line no-await-in-loop -- a later attempt only runs when this one is empty
    const found = await pagefind.search(term, tag ? { filters: { tag } } : undefined);
    if (found.results.length > 0) {
      matched = found.results.slice(0, MAX_RESULTS);
      break;
    }
  }
  if (matched.length === 0) return [];
  const loaded = await Promise.all(matched.map((result) => result.data()));
  return deduplicate(loaded, locale);
}

function link(element: HTMLElement, url: string, text: string): void {
  element.setAttribute('href', url);
  element.textContent = text;
}

function row({ url, excerpt, meta, sub_results: parts }: Page, locale: string): HTMLElement {
  const slot = clone('results-row');
  slot('no').textContent = meta['no'] ?? '';
  slot('date').textContent = meta['date'] ?? '';
  slot('side').textContent = meta['side'] ?? '';
  const itemLocale = meta['locale'];
  const suffix = itemLocale && itemLocale !== locale ? ` [${itemLocale.toUpperCase()}]` : '';
  link(slot('title'), url, `${meta['title'] ?? url}${suffix}`);
  const hits = parts.length > 0 ? parts.slice(0, MAX_HITS) : [{ url, title: '', excerpt }];
  for (const hit of hits) {
    const line = clone('results-hit');
    if (hit.url.includes('#')) link(line('at'), hit.url, hit.title);
    else line('at').remove();
    // Pagefind escapes the page text and adds only <mark>.
    line('excerpt').innerHTML = hit.excerpt.replace(/^[\s.]+/, '');
    slot('hits').append(line(''));
  }
  return slot('');
}

function show(query: string, found: Page[]): void {
  const locale = document.documentElement.dataset['locale'] === 'en' ? 'en' : 'zh-cn';
  const english = locale === 'en';
  if (found.length === 0) {
    summary.textContent = english ? `Nothing found for “${query}”.` : `没有找到“${query}”。`;
  } else if (english) {
    summary.textContent = `${found.length} ${found.length === 1 ? 'entry' : 'entries'} for “${query}”`;
  } else {
    summary.textContent = `“${query}”，${found.length} 条`;
  }
  groups.replaceChildren();
  for (const group of GROUPS) {
    const pages = found.filter(({ meta }) => meta['kind'] === group.kind);
    if (pages.length > 0) {
      const slot = clone('results-group');
      slot('name').textContent = group[locale];
      slot('count').textContent = String(pages.length);
      slot('rows').append(...pages.map((entry) => row(entry, locale)));
      groups.append(slot(''));
    }
  }
}

function open(on: boolean): void {
  results.hidden = !on;
  page.hidden = on;
}

let latest = 0;
async function update(): Promise<void> {
  latest += 1;
  const turn = latest;
  const query = input.value.trim();
  clear.hidden = input.value === '';
  const tries = attempts(query);
  if (tries.length === 0) {
    open(false);
    return;
  }
  const locale = document.documentElement.dataset['locale'] === 'en' ? 'en' : 'zh-cn';
  try {
    const found = await find(tries, locale);
    if (turn !== latest) return;
    show(query, found);
  } catch (error) {
    if (turn !== latest) return;
    engine = undefined;
    groups.replaceChildren();
    summary.textContent = locale === 'en' ? 'Search is unavailable.' : '检索暂时不可用。';
    console.error(error);
  }
  open(true);
}

let timer: ReturnType<typeof setTimeout> | undefined;
function schedule(delay: number): void {
  clearTimeout(timer);
  timer = setTimeout(() => void update(), delay);
}

function reset(): void {
  input.value = '';
  schedule(0);
  input.focus();
}

input.addEventListener('input', (event) => {
  // While an input method is composing, wait for it to commit.
  if (!(event instanceof InputEvent && event.isComposing)) schedule(120);
});
input.addEventListener('compositionend', () => schedule(0));
input.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !event.isComposing && input.value !== '') {
    event.preventDefault();
    reset();
  }
});
clear.addEventListener('click', reset);
groups.addEventListener('click', (event) => {
  // A hit on the current page only scrolls, so bring the page back first.
  const target = event.target instanceof Element ? event.target.closest('a') : null;
  if (target?.pathname === location.pathname) open(false);
});
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-tag]')) {
  button.addEventListener('click', () => {
    input.value = `#${button.dataset['tag']}`;
    schedule(0);
    scrollTo({ top: 0 });
  });
}
