/** Adds [COPY] to code blocks. Removed diff lines are left out so the result runs. */
for (const block of document.querySelectorAll('.prose pre')) {
  const button = document.createElement('button');
  button.type = 'button';
  button.lang = 'en';
  button.textContent = '[COPY]';
  button.setAttribute('aria-live', 'polite');
  let timer: ReturnType<typeof setTimeout> | undefined;
  button.addEventListener('click', async () => {
    const lines = [...block.querySelectorAll('.line:not(.remove)')].map((line) => line.textContent);
    try {
      await navigator.clipboard.writeText(`${lines.join('\n')}\n`);
      button.textContent = '[COPIED ✓]';
    } catch {
      button.textContent = '[FAILED]';
    }
    clearTimeout(timer);
    timer = setTimeout(() => {
      button.textContent = '[COPY]';
    }, 1600);
  });
  block.append(button);
}
