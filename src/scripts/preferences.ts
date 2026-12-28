const root = document.documentElement;

/** The two switches in the masthead. Initial values are set by the inline script in the layout. */
for (const key of ['lang', 'theme'] as const) {
  const buttons = document.querySelectorAll<HTMLButtonElement>(`[data-set-${key}]`);
  const value = (button: HTMLButtonElement) => button.getAttribute(`data-set-${key}`) ?? '';
  const sync = () => {
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(value(button) === root.dataset[key]));
    }
  };
  for (const button of buttons) {
    button.addEventListener('click', () => {
      root.dataset[key] = value(button);
      try {
        localStorage.setItem(key, value(button));
      } catch {
        // Storage can be blocked; the choice then lasts for this page only.
      }
      sync();
    });
  }
  sync();
}
