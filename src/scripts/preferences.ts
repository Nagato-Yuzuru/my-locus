const root = document.documentElement;

const themes = document.querySelectorAll<HTMLButtonElement>('[data-set-theme]');
const themeOf = (button: HTMLButtonElement) => button.getAttribute('data-set-theme') ?? '';
const syncTheme = () => {
  for (const button of themes) {
    button.setAttribute('aria-pressed', String(themeOf(button) === root.dataset['theme']));
  }
};
for (const button of themes) {
  button.addEventListener('click', () => {
    const chosen = themeOf(button);
    root.dataset['theme'] = chosen;
    try {
      localStorage.setItem('theme', chosen);
    } catch {
      // Storage can be blocked; the choice then lasts for this page only.
    }
    syncTheme();
  });
}
syncTheme();

for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-set-locale]')) {
  link.addEventListener('click', () => {
    const chosen = link.getAttribute('data-set-locale');
    if (!chosen) return;
    try {
      localStorage.setItem('locale', chosen);
    } catch {
      // Navigation itself carries the locale.
    }
  });
}
