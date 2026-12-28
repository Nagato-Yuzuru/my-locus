const buttons = document.querySelectorAll<HTMLButtonElement>('[data-filter]');
const rows = document.querySelectorAll<HTMLTableRowElement>('tr[data-verdict]');

for (const button of buttons) {
  button.addEventListener('click', () => {
    const wanted = button.dataset['filter'];
    for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
    for (const row of rows) row.hidden = wanted !== 'all' && row.dataset['verdict'] !== wanted;
  });
}
