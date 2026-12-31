type Active = {
  trigger: HTMLButtonElement;
  card: HTMLElement;
  point: { x: number; y: number } | null;
};

const EDGE = 16;
const GAP = 6;

let active: Active | null = null;

function pickRect(trigger: HTMLElement, point: { x: number; y: number } | null): DOMRect {
  const [first, ...rest] = trigger.getClientRects();
  if (!first) return trigger.getBoundingClientRect();
  if (!point || rest.length === 0) return first;
  return (
    [first, ...rest].find(
      (rect) =>
        point.y >= rect.top - 4 &&
        point.y <= rect.bottom + 4 &&
        point.x >= rect.left - 4 &&
        point.x <= rect.right + 4,
    ) ?? first
  );
}

function close(): void {
  if (!active) return;
  active.card.hidden = true;
  active.trigger.setAttribute('aria-expanded', 'false');
  active = null;
}

function place(): void {
  if (!active) return;
  const rect = pickRect(active.trigger, active.point);
  if (rect.bottom < 0 || rect.top > window.innerHeight) {
    close();
    return;
  }
  const box = active.card.getBoundingClientRect();
  const maxLeft = Math.max(EDGE, window.innerWidth - box.width - EDGE);
  const left = Math.min(Math.max(EDGE, rect.left), maxLeft);
  const below = rect.bottom + GAP;
  const above = rect.top - GAP - box.height;
  const top = below + box.height > window.innerHeight - EDGE && above >= EDGE ? above : below;
  active.card.style.left = `${Math.round(left)}px`;
  active.card.style.top = `${Math.round(top)}px`;
}

let counter = 0;
for (const root of document.querySelectorAll<HTMLElement>('[data-gloss]')) {
  const trigger = root.querySelector<HTMLButtonElement>('.gloss-trigger');
  const card = root.querySelector<HTMLElement>('.gloss-card');
  if (!trigger || !card || (card.textContent?.trim() === '' && card.children.length === 0)) {
    continue;
  }
  counter += 1;
  const id = `gloss-${counter}`;
  card.id = id;
  card.addEventListener('load', place, true);
  trigger.setAttribute('aria-controls', id);
  trigger.addEventListener('click', (event) => {
    if (active?.trigger === trigger) {
      close();
      return;
    }
    close();
    const point = event.detail > 0 ? { x: event.clientX, y: event.clientY } : null;
    card.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    active = { trigger, card, point };
    place();
  });
}

document.addEventListener('click', (event) => {
  if (!active || !(event.target instanceof Node)) return;
  if (!active.trigger.contains(event.target) && !active.card.contains(event.target)) close();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && active) {
    const { trigger } = active;
    close();
    trigger.focus();
  }
});

window.addEventListener('scroll', place, { passive: true });
window.addEventListener('resize', place, { passive: true });
